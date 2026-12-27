// Native C++ V8 bindings for ContentResolver, View ReceiveContent (API 31+), and Activity Share.
#include "NacreContentShareHelpers.h"

#include <cstdint>
#include <string>
#include <vector>

#include "NacreAndroidBinding.h"

namespace {

jlong ObjId(void* ptr) {
  return static_cast<jlong>(reinterpret_cast<intptr_t>(ptr));
}

// ---- ContentResolver ----

void ContentResolver_getType(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "getType")) return;
  if (call.ArgCount() < 1 || !call.IsStringValue(call.Arg(0))) {
    call.ThrowTypeError("getType: uri must be a string");
    return;
  }
  std::u16string uri;
  if (!call.AsUtf16(0, &uri)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "contentResolverGetType", "(Ljava/lang/String;)Ljava/lang/String;");
  auto res = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid, NacreToJString(env, uri)));
  if (NacreCheckJavaException(env, call)) return;
  if (!res) { call.ReturnNull(); return; }
  call.ReturnUtf16(NacreFromCharSequence(env, res));
}

// ---- View ReceiveContent (SDK >= 31) ----

void View_receiveContentMimeTypesJson(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "receiveContentMimeTypes")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "viewReceiveContentMimeTypesJson", "(J)Ljava/lang/String;");
  auto res = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr())));
  if (NacreCheckJavaException(env, call)) return;
  std::u16string j16 = res ? NacreFromCharSequence(env, res) : u"[]";
  call.ReturnJson(std::string(j16.begin(), j16.end()));
}

void View_setReceiveContentMimeTypesRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "receiveContentMimeTypes")) return;
  std::vector<nacre::JsValue> elems;
  bool is_null = false;
  if (!call.AsJsArray(0, "receiveContentMimeTypes", false, &is_null, &elems)) return;
  int cb_id = 0;
  if (call.ArgCount() >= 2 && !call.IsNullOrUndefined(1)) {
    if (!call.AsCallback(1, false, &cb_id)) return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass str_cls = NacreFindGlobalClass(env, "java/lang/String");
  jobjectArray arr = env->NewObjectArray(static_cast<jsize>(elems.size()), str_cls, nullptr);
  for (jsize i = 0; i < static_cast<jsize>(elems.size()); ++i) {
    if (!call.IsStringValue(elems[static_cast<size_t>(i)])) {
      env->DeleteLocalRef(arr);
      if (cb_id > 0) NacreReleaseCallback(cb_id);
      call.ThrowTypeError("receiveContentMimeTypes: expected an array of strings");
      return;
    }
    std::u16string s;
    if (!call.AsUtf16Value(elems[static_cast<size_t>(i)], &s)) {
      env->DeleteLocalRef(arr);
      if (cb_id > 0) NacreReleaseCallback(cb_id);
      return;
    }
    jstring js = NacreToJString(env, s);
    env->SetObjectArrayElement(arr, i, js);
    env->DeleteLocalRef(js);
  }
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(
      cls, "viewSetReceiveContentMimeTypes", "(J[Ljava/lang/String;I)Ljava/lang/String;");
  auto warn = static_cast<jstring>(env->CallObjectMethod(
      NacreBridge(), mid, ObjId(call.SelfPtr()), arr, static_cast<jint>(cb_id)));
  env->DeleteLocalRef(arr);
  if (NacreCheckJavaException(env, call)) return;
  if (warn) {
    std::u16string w = NacreFromCharSequence(env, warn);
    if (!w.empty()) {
      call.Warn(std::string(w.begin(), w.end()));
    }
  }
}

void View_answerReceiveContentRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "_answerReceiveContent")) return;
  std::u16string kind;
  if (!call.AsUtf16(0, &kind)) return;
  JNIEnv* env = NacreCurrentEnv();
  jstring jclip = nullptr;
  if (call.ArgCount() >= 2 && !call.IsNullOrUndefined(1)) {
    std::u16string clip_json;
    if (!call.AsUtf16(1, &clip_json)) return;
    jclip = NacreToJString(env, clip_json);
  }
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(
      cls, "viewAnswerReceiveContent", "(JLjava/lang/String;Ljava/lang/String;)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), NacreToJString(env, kind), jclip);
  NacreCheckJavaException(env, call);
}

void View_performReceiveContentRaw(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "_performReceiveContentRaw");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass view_cls = NacreFindGlobalClass(env, "android/view/View");
  static jmethodID attached_mid = env->GetMethodID(view_cls, "isAttachedToWindow", "()Z");
  if (env->CallBooleanMethod(self, attached_mid) != JNI_TRUE) {
    call.ThrowError("InvalidStateError", "performReceiveContent: the view is not attached to a window");
    return;
  }
  std::u16string clip_json, source_name;
  bool plain = false;
  if (!call.AsUtf16(0, &clip_json) || !call.AsUtf16(1, &source_name) ||
      !call.AsBool(2, &plain)) return;
  jstring jlink = nullptr;
  if (call.ArgCount() >= 4 && !call.IsNullOrUndefined(3)) {
    std::u16string link_u16;
    if (!call.AsUtf16(3, &link_u16)) return;
    jlink = NacreToJString(env, link_u16);
  }
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(
      cls, "viewPerformReceiveContentJson",
      "(JLjava/lang/String;Ljava/lang/String;ZLjava/lang/String;)Ljava/lang/String;");
  auto res = static_cast<jstring>(env->CallObjectMethod(
      NacreBridge(), mid, ObjId(call.SelfPtr()), NacreToJString(env, clip_json),
      NacreToJString(env, source_name), plain ? JNI_TRUE : JNI_FALSE, jlink));
  if (NacreCheckJavaException(env, call)) return;
  std::u16string j16 = res ? NacreFromCharSequence(env, res) : u"null";
  call.ReturnJson(std::string(j16.begin(), j16.end()));
}

// ---- Activity Share ----

void Activity_canShareRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "_canShareRaw")) return;
  std::u16string json;
  if (!call.AsUtf16(0, &json)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "activityCanShare", "(JLjava/lang/String;)Z");
  jboolean res = env->CallBooleanMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), NacreToJString(env, json));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void Activity_sharePtr(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "_sharePtr")) return;
  call.ReturnNumber(static_cast<double>(ObjId(call.SelfPtr())));
}

void Activity_inspectShareRaw(nacre::NativeCall& call, void*) {
  std::u16string json;
  if (!call.AsUtf16(0, &json)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "activityInspectShareJson", "(Ljava/lang/String;)Ljava/lang/String;");
  auto res = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid, NacreToJString(env, json)));
  if (NacreCheckJavaException(env, call)) return;
  std::u16string j16 = res ? NacreFromCharSequence(env, res) : u"{}";
  call.ReturnJson(std::string(j16.begin(), j16.end()));
}

}  // namespace

void RegisterContentShareHelpers(nacre::Engine* engine, int sdk_int) {
  nacre::NativeClassDef cr;
  cr.name = "ContentResolver";
  cr.super_name = nullptr;
  cr.constructable = false;
  cr.unconstructable_hint = "ContentResolver cannot be constructed; use application.contentResolver";
  cr.methods = {
      {"getType", ContentResolver_getType, nullptr},
  };
  engine->RegisterClass(std::move(cr));

  if (sdk_int >= 31) {
    engine->ExtendClass("View", {
        {"_receiveContentMimeTypes", View_receiveContentMimeTypesJson, nullptr, nullptr},
    }, {
        {"_setReceiveContentMimeTypes", View_setReceiveContentMimeTypesRaw, nullptr},
        {"_answerReceiveContent", View_answerReceiveContentRaw, nullptr},
        {"_performReceiveContentRaw", View_performReceiveContentRaw, nullptr},
    });
  }

  engine->ExtendClass("Activity", {}, {
      {"_canShareRaw", Activity_canShareRaw, nullptr},
      {"_sharePtr", Activity_sharePtr, nullptr},
  }, {}, {
      {"_inspectShareRaw", Activity_inspectShareRaw, nullptr},
  });
}
