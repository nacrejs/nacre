// Entry point of the runtime on the Android side: Kotlin's NacreRuntime calls in here through JNI,
// and this hands off to core/engine. Only the runtime's own concerns (event loop, native entry
// points), no scheduling.
#include <android/log.h>
#include <jni.h>
#include <stdlib.h>

#include <climits>
#include <cstdint>
#include <functional>
#include <memory>
#include <string>
#include <unordered_map>
#include <vector>
#include <utility>

#include "Engine.h"
#include "NacreAndroidBinding.h"
#include "NacreDrawingHelpers.h"
#include "NacreWidgetsHelpers.h"
#include "NacreSystemHelpers.h"
#include "NacreListsLayoutHelpers.h"
#include "NacreDeviceHelpers.h"
#include "NacreWindowHelpers.h"
#include "NacreAnimationHelpers.h"
#include "NacreImageHelpers.h"
#include "NacreListExtrasHelpers.h"
#include "NacreTextHelpers.h"
#include "NacreContentShareHelpers.h"
#include "NacreAutofillHelpers.h"
#include "NacreNotificationLocationHelpers.h"
#include "NacreMediaHelpers.h"
#include "NacreAccessibilityHelpers.h"
#include "NacreWebViewHelpers.h"
#include "UrlParts.h"

namespace {

constexpr const char* kLogTag = "Nacre";

int Priority(nacre::LogLevel level) {
  switch (level) {
    case nacre::LogLevel::Debug: return ANDROID_LOG_DEBUG;
    case nacre::LogLevel::Log:
    case nacre::LogLevel::Info: return ANDROID_LOG_INFO;
    case nacre::LogLevel::Warn: return ANDROID_LOG_WARN;
    case nacre::LogLevel::Error: return ANDROID_LOG_ERROR;
  }
  return ANDROID_LOG_INFO;
}

// One logcat entry holds about 4 KB at most; long messages are split by line, each chunk no longer
// than this
constexpr size_t kMaxChunk = 4000;

void WriteLog(nacre::LogLevel level, const std::string& message) {
  const int priority = Priority(level);
  size_t start = 0;
  do {
    size_t end = message.find('\n', start);
    if (end == std::string::npos) end = message.size();
    while (end - start > kMaxChunk) {
      // Do not cut in the middle of a UTF-8 multi-byte character
      size_t cut = start + kMaxChunk;
      while (cut > start && (static_cast<unsigned char>(message[cut]) & 0xC0) == 0x80) --cut;
      __android_log_write(priority, kLogTag, message.substr(start, cut - start).c_str());
      start = cut;
    }
    __android_log_write(priority, kLogTag, message.substr(start, end - start).c_str());
    start = end + 1;
  } while (start < message.size());
}

// The byte array is taken as UTF-8 as is: Kotlin already encoded it as UTF-8. GetStringUTFChars is
// not used: it returns Java's "modified UTF-8", which splits four-byte characters into two
// surrogates
std::string FromBytes(JNIEnv* env, jbyteArray bytes) {
  if (bytes == nullptr) return std::string();
  const jsize length = env->GetArrayLength(bytes);
  std::string out(static_cast<size_t>(length), '\0');
  if (length > 0) env->GetByteArrayRegion(bytes, 0, length, reinterpret_cast<jbyte*>(out.data()));
  return out;
}

JavaVM* g_vm = nullptr;

// The engine is used on the main thread throughout, and the main thread has long been attached to
// the JVM; this only fetches its JNIEnv
JNIEnv* CurrentEnv() {
  JNIEnv* env = nullptr;
  g_vm->GetEnv(reinterpret_cast<void**>(&env), JNI_VERSION_1_6);
  return env;
}

// One runtime: the engine, plus what callbacks into Kotlin need
struct Runtime {
  std::unique_ptr<nacre::Engine> engine;
  jobject self = nullptr;    // global reference to NacreRuntime
  jobject bridge = nullptr;  // global reference to NativeBridge
  jmethodID schedule_wakeup = nullptr;
  jmethodID post_task = nullptr;
  // NativeBridge methods
  jmethodID intern = nullptr;
  jmethodID intern_owned = nullptr;
  jmethodID object_for = nullptr;
  jmethodID retain = nullptr;
  jmethodID release = nullptr;
  jmethodID activity_lifecycle_state = nullptr;
  jmethodID activity_handles_back = nullptr;
  jmethodID set_activity_handles_back = nullptr;
  jmethodID activity_configuration_json = nullptr;
  jmethodID view_request_disallow_intercept = nullptr;
  jmethodID view_touch_intercept = nullptr;
  jmethodID set_view_touch_intercept = nullptr;
  jmethodID view_perform_haptic_feedback = nullptr;
  jmethodID class_name_of = nullptr;
  jmethodID construct = nullptr;
  jmethodID read_property = nullptr;
  jmethodID write_property = nullptr;
  jmethodID read_class_object_property = nullptr;
  jmethodID call_method = nullptr;
  jmethodID call_object_method = nullptr;
  jmethodID set_event_subscription = nullptr;
  jmethodID error_text = nullptr;
  jmethodID create_blob = nullptr;
  jmethodID call_async = nullptr;
  jmethodID call_class_method = nullptr;
  jmethodID call_class_object_method = nullptr;
  jmethodID read_object_async = nullptr;
  jmethodID fetch_start = nullptr;
  jmethodID fetch_read_body = nullptr;
  jmethodID fetch_cancel = nullptr;
  jmethodID fetch_release = nullptr;
  jmethodID crypto_op = nullptr;
  // Tasks handed over by post_task are kept here; Kotlin queues them on the main thread, and when
  // their turn comes they are fetched by number and run
  std::unordered_map<int64_t, std::function<void()>> tasks;
  int64_t next_task_id = 1;
  std::unordered_map<jlong, jobject> global_refs;
};

Runtime* g_active_runtime = nullptr;
std::unordered_map<std::string, jclass> g_class_cache;

Runtime* FromHandle(jlong handle) { return reinterpret_cast<Runtime*>(handle); }

// The "pointer" handed to the engine is a number issued by NativeBridge, not a real address: Java
// objects have no fixed address, and the same object must always map to the same wrapper, which
// only a number can do
void* PtrOf(jlong id) { return reinterpret_cast<void*>(static_cast<uintptr_t>(id)); }
jlong IdOf(void* ptr) { return static_cast<jlong>(reinterpret_cast<uintptr_t>(ptr)); }

// When the Java heap runs out, New*Array returns nullptr with an OutOfMemoryError pending. Calling
// JNI with a pending exception is undefined behavior (the following Set*ArrayRegion would crash):
// clear it
void ClearPending(JNIEnv* env) {
  if (env->ExceptionCheck()) env->ExceptionClear();
}

// The message returned when the array for data going to Java cannot be created (Java heap
// exhausted, or longer than a Java array can be): JS throws RangeError, a Promise rejects with
// RangeError (out of memory and text that is too long are always RangeError)
std::string OutOfMemoryText(size_t bytes) {
  return std::string(1, nacre::kNamedErrorMarker) + "RangeError" + nacre::kNamedErrorMarker +
         "out of memory: could not pass " + std::to_string(bytes) + " bytes to Java";
}

// Returns nullptr when the array cannot be created (the pending exception is already cleared); the
// caller stops calling Java and returns OutOfMemoryText
jbyteArray ToBytes(JNIEnv* env, const std::string& text) {
  if (text.size() > static_cast<size_t>(INT32_MAX)) return nullptr;
  jbyteArray out = env->NewByteArray(static_cast<jsize>(text.size()));
  if (out == nullptr) {
    ClearPending(env);
    return nullptr;
  }
  env->SetByteArrayRegion(out, 0, static_cast<jsize>(text.size()),
                          reinterpret_cast<const jbyte*>(text.data()));
  return out;
}

jlongArray ToIds(JNIEnv* env, const std::vector<void*>& ptrs) {
  jlongArray out = env->NewLongArray(static_cast<jsize>(ptrs.size()));
  if (out == nullptr) {
    ClearPending(env);
    return nullptr;
  }
  std::vector<jlong> ids;
  ids.reserve(ptrs.size());
  for (void* p : ptrs) ids.push_back(IdOf(p));
  if (!ids.empty()) env->SetLongArrayRegion(out, 0, static_cast<jsize>(ids.size()), ids.data());
  return out;
}

// Class names are all ASCII, so GetStringUTFChars is enough
std::string FromAsciiString(JNIEnv* env, jstring text) {
  if (text == nullptr) return std::string();
  const char* chars = env->GetStringUTFChars(text, nullptr);
  std::string out(chars != nullptr ? chars : "");
  if (chars != nullptr) env->ReleaseStringUTFChars(text, chars);
  return out;
}

// Kotlin threw: clear the exception and let NativeBridge.errorText turn it into the message the
// engine understands (argument errors are plain text and JS throws TypeError; errors thrown by Java
// itself carry "\x01ClassName\x01"). Returns false if nothing was thrown
bool TakeError(JNIEnv* env, Runtime* runtime, std::string* error) {
  if (!env->ExceptionCheck()) return false;
  jthrowable thrown = env->ExceptionOccurred();
  env->ExceptionClear();
  auto text = static_cast<jbyteArray>(env->CallObjectMethod(runtime->bridge, runtime->error_text, thrown));
  if (env->ExceptionCheck()) {   // this step failed too; only a generic message is left
    env->ExceptionClear();
    if (error != nullptr) *error = "native call failed";
  } else if (error != nullptr) {
    *error = FromBytes(env, text);
  }
  env->DeleteLocalRef(thrown);
  return true;
}

// After calling Java to retain, release or post a task: on the Kotlin side these are only HashMap
// inserts and removals and putting one message on a queue, which throw only when the Java heap is
// exhausted. If one throws, clear it and log, instead of calling JNI with a pending exception
void ClearAfterCall(JNIEnv* env, const char* what) {
  if (!env->ExceptionCheck()) return;
  env->ExceptionClear();
  __android_log_print(ANDROID_LOG_ERROR, kLogTag, "%s threw on the Java side; the exception was cleared",
                      what);
}

// The arguments of an async call cannot be handed over: reject that Promise on the next turn, not
// right now while the engine is calling in
void PostReject(JNIEnv* env, Runtime* runtime, int call_id, size_t bytes) {
  const int64_t id = runtime->next_task_id++;
  const std::string text = OutOfMemoryText(bytes);
  const size_t end = text.find(nacre::kNamedErrorMarker, 1);
  runtime->tasks.emplace(id, [runtime, call_id, message = text.substr(end + 1)] {
    runtime->engine->RejectCall(call_id, "RangeError", message);
  });
  env->CallVoidMethod(runtime->self, runtime->post_task, static_cast<jlong>(id));
  ClearAfterCall(env, "postTask");
}

nacre::NativeObjectRef RefOf(JNIEnv* env, Runtime* runtime, jlong id) {
  if (id == 0) return {};
  auto name = static_cast<jstring>(env->CallObjectMethod(runtime->bridge, runtime->class_name_of, id));
  std::string class_name = FromAsciiString(env, name);
  env->DeleteLocalRef(name);
  return {PtrOf(id), class_name};
}

// These entry points all come back from messages on the main thread; after a round of JS, process
// the tasks posted by the V8 platform (microtasks are drained automatically by kAuto), same as
// iOS's postToJS:
void AfterTask(Runtime* runtime) {
  if (runtime->engine) runtime->engine->PumpMessageLoop();
}

}  // namespace

extern "C" JNIEXPORT jint JNI_OnLoad(JavaVM* vm, void*) {
  g_vm = vm;
  return JNI_VERSION_1_6;
}

extern "C" JNIEXPORT jlong JNICALL
Java_nacre_runtime_NacreRuntime_nativeCreate(JNIEnv* env, jclass, jobject self, jobject bridge) {
  nacre::Engine::InitializeV8Once();

  auto* runtime = new Runtime();
  runtime->self = env->NewGlobalRef(self);
  jclass cls = env->GetObjectClass(self);
  runtime->schedule_wakeup = env->GetMethodID(cls, "scheduleWakeup", "(D)V");
  runtime->post_task = env->GetMethodID(cls, "postTask", "(J)V");
  env->DeleteLocalRef(cls);

  runtime->bridge = env->NewGlobalRef(bridge);
  jclass bridge_class = env->GetObjectClass(bridge);
  runtime->intern = env->GetMethodID(bridge_class, "intern", "(Ljava/lang/Object;)J");
  runtime->intern_owned = env->GetMethodID(bridge_class, "internOwned", "(Ljava/lang/Object;J)J");
  runtime->object_for = env->GetMethodID(bridge_class, "objectFor", "(J)Ljava/lang/Object;");
  runtime->retain = env->GetMethodID(bridge_class, "retain", "(J)V");
  runtime->release = env->GetMethodID(bridge_class, "release", "(J)Z");
  runtime->activity_lifecycle_state =
      env->GetMethodID(bridge_class, "activityLifecycleState", "(J)Ljava/lang/String;");
  runtime->activity_handles_back = env->GetMethodID(bridge_class, "activityHandlesBack", "(J)Z");
  runtime->set_activity_handles_back =
      env->GetMethodID(bridge_class, "setActivityHandlesBack", "(JZ)V");
  runtime->activity_configuration_json =
      env->GetMethodID(bridge_class, "activityConfigurationJson", "(J)Ljava/lang/String;");
  runtime->view_request_disallow_intercept =
      env->GetMethodID(bridge_class, "viewRequestDisallowIntercept", "(JZ)V");
  runtime->view_touch_intercept = env->GetMethodID(bridge_class, "viewTouchIntercept", "(J)Ljava/lang/String;");
  runtime->set_view_touch_intercept =
      env->GetMethodID(bridge_class, "setViewTouchIntercept", "(JLjava/lang/String;)Ljava/lang/String;");
  runtime->view_perform_haptic_feedback =
      env->GetMethodID(bridge_class, "viewPerformHapticFeedback", "(JLjava/lang/String;ZZ)Z");
  runtime->class_name_of = env->GetMethodID(bridge_class, "classNameOf", "(J)Ljava/lang/String;");
  runtime->construct = env->GetMethodID(bridge_class, "construct", "(Ljava/lang/String;[B[J)J");
  runtime->read_property = env->GetMethodID(bridge_class, "readProperty", "(JLjava/lang/String;)[B");
  runtime->write_property = env->GetMethodID(bridge_class, "writeProperty", "(JLjava/lang/String;[B)[B");
  runtime->read_class_object_property = env->GetMethodID(
      bridge_class, "readClassObjectProperty", "(Ljava/lang/String;Ljava/lang/String;)J");
  runtime->call_method = env->GetMethodID(bridge_class, "callMethod", "(JLjava/lang/String;[B[J)[B");
  runtime->call_object_method =
      env->GetMethodID(bridge_class, "callObjectMethod", "(JLjava/lang/String;[B[J)J");
  runtime->set_event_subscription =
      env->GetMethodID(bridge_class, "setEventSubscription", "(JLjava/lang/String;Z)V");
  runtime->error_text = env->GetMethodID(bridge_class, "errorText", "(Ljava/lang/Throwable;)[B");
  runtime->create_blob = env->GetMethodID(bridge_class, "createBlob", "([[B[B)J");
  runtime->call_async = env->GetMethodID(bridge_class, "callAsync", "(JLjava/lang/String;[B[JI)V");
  runtime->call_class_method = env->GetMethodID(
      bridge_class, "callClassMethod", "(Ljava/lang/String;Ljava/lang/String;[B[J)[B");
  runtime->call_class_object_method = env->GetMethodID(
      bridge_class, "callClassObjectMethod", "(Ljava/lang/String;Ljava/lang/String;[B[J)J");
  runtime->read_object_async =
      env->GetMethodID(bridge_class, "readObjectAsync", "(JLjava/lang/String;I)V");
  runtime->fetch_start = env->GetMethodID(bridge_class, "fetchStart", "([B[BJI)I");
  runtime->fetch_read_body = env->GetMethodID(bridge_class, "fetchReadBody", "(ILjava/lang/String;I)V");
  runtime->fetch_cancel = env->GetMethodID(bridge_class, "fetchCancel", "(I)V");
  runtime->fetch_release = env->GetMethodID(bridge_class, "fetchRelease", "(I)V");
  runtime->crypto_op = env->GetMethodID(bridge_class, "cryptoOp",
                                       "(Ljava/lang/String;Ljava/lang/String;II[[BI)V");
  env->DeleteLocalRef(bridge_class);

  nacre::EngineHost host;
  host.log = WriteLog;
  host.parse_url = [](const std::string& url, const std::string& base) {
    return nacre::ParseUrlParts(url, base);
  };
  // The system's random source (bionic's arc4random draws from the kernel's getrandom):
  // cryptographically strong, never fails
  host.fill_random = [](void* bytes, size_t length) {
    arc4random_buf(bytes, length);
    return true;
  };
  // "Call me after delay_ms"; each call replaces the previous one, a negative value cancels. Kotlin
  // schedules it with the main thread's Handler, in the same queue as other main-thread messages,
  // so the order is deterministic
  host.schedule_wakeup = [runtime](double delay_ms) {
    CurrentEnv()->CallVoidMethod(runtime->self, runtime->schedule_wakeup, delay_ms);
  };
  // Appends a task to the end of the main-thread queue. The deferred settlement of unhandled
  // rejections goes through this
  host.post_task = [runtime](std::function<void()> task) {
    const int64_t id = runtime->next_task_id++;
    runtime->tasks.emplace(id, std::move(task));
    JNIEnv* env = CurrentEnv();
    env->CallVoidMethod(runtime->self, runtime->post_task, static_cast<jlong>(id));
    ClearAfterCall(env, "postTask");
  };

  // ---- Native objects: all forwarded to NativeBridge ----
  // Local references created in each callback are only released when the enclosing JNI call
  // returns, so each callback is wrapped in PushLocalFrame: the engine may call in thousands of
  // times in one round of JS, and without it the local reference table fills up
  struct Frame {
    JNIEnv* env;
    explicit Frame(JNIEnv* e) : env(e) { env->PushLocalFrame(16); }
    ~Frame() { env->PopLocalFrame(nullptr); }
  };
  host.retain_native = [runtime](void* ptr) {
    JNIEnv* env = CurrentEnv();
    env->CallVoidMethod(runtime->bridge, runtime->retain, IdOf(ptr));
    ClearAfterCall(env, "retain");
  };
  host.release_native = [runtime](void* ptr) {
    JNIEnv* env = CurrentEnv();
    jlong id = IdOf(ptr);
    jboolean dropped = env->CallBooleanMethod(runtime->bridge, runtime->release, id);
    ClearAfterCall(env, "release");
    if (dropped == JNI_TRUE) {
      auto it = runtime->global_refs.find(id);
      if (it != runtime->global_refs.end()) {
        env->DeleteGlobalRef(it->second);
        runtime->global_refs.erase(it);
      }
    }
  };
  host.guard_native_call = [](const char*, void (*invoke)(void* ctx), void* ctx) -> std::string {
    JNIEnv* env = CurrentEnv();
    env->PushLocalFrame(32);
    invoke(ctx);
    std::string error;
    if (g_active_runtime != nullptr) {
      TakeError(env, g_active_runtime, &error);
    } else if (env->ExceptionCheck()) {
      env->ExceptionClear();
      error = "native call failed";
    }
    env->PopLocalFrame(nullptr);
    return error;
  };
  host.construct_native = [runtime](const std::string& class_name, const std::string& packed,
                                    const std::vector<void*>& args, std::string* error) {
    JNIEnv* env = CurrentEnv();
    Frame frame(env);
    jbyteArray bytes = ToBytes(env, packed);
    jlongArray ids = ToIds(env, args);
    if (bytes == nullptr || ids == nullptr) {
      if (error != nullptr) *error = OutOfMemoryText(packed.size());
      return nacre::NativeObjectRef{};
    }
    jlong id = env->CallLongMethod(runtime->bridge, runtime->construct,
                                   env->NewStringUTF(class_name.c_str()), bytes, ids);
    if (TakeError(env, runtime, error)) return nacre::NativeObjectRef{};
    return RefOf(env, runtime, id);
  };
  host.read_property = [runtime](void* ptr, const std::string& name) {
    JNIEnv* env = CurrentEnv();
    Frame frame(env);
    auto json = static_cast<jbyteArray>(env->CallObjectMethod(
        runtime->bridge, runtime->read_property, IdOf(ptr), env->NewStringUTF(name.c_str())));
    if (TakeError(env, runtime, nullptr)) return std::string("null");
    return FromBytes(env, json);
  };
  host.write_property = [runtime](void* ptr, const std::string& name, const std::string& packed,
                                  std::string* error, std::string* warning) {
    JNIEnv* env = CurrentEnv();
    Frame frame(env);
    // What comes back is the warning's bytes: empty means the value was written; non-empty means
    // the value did not change but it is not an error (an enum got an unknown value). The engine
    // does not throw and hands this message to JS to log as a warning
    jbyteArray bytes = ToBytes(env, packed);
    if (bytes == nullptr) {
      if (error != nullptr) *error = OutOfMemoryText(packed.size());
      return;
    }
    auto text = static_cast<jbyteArray>(env->CallObjectMethod(
        runtime->bridge, runtime->write_property, IdOf(ptr), env->NewStringUTF(name.c_str()),
        bytes));
    if (TakeError(env, runtime, error)) return;
    if (warning != nullptr && text != nullptr && env->GetArrayLength(text) > 0) {
      *warning = FromBytes(env, text);
    }
  };
  host.read_class_object_property = [runtime](const std::string& class_name,
                                              const std::string& name) {
    JNIEnv* env = CurrentEnv();
    Frame frame(env);
    jlong id = env->CallLongMethod(runtime->bridge, runtime->read_class_object_property,
                                   env->NewStringUTF(class_name.c_str()),
                                   env->NewStringUTF(name.c_str()));
    if (TakeError(env, runtime, nullptr)) return nacre::NativeObjectRef{};
    return RefOf(env, runtime, id);
  };
  host.call_method = [runtime](void* ptr, const std::string& name, const std::string& packed,
                               const std::vector<void*>& args, std::string* error) {
    JNIEnv* env = CurrentEnv();
    Frame frame(env);
    jbyteArray bytes = ToBytes(env, packed);
    jlongArray ids = ToIds(env, args);
    if (bytes == nullptr || ids == nullptr) {
      if (error != nullptr) *error = OutOfMemoryText(packed.size());
      return std::string("null");
    }
    auto json = static_cast<jbyteArray>(env->CallObjectMethod(
        runtime->bridge, runtime->call_method, IdOf(ptr), env->NewStringUTF(name.c_str()), bytes,
        ids));
    if (TakeError(env, runtime, error)) return std::string("null");
    return FromBytes(env, json);
  };
  host.call_object_method = [runtime](void* ptr, const std::string& name,
                                      const std::string& packed,
                                      const std::vector<void*>& args, std::string* error) {
    JNIEnv* env = CurrentEnv();
    Frame frame(env);
    jbyteArray bytes = ToBytes(env, packed);
    jlongArray ids = ToIds(env, args);
    if (bytes == nullptr || ids == nullptr) {
      if (error != nullptr) *error = OutOfMemoryText(packed.size());
      return nacre::NativeObjectRef{};
    }
    jlong id = env->CallLongMethod(runtime->bridge, runtime->call_object_method, IdOf(ptr),
                                   env->NewStringUTF(name.c_str()), bytes, ids);
    if (TakeError(env, runtime, error)) return nacre::NativeObjectRef{};
    return RefOf(env, runtime, id);
  };
  host.set_event_subscription = [runtime](void* ptr, const std::string& type, bool on,
                                          std::string* error) {
    JNIEnv* env = CurrentEnv();
    Frame frame(env);
    env->CallVoidMethod(runtime->bridge, runtime->set_event_subscription, IdOf(ptr),
                        env->NewStringUTF(type.c_str()), on ? JNI_TRUE : JNI_FALSE);
    TakeError(env, runtime, error);
  };

  // Class methods whose return value is not a native object (the Intl group)
  host.call_class_method = [runtime](const std::string& class_name, const std::string& name,
                                     const std::string& packed, const std::vector<void*>& args,
                                     std::string* error) {
    JNIEnv* env = CurrentEnv();
    Frame frame(env);
    jbyteArray bytes = ToBytes(env, packed);
    jlongArray ids = ToIds(env, args);
    if (bytes == nullptr || ids == nullptr) {
      if (error != nullptr) *error = OutOfMemoryText(packed.size());
      return std::string("null");
    }
    auto json = static_cast<jbyteArray>(env->CallObjectMethod(
        runtime->bridge, runtime->call_class_method, env->NewStringUTF(class_name.c_str()),
        env->NewStringUTF(name.c_str()), bytes, ids));
    if (TakeError(env, runtime, error)) return std::string("null");
    return FromBytes(env, json);
  };

  // Class methods that return a native object (Typeface.create). null is 0
  host.call_class_object_method = [runtime](const std::string& class_name, const std::string& name,
                                            const std::string& packed,
                                            const std::vector<void*>& args, std::string* error) {
    JNIEnv* env = CurrentEnv();
    Frame frame(env);
    jbyteArray bytes = ToBytes(env, packed);
    jlongArray ids = ToIds(env, args);
    if (bytes == nullptr || ids == nullptr) {
      if (error != nullptr) *error = OutOfMemoryText(packed.size());
      return nacre::NativeObjectRef{};
    }
    jlong id = env->CallLongMethod(runtime->bridge, runtime->call_class_object_method,
                                   env->NewStringUTF(class_name.c_str()),
                                   env->NewStringUTF(name.c_str()), bytes, ids);
    if (TakeError(env, runtime, error)) return nacre::NativeObjectRef{};
    return RefOf(env, runtime, id);
  };

  // Methods that return a Promise (WebSocket's send, ping): Kotlin settles the result back on the
  // main thread
  host.call_async = [runtime](void* ptr, const std::string& name, const std::string& packed,
                              const std::vector<void*>& args, int call_id) {
    JNIEnv* env = CurrentEnv();
    Frame frame(env);
    jbyteArray bytes = ToBytes(env, packed);
    jlongArray ids = ToIds(env, args);
    if (bytes == nullptr || ids == nullptr) {
      PostReject(env, runtime, call_id, packed.size());
      return;
    }
    env->CallVoidMethod(runtime->bridge, runtime->call_async, IdOf(ptr),
                        env->NewStringUTF(name.c_str()), bytes, ids, static_cast<jint>(call_id));
    TakeError(env, runtime, nullptr);
  };

  // ---- Blob and fetch: all forwarded to NativeBridge; Kotlin settles results back on the main
  // thread ---- Each part is first copied into a Java byte[]: when one part, or several parts
  // together, exceed the Java heap limit it cannot be created, and RangeError is returned
  host.create_blob = [runtime](const std::vector<std::pair<const void*, size_t>>& parts,
                               const std::string& type, std::string* error) {
    JNIEnv* env = CurrentEnv();
    Frame frame(env);
    jclass byte_array_class = env->FindClass("[B");
    jobjectArray java_parts =
        env->NewObjectArray(static_cast<jsize>(parts.size()), byte_array_class, nullptr);
    if (java_parts == nullptr) {
      ClearPending(env);
      if (error != nullptr) *error = OutOfMemoryText(parts.size() * sizeof(void*));
      return nacre::NativeObjectRef{};
    }
    for (size_t i = 0; i < parts.size(); i++) {
      jbyteArray bytes = parts[i].second > static_cast<size_t>(INT32_MAX)
                             ? nullptr
                             : env->NewByteArray(static_cast<jsize>(parts[i].second));
      if (bytes == nullptr) {
        ClearPending(env);
        if (error != nullptr) *error = OutOfMemoryText(parts[i].second);
        return nacre::NativeObjectRef{};
      }
      // The pointer of a zero-length part may be null
      if (parts[i].second > 0) {
        env->SetByteArrayRegion(bytes, 0, static_cast<jsize>(parts[i].second),
                                static_cast<const jbyte*>(parts[i].first));
      }
      env->SetObjectArrayElement(java_parts, static_cast<jsize>(i), bytes);
      env->DeleteLocalRef(bytes);
    }
    jbyteArray type_bytes = ToBytes(env, type);
    if (type_bytes == nullptr) {
      if (error != nullptr) *error = OutOfMemoryText(type.size());
      return nacre::NativeObjectRef{};
    }
    jlong id = env->CallLongMethod(runtime->bridge, runtime->create_blob, java_parts, type_bytes);
    if (TakeError(env, runtime, error)) return nacre::NativeObjectRef{};
    return RefOf(env, runtime, id);
  };
  // crypto.subtle: the bytes are copied into Java arrays; Kotlin runs the operation on the system's
  // JCA in the background and settles back on the main thread
  host.crypto_op = [runtime](nacre::CryptoRequest request, int call_id) {
    JNIEnv* env = CurrentEnv();
    Frame frame(env);
    size_t total = 0;
    for (const auto& input : request.inputs) total += input.size();
    jclass byte_array_class = env->FindClass("[B");
    jobjectArray inputs = env->NewObjectArray(static_cast<jsize>(request.inputs.size()),
                                              byte_array_class, nullptr);
    if (inputs == nullptr) {
      ClearPending(env);
      PostReject(env, runtime, call_id, total);
      return;
    }
    for (size_t i = 0; i < request.inputs.size(); i++) {
      const auto& input = request.inputs[i];
      jbyteArray bytes = input.size() > static_cast<size_t>(INT32_MAX)
                             ? nullptr
                             : env->NewByteArray(static_cast<jsize>(input.size()));
      if (bytes == nullptr) {
        ClearPending(env);
        PostReject(env, runtime, call_id, total);
        return;
      }
      if (!input.empty()) {
        env->SetByteArrayRegion(bytes, 0, static_cast<jsize>(input.size()),
                                reinterpret_cast<const jbyte*>(input.data()));
      }
      env->SetObjectArrayElement(inputs, static_cast<jsize>(i), bytes);
      env->DeleteLocalRef(bytes);
    }
    jstring op = env->NewStringUTF(request.op.c_str());
    jstring hash = env->NewStringUTF(request.hash.c_str());
    if (op == nullptr || hash == nullptr) {
      ClearPending(env);
      PostReject(env, runtime, call_id, total);
      return;
    }
    env->CallVoidMethod(runtime->bridge, runtime->crypto_op, op, hash,
                        static_cast<jint>(request.iterations), static_cast<jint>(request.length),
                        inputs, static_cast<jint>(call_id));
    TakeError(env, runtime, nullptr);
  };
  host.read_object_async = [runtime](void* ptr, const std::string& kind, int call_id) {
    JNIEnv* env = CurrentEnv();
    Frame frame(env);
    env->CallVoidMethod(runtime->bridge, runtime->read_object_async, IdOf(ptr),
                        env->NewStringUTF(kind.c_str()), static_cast<jint>(call_id));
    TakeError(env, runtime, nullptr);
  };
  host.fetch_start = [runtime](const std::string& url, const std::string& options_json,
                               void* body, int call_id) {
    JNIEnv* env = CurrentEnv();
    Frame frame(env);
    jbyteArray url_bytes = ToBytes(env, url);
    jbyteArray options_bytes = ToBytes(env, options_json);
    if (url_bytes == nullptr || options_bytes == nullptr) {
      PostReject(env, runtime, call_id, url.size() + options_json.size());
      return 0;
    }
    jint id = env->CallIntMethod(runtime->bridge, runtime->fetch_start, url_bytes, options_bytes,
                                 IdOf(body), static_cast<jint>(call_id));
    if (TakeError(env, runtime, nullptr)) return 0;
    return static_cast<int>(id);
  };
  host.fetch_read_body = [runtime](int request_id, const std::string& kind, int call_id) {
    JNIEnv* env = CurrentEnv();
    Frame frame(env);
    env->CallVoidMethod(runtime->bridge, runtime->fetch_read_body, static_cast<jint>(request_id),
                        env->NewStringUTF(kind.c_str()), static_cast<jint>(call_id));
    TakeError(env, runtime, nullptr);
  };
  host.fetch_cancel = [runtime](int request_id) {
    JNIEnv* env = CurrentEnv();
    env->CallVoidMethod(runtime->bridge, runtime->fetch_cancel, static_cast<jint>(request_id));
    TakeError(env, runtime, nullptr);
  };
  host.fetch_release = [runtime](int request_id) {
    JNIEnv* env = CurrentEnv();
    env->CallVoidMethod(runtime->bridge, runtime->fetch_release, static_cast<jint>(request_id));
    TakeError(env, runtime, nullptr);
  };

  g_active_runtime = runtime;
  runtime->engine = std::make_unique<nacre::Engine>(std::move(host));
  return reinterpret_cast<jlong>(runtime);
}

JNIEnv* NacreCurrentEnv() { return CurrentEnv(); }

jclass NacreFindGlobalClass(JNIEnv* env, const char* internal_name) {
  auto it = g_class_cache.find(internal_name);
  if (it != g_class_cache.end()) return it->second;
  jclass local = env->FindClass(internal_name);
  if (!local) return nullptr;
  auto global = static_cast<jclass>(env->NewGlobalRef(local));
  env->DeleteLocalRef(local);
  g_class_cache.emplace(internal_name, global);
  return global;
}

jobject NacreBridge() { return g_active_runtime ? g_active_runtime->bridge : nullptr; }

std::string NacreClassName(JNIEnv* env, void* ptr) {
  if (!ptr || !g_active_runtime) return {};
  auto name = static_cast<jstring>(env->CallObjectMethod(
      g_active_runtime->bridge, g_active_runtime->class_name_of, IdOf(ptr)));
  if (env->ExceptionCheck()) {
    env->ExceptionClear();
    return {};
  }
  if (!name) return {};
  std::string out = FromAsciiString(env, name);
  env->DeleteLocalRef(name);
  return out;
}

void NacreReleaseCallback(int callback_id) {
  if (g_active_runtime && g_active_runtime->engine) {
    g_active_runtime->engine->ReleaseCallback(callback_id);
  }
}

jobject NacreObject(JNIEnv* env, void* ptr) {
  if (!ptr || !g_active_runtime) return nullptr;
  jlong id = IdOf(ptr);
  auto it = g_active_runtime->global_refs.find(id);
  if (it != g_active_runtime->global_refs.end()) return it->second;
  jobject local = env->CallObjectMethod(g_active_runtime->bridge, g_active_runtime->object_for, id);
  if (env->ExceptionCheck()) {
    env->ExceptionClear();
    return nullptr;
  }
  if (!local) return nullptr;
  jobject global = env->NewGlobalRef(local);
  env->DeleteLocalRef(local);
  g_active_runtime->global_refs.emplace(id, global);
  return global;
}

jobject NacreRequireSelf(nacre::NativeCall& call, const char* what) {
  void* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(call.IsInstance()
                            ? std::string(what) + ": this object's activity has been destroyed"
                            : std::string(what) + ": Illegal invocation");
    return nullptr;
  }
  jobject obj = NacreObject(CurrentEnv(), raw);
  if (!obj) {
    call.ThrowTypeError(std::string(what) + ": this object's activity has been destroyed");
    return nullptr;
  }
  return obj;
}

bool NacreCheckJavaException(JNIEnv* env, nacre::NativeCall& call) {
  if (!env->ExceptionCheck()) return false;
  std::string message;
  if (g_active_runtime != nullptr) {
    TakeError(env, g_active_runtime, &message);
  } else {
    env->ExceptionClear();
    message = "native call failed";
  }
  if (!message.empty() && message[0] == nacre::kNamedErrorMarker) {
    size_t second = message.find(nacre::kNamedErrorMarker, 1);
    if (second != std::string::npos) {
      call.ThrowError(message.substr(1, second - 1), message.substr(second + 1));
      return true;
    }
  }
  call.ThrowTypeError(message.empty() ? "native call failed" : message);
  return true;
}

void* NacreIntern(JNIEnv* env, jobject local_obj) {
  if (!local_obj || !g_active_runtime) return nullptr;
  jlong id = env->CallLongMethod(g_active_runtime->bridge, g_active_runtime->intern, local_obj);
  if (env->ExceptionCheck()) {
    env->ExceptionClear();
    return nullptr;
  }
  if (g_active_runtime->global_refs.find(id) == g_active_runtime->global_refs.end()) {
    g_active_runtime->global_refs.emplace(id, env->NewGlobalRef(local_obj));
  }
  return PtrOf(id);
}

void* NacreInternOwned(JNIEnv* env, jobject local_obj, void* owner_ptr) {
  if (!local_obj || !g_active_runtime) return nullptr;
  jlong id = env->CallLongMethod(g_active_runtime->bridge, g_active_runtime->intern_owned,
                                 local_obj, IdOf(owner_ptr));
  if (env->ExceptionCheck()) {
    env->ExceptionClear();
    return nullptr;
  }
  if (g_active_runtime->global_refs.find(id) == g_active_runtime->global_refs.end()) {
    g_active_runtime->global_refs.emplace(id, env->NewGlobalRef(local_obj));
  }
  return PtrOf(id);
}

jstring NacreToJString(JNIEnv* env, const std::u16string& text) {
  return env->NewString(reinterpret_cast<const jchar*>(text.data()),
                        static_cast<jsize>(text.size()));
}

std::u16string NacreFromCharSequence(JNIEnv* env, jobject cs) {
  if (!cs) return {};
  static jclass str_cls = NacreFindGlobalClass(env, "java/lang/String");
  jstring s = nullptr;
  if (env->IsInstanceOf(cs, str_cls)) {
    s = static_cast<jstring>(cs);
  } else {
    static jclass cs_cls = NacreFindGlobalClass(env, "java/lang/CharSequence");
    static jmethodID to_str = env->GetMethodID(cs_cls, "toString", "()Ljava/lang/String;");
    s = static_cast<jstring>(env->CallObjectMethod(cs, to_str));
  }
  if (!s) return {};
  jsize len = env->GetStringLength(s);
  const jchar* chars = env->GetStringChars(s, nullptr);
  std::u16string out(reinterpret_cast<const char16_t*>(chars), static_cast<size_t>(len));
  env->ReleaseStringChars(s, chars);
  return out;
}

static void Activity_density_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "density");
  if (!self) return;
  JNIEnv* env = CurrentEnv();
  static jclass act_cls = NacreFindGlobalClass(env, "android/app/Activity");
  static jmethodID get_res = env->GetMethodID(act_cls, "getResources", "()Landroid/content/res/Resources;");
  static jclass res_cls = NacreFindGlobalClass(env, "android/content/res/Resources");
  static jmethodID get_dm = env->GetMethodID(res_cls, "getDisplayMetrics", "()Landroid/util/DisplayMetrics;");
  static jclass dm_cls = NacreFindGlobalClass(env, "android/util/DisplayMetrics");
  static jfieldID density_fid = env->GetFieldID(dm_cls, "density", "F");
  jobject res = env->CallObjectMethod(self, get_res);
  if (NacreCheckJavaException(env, call)) return;
  jobject dm = env->CallObjectMethod(res, get_dm);
  if (NacreCheckJavaException(env, call)) return;
  jfloat density = env->GetFloatField(dm, density_fid);
  call.ReturnNumber(static_cast<double>(density));
}

static void Activity_lifecycleState_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "lifecycleState");
  if (!self || !g_active_runtime) return;
  JNIEnv* env = CurrentEnv();
  auto res = static_cast<jstring>(env->CallObjectMethod(
      g_active_runtime->bridge, g_active_runtime->activity_lifecycle_state, IdOf(call.SelfPtr())));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnString(FromAsciiString(env, res));
}

static void Activity_handlesBack_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "handlesBack");
  if (!self || !g_active_runtime) return;
  JNIEnv* env = CurrentEnv();
  jboolean res = env->CallBooleanMethod(g_active_runtime->bridge,
                                        g_active_runtime->activity_handles_back, IdOf(call.SelfPtr()));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

static void Activity_handlesBack_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "handlesBack");
  if (!self || !g_active_runtime) return;
  bool val = false;
  if (!call.AsBool(0, &val)) return;
  JNIEnv* env = CurrentEnv();
  env->CallVoidMethod(g_active_runtime->bridge, g_active_runtime->set_activity_handles_back,
                      IdOf(call.SelfPtr()), val ? JNI_TRUE : JNI_FALSE);
  NacreCheckJavaException(env, call);
}

static void Activity_configuration_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "configuration");
  if (!self || !g_active_runtime) return;
  JNIEnv* env = CurrentEnv();
  auto res = static_cast<jstring>(env->CallObjectMethod(
      g_active_runtime->bridge, g_active_runtime->activity_configuration_json, IdOf(call.SelfPtr())));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnUtf16(NacreFromCharSequence(env, res));
}

static void Activity_configuration_Obj_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "configuration");
  if (!self || !g_active_runtime) return;
  JNIEnv* env = CurrentEnv();
  auto res = static_cast<jstring>(env->CallObjectMethod(
      g_active_runtime->bridge, g_active_runtime->activity_configuration_json, IdOf(call.SelfPtr())));
  if (NacreCheckJavaException(env, call)) return;
  std::u16string u16 = NacreFromCharSequence(env, res);
  // Convert to UTF-8 JSON for ReturnJson
  std::string utf8;
  for (char16_t ch : u16) {
    if (ch < 0x80) {
      utf8.push_back(static_cast<char>(ch));
    } else if (ch < 0x800) {
      utf8.push_back(static_cast<char>(0xC0 | (ch >> 6)));
      utf8.push_back(static_cast<char>(0x80 | (ch & 0x3F)));
    } else {
      utf8.push_back(static_cast<char>(0xE0 | (ch >> 12)));
      utf8.push_back(static_cast<char>(0x80 | ((ch >> 6) & 0x3F)));
      utf8.push_back(static_cast<char>(0x80 | (ch & 0x3F)));
    }
  }
  call.ReturnJson(utf8);
}

static void View_requestDisallowInterceptTouchEvent(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "requestDisallowInterceptTouchEvent");
  if (!self || !g_active_runtime) return;
  bool disallow = false;
  if (!call.AsBool(0, &disallow)) return;
  JNIEnv* env = CurrentEnv();
  env->CallVoidMethod(g_active_runtime->bridge, g_active_runtime->view_request_disallow_intercept,
                      IdOf(call.SelfPtr()), disallow ? JNI_TRUE : JNI_FALSE);
  NacreCheckJavaException(env, call);
}

static void View_performHapticFeedback(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "performHapticFeedback");
  if (!self || !g_active_runtime) return;
  std::string feedback;
  if (!call.AsString(0, &feedback)) return;
  bool ignore_view = false;
  bool ignore_global = false;
  if (call.ArgCount() >= 2 && !call.IsNullOrUndefined(1)) {
    if (!call.IsObjectValue(call.Arg(1))) {
      call.ThrowTypeError("performHapticFeedback: options must be an object");
      return;
    }
    if (!call.ReadBoolField(call.Arg(1), "ignoreViewSetting", false, &ignore_view)) return;
    if (!call.ReadBoolField(call.Arg(1), "ignoreGlobalSetting", false, &ignore_global)) return;
  }
  JNIEnv* env = CurrentEnv();
  jstring jfeedback = NacreToJString(env, std::u16string(feedback.begin(), feedback.end()));
  jboolean res = env->CallBooleanMethod(
      g_active_runtime->bridge, g_active_runtime->view_perform_haptic_feedback,
      IdOf(call.SelfPtr()), jfeedback, ignore_view ? JNI_TRUE : JNI_FALSE,
      ignore_global ? JNI_TRUE : JNI_FALSE);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

static void ViewGroup_touchIntercept_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "touchIntercept");
  if (!self || !g_active_runtime) return;
  JNIEnv* env = CurrentEnv();
  auto res = static_cast<jstring>(env->CallObjectMethod(
      g_active_runtime->bridge, g_active_runtime->view_touch_intercept, IdOf(call.SelfPtr())));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnString(FromAsciiString(env, res));
}

static void ViewGroup_touchIntercept_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "touchIntercept");
  if (!self || !g_active_runtime) return;
  std::string mode;
  if (!call.AsString(0, &mode)) return;
  JNIEnv* env = CurrentEnv();
  jstring jmode = env->NewStringUTF(mode.c_str());
  auto warn = static_cast<jstring>(env->CallObjectMethod(
      g_active_runtime->bridge, g_active_runtime->set_view_touch_intercept, IdOf(call.SelfPtr()), jmode));
  if (NacreCheckJavaException(env, call)) return;
  std::string msg = FromAsciiString(env, warn);
  if (!msg.empty()) call.Warn(msg);
}

extern "C" JNIEXPORT void JNICALL
Java_nacre_runtime_NacreRuntime_nativeRegisterBindings(JNIEnv*, jclass, jlong handle, jint sdk_int) {
  Runtime* runtime = FromHandle(handle);
  if (!runtime || !runtime->engine) return;
  RegisterViewGen(runtime->engine.get(), static_cast<int>(sdk_int));
  RegisterDrawingGen(runtime->engine.get(), static_cast<int>(sdk_int));
  RegisterDrawingHelpers(runtime->engine.get(), static_cast<int>(sdk_int));
  RegisterWidgetsGen(runtime->engine.get(), static_cast<int>(sdk_int));
  RegisterWidgetsHelpers(runtime->engine.get(), static_cast<int>(sdk_int));
  RegisterSystemGen(runtime->engine.get(), static_cast<int>(sdk_int));
  RegisterSystemHelpers(runtime->engine.get(), static_cast<int>(sdk_int));
  RegisterBiometricHelpers(runtime->engine.get(), static_cast<int>(sdk_int));
  RegisterListsLayoutHelpers(runtime->engine.get(), static_cast<int>(sdk_int));
  RegisterDeviceHelpers(runtime->engine.get(), static_cast<int>(sdk_int));
  RegisterWindowHelpers(runtime->engine.get(), static_cast<int>(sdk_int));
  RegisterAnimationHelpers(runtime->engine.get(), static_cast<int>(sdk_int));
  RegisterImageHelpers(runtime->engine.get(), static_cast<int>(sdk_int));
  RegisterListExtrasHelpers(runtime->engine.get(), static_cast<int>(sdk_int));
  RegisterTextHelpers(runtime->engine.get(), static_cast<int>(sdk_int));
  RegisterContentShareHelpers(runtime->engine.get(), static_cast<int>(sdk_int));
  RegisterAutofillHelpers(runtime->engine.get(), static_cast<int>(sdk_int));
  RegisterNotificationLocationHelpers(runtime->engine.get(), static_cast<int>(sdk_int));
  RegisterMediaHelpers(runtime->engine.get(), static_cast<int>(sdk_int));
  RegisterAccessibilityHelpers(runtime->engine.get(), static_cast<int>(sdk_int));
  RegisterWebViewHelpers(runtime->engine.get(), static_cast<int>(sdk_int));
  runtime->engine->ExtendClass(
      "Activity",
      {
          {"density", Activity_density_Get, nullptr, nullptr},
          {"lifecycleState", Activity_lifecycleState_Get, nullptr, nullptr},
          {"handlesBack", Activity_handlesBack_Get, Activity_handlesBack_Set, nullptr},
          {"configuration", Activity_configuration_Obj_Get, nullptr, nullptr},
      },
      {});
  runtime->engine->ExtendClass(
      "View",
      {},
      {
          {"requestDisallowInterceptTouchEvent", View_requestDisallowInterceptTouchEvent, nullptr},
          {"performHapticFeedback", View_performHapticFeedback, nullptr},
      });
  runtime->engine->ExtendClass(
      "ViewGroup",
      {
          {"touchIntercept", ViewGroup_touchIntercept_Get, ViewGroup_touchIntercept_Set, nullptr},
      },
      {});
}

extern "C" JNIEXPORT void JNICALL
Java_nacre_runtime_NacreRuntime_nativeForgetIds(JNIEnv* env, jclass, jlong handle,
                                                jlongArray ids_arr) {
  Runtime* runtime = FromHandle(handle);
  if (!runtime || !ids_arr) return;
  jsize count = env->GetArrayLength(ids_arr);
  if (count <= 0) return;
  std::vector<jlong> ids(static_cast<size_t>(count));
  env->GetLongArrayRegion(ids_arr, 0, count, ids.data());
  for (jlong id : ids) {
    auto it = runtime->global_refs.find(id);
    if (it != runtime->global_refs.end()) {
      env->DeleteGlobalRef(it->second);
      runtime->global_refs.erase(it);
    }
  }
}

extern "C" JNIEXPORT jboolean JNICALL
Java_nacre_runtime_NacreRuntime_nativeRunBuiltinPart(JNIEnv* env, jclass, jlong handle,
                                                     jbyteArray name, jbyteArray source) {
  Runtime* runtime = FromHandle(handle);
  nacre::Script script{FromBytes(env, name), FromBytes(env, source)};
  const bool ok = runtime->engine->RunBuiltinPart(script);
  AfterTask(runtime);
  return ok ? JNI_TRUE : JNI_FALSE;
}

extern "C" JNIEXPORT void JNICALL
Java_nacre_runtime_NacreRuntime_nativeFinishBuiltinParts(JNIEnv*, jclass, jlong handle) {
  FromHandle(handle)->engine->FinishBuiltinParts();
}

extern "C" JNIEXPORT jboolean JNICALL
Java_nacre_runtime_NacreRuntime_nativeEvaluate(JNIEnv* env, jclass, jlong handle,
                                               jbyteArray name, jbyteArray source) {
  Runtime* runtime = FromHandle(handle);
  nacre::Script script{FromBytes(env, name), FromBytes(env, source)};
  const bool ok = runtime->engine->Evaluate(script);
  AfterTask(runtime);
  return ok ? JNI_TRUE : JNI_FALSE;
}

extern "C" JNIEXPORT void JNICALL
Java_nacre_runtime_NacreRuntime_nativeFireDueTimers(JNIEnv*, jclass, jlong handle) {
  Runtime* runtime = FromHandle(handle);
  runtime->engine->FireDueTimers();
  AfterTask(runtime);
}

extern "C" JNIEXPORT void JNICALL
Java_nacre_runtime_NacreRuntime_nativeRunTask(JNIEnv*, jclass, jlong handle, jlong id) {
  Runtime* runtime = FromHandle(handle);
  auto it = runtime->tasks.find(id);
  if (it == runtime->tasks.end()) return;
  std::function<void()> task = std::move(it->second);
  runtime->tasks.erase(it);
  task();
  AfterTask(runtime);
}

extern "C" JNIEXPORT void JNICALL
Java_nacre_runtime_NacreRuntime_nativeRunIdleTasks(JNIEnv*, jclass, jlong handle,
                                                   jdouble seconds) {
  FromHandle(handle)->engine->RunIdleTasks(seconds);
}

extern "C" JNIEXPORT void JNICALL
Java_nacre_runtime_NacreRuntime_nativeNotifyMemoryPressure(JNIEnv*, jclass, jlong handle) {
  Runtime* runtime = FromHandle(handle);
  runtime->engine->NotifyMemoryPressure();
  AfterTask(runtime);
}

// A system callback came in; dispatch it to this object's JS wrapper. Most are called by Kotlin on
// the next turn; activity configuration changes (density, system font size) are called
// synchronously, because the runtime has to reset view lengths before the next layout
extern "C" JNIEXPORT void JNICALL
Java_nacre_runtime_NacreRuntime_nativeEmitObjectEvent(JNIEnv* env, jclass, jlong handle, jlong id,
                                                      jstring class_name, jstring type) {
  Runtime* runtime = FromHandle(handle);
  runtime->engine->EmitObjectEvent({PtrOf(id), FromAsciiString(env, class_name)},
                                   FromAsciiString(env, type));
  AfterTask(runtime);
}

// Events with data (Kotlin has already deferred them to the next turn). eventClass is the class JS
// uses to build the event
extern "C" JNIEXPORT void JNICALL
Java_nacre_runtime_NacreRuntime_nativeEmitObjectEventJson(JNIEnv* env, jclass, jlong handle,
                                                          jlong id, jstring class_name,
                                                          jstring type, jbyteArray json,
                                                          jstring event_class) {
  Runtime* runtime = FromHandle(handle);
  runtime->engine->EmitObjectEventWithJSON({PtrOf(id), FromAsciiString(env, class_name)},
                                           FromAsciiString(env, type), FromBytes(env, json), false,
                                           FromAsciiString(env, event_class));
  AfterTask(runtime);
}

// Dispatched synchronously with data; returns whether a listener called preventDefault(). Kotlin
// calls it directly when the system asks on the spot and needs an answer immediately (a text
// field's beforeinput, the action key). When cancelable is false the event is not cancelable and
// the return value is always false
extern "C" JNIEXPORT jboolean JNICALL
Java_nacre_runtime_NacreRuntime_nativeEmitObjectEventJsonNow(JNIEnv* env, jclass, jlong handle,
                                                             jlong id, jstring class_name,
                                                             jstring type, jbyteArray json,
                                                             jstring event_class, jboolean cancelable) {
  Runtime* runtime = FromHandle(handle);
  bool prevented = runtime->engine->EmitObjectEventWithJSON(
      {PtrOf(id), FromAsciiString(env, class_name)}, FromAsciiString(env, type), FromBytes(env, json),
      cancelable == JNI_TRUE, FromAsciiString(env, event_class));
  AfterTask(runtime);
  return prevented ? JNI_TRUE : JNI_FALSE;
}

extern "C" JNIEXPORT void JNICALL
Java_nacre_runtime_NacreRuntime_nativeEmitObjectEventWith(JNIEnv* env, jclass, jlong handle,
                                                          jlong id, jstring class_name,
                                                          jstring type, jlong payload_id,
                                                          jstring payload_class,
                                                          jstring event_class) {
  Runtime* runtime = FromHandle(handle);
  runtime->engine->EmitObjectEventWith({PtrOf(id), FromAsciiString(env, class_name)},
                                       FromAsciiString(env, type),
                                       {PtrOf(payload_id), FromAsciiString(env, payload_class)},
                                       FromAsciiString(env, event_class));
  AfterTask(runtime);
}

// App-level event carrying a native object: the host shell calls it synchronously when an activity
// has been created (activitycreate) or is about to be destroyed (activitydestroy); the payload is {
// activity: <the activity> }. Goes through the outlet the engine reserves for app-level events
// (iOS's sceneconnect uses it too)
extern "C" JNIEXPORT void JNICALL
Java_nacre_runtime_NacreRuntime_nativeEmitAppEventWithObject(JNIEnv* env, jclass, jlong handle,
                                                             jstring type, jstring key, jlong id,
                                                             jstring class_name) {
  Runtime* runtime = FromHandle(handle);
  runtime->engine->EmitAppEventWithObject(FromAsciiString(env, type), FromAsciiString(env, key),
                                          {PtrOf(id), FromAsciiString(env, class_name)});
  AfterTask(runtime);
}

// ---- Settling async calls (Kotlin has already moved them onto the main thread) ----

extern "C" JNIEXPORT void JNICALL
Java_nacre_runtime_NacreRuntime_nativeSettleJson(JNIEnv* env, jclass, jlong handle, jint call_id,
                                                 jbyteArray json) {
  Runtime* runtime = FromHandle(handle);
  runtime->engine->SettleJSON(call_id, FromBytes(env, json));
  AfterTask(runtime);
}

// Copy the bytes into C++ memory and hand them to V8, which takes them over (frees them when
// collected). The memory of a Java array cannot be handed out directly: Java's GC may move it at
// any time
extern "C" JNIEXPORT void JNICALL
Java_nacre_runtime_NacreRuntime_nativeSettleBytes(JNIEnv* env, jclass, jlong handle, jint call_id,
                                                  jbyteArray data) {
  Runtime* runtime = FromHandle(handle);
  const jsize length = env->GetArrayLength(data);
  void* copy = malloc(length > 0 ? static_cast<size_t>(length) : 1);
  if (copy == nullptr) {
    // Not enough native memory for this copy: reject with RangeError
    runtime->engine->RejectCall(call_id, "RangeError",
                                "out of memory: could not allocate " + std::to_string(length) + " bytes");
    AfterTask(runtime);
    return;
  }
  if (length > 0) env->GetByteArrayRegion(data, 0, length, static_cast<jbyte*>(copy));
  runtime->engine->SettleBytes(call_id, copy, static_cast<size_t>(length),
                               [](void* d, size_t, void*) { free(d); }, nullptr);
  AfterTask(runtime);
}

extern "C" JNIEXPORT void JNICALL
Java_nacre_runtime_NacreRuntime_nativeSettleObject(JNIEnv* env, jclass, jlong handle, jint call_id,
                                                   jlong id, jstring class_name) {
  Runtime* runtime = FromHandle(handle);
  runtime->engine->SettleObject(call_id, {PtrOf(id), FromAsciiString(env, class_name)});
  AfterTask(runtime);
}

extern "C" JNIEXPORT void JNICALL
Java_nacre_runtime_NacreRuntime_nativeCallCallbackJson(JNIEnv* env, jclass, jlong handle,
                                                       jint callback_id, jbyteArray args_json) {
  Runtime* runtime = FromHandle(handle);
  if (!runtime || !runtime->engine) return;
  runtime->engine->CallCallbackJSON(callback_id, FromBytes(env, args_json));
  AfterTask(runtime);
}

extern "C" JNIEXPORT void JNICALL
Java_nacre_runtime_NacreRuntime_nativeReleaseCallback(JNIEnv*, jclass, jlong handle,
                                                      jint callback_id) {
  Runtime* runtime = FromHandle(handle);
  if (!runtime || !runtime->engine) return;
  runtime->engine->ReleaseCallback(callback_id);
}

extern "C" JNIEXPORT void JNICALL
Java_nacre_runtime_NacreRuntime_nativeReject(JNIEnv* env, jclass, jlong handle, jint call_id,
                                             jstring name, jbyteArray message) {
  Runtime* runtime = FromHandle(handle);
  runtime->engine->RejectCall(call_id, FromAsciiString(env, name), FromBytes(env, message));
  AfterTask(runtime);
}

extern "C" JNIEXPORT void JNICALL
Java_nacre_runtime_NacreRuntime_nativeDestroy(JNIEnv* env, jclass, jlong handle) {
  Runtime* runtime = FromHandle(handle);
  // Shut down the engine first: its destructor may still call back into the host, and self must
  // still be there then
  runtime->engine.reset();
  runtime->tasks.clear();
  for (auto& kv : runtime->global_refs) {
    env->DeleteGlobalRef(kv.second);
  }
  runtime->global_refs.clear();
  if (g_active_runtime == runtime) g_active_runtime = nullptr;
  env->DeleteGlobalRef(runtime->bridge);
  env->DeleteGlobalRef(runtime->self);
  delete runtime;
}

extern "C" JNIEXPORT jstring JNICALL
Java_nacre_runtime_NacreRuntime_nativeV8Version(JNIEnv* env, jclass) {
  return env->NewStringUTF(nacre::Engine::V8Version());
}
