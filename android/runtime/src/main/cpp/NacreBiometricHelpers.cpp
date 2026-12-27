// Native C++ V8 bindings for BiometricManager (BiometricCoordinator bridge).
#include "NacreAndroidBinding.h"

namespace {

std::string JsonQuote(const std::string& s) {
  std::string out = "\"";
  for (unsigned char c : s) {
    if (c == '"' || c == '\\') {
      out.push_back('\\');
      out.push_back(static_cast<char>(c));
    } else if (c < 0x20) {
      char buf[8];
      snprintf(buf, sizeof(buf), "\\u%04x", c);
      out += buf;
    } else {
      out.push_back(static_cast<char>(c));
    }
  }
  out.push_back('"');
  return out;
}

jbyteArray ToJByteArray(JNIEnv* env, const std::string& s) {
  jbyteArray arr = env->NewByteArray(static_cast<jsize>(s.size()));
  if (!arr || s.empty()) return arr;
  env->SetByteArrayRegion(arr, 0, static_cast<jsize>(s.size()),
                          reinterpret_cast<const jbyte*>(s.data()));
  return arr;
}

std::string FromJByteArray(JNIEnv* env, jbyteArray arr) {
  if (!arr) return {};
  jsize len = env->GetArrayLength(arr);
  std::string out(static_cast<size_t>(len), '\0');
  if (len > 0) env->GetByteArrayRegion(arr, 0, len, reinterpret_cast<jbyte*>(out.data()));
  return out;
}

bool CallBiometricJson(nacre::NativeCall& call, const char* method_name,
                       const std::string& args_json) {
  jobject self = NacreRequireSelf(call, method_name);
  jobject bridge = NacreBridge();
  if (!self || !bridge) return false;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "biometricCall", "(Ljava/lang/String;[B)[B");
  jstring jname = env->NewStringUTF(method_name);
  auto res = static_cast<jbyteArray>(
      env->CallObjectMethod(bridge, mid, jname, ToJByteArray(env, args_json)));
  if (NacreCheckJavaException(env, call)) return false;
  call.ReturnJson(FromJByteArray(env, res));
  return true;
}

std::string AuthenticatorsArgsJson(nacre::NativeCall& call, const char* method_name, bool* ok) {
  *ok = false;
  std::vector<std::string> auths;
  if (call.ArgCount() >= 1 && !call.IsNullOrUndefined(0)) {
    if (!call.AsStringArray(0, method_name, &auths)) return {};
  }
  std::string json = "[[";
  for (size_t i = 0; i < auths.size(); i++) {
    if (i > 0) json.push_back(',');
    json += JsonQuote(auths[i]);
  }
  json += "]]";
  *ok = true;
  return json;
}

void BiometricManager_canAuthenticate(nacre::NativeCall& call, void*) {
  bool ok = false;
  std::string args = AuthenticatorsArgsJson(call, "canAuthenticate", &ok);
  if (ok) CallBiometricJson(call, "canAuthenticate", args);
}

void BiometricManager_getStrings(nacre::NativeCall& call, void*) {
  bool ok = false;
  std::string args = AuthenticatorsArgsJson(call, "getStrings", &ok);
  if (ok) CallBiometricJson(call, "getStrings", args);
}

void BiometricManager_getLastAuthenticationTime(nacre::NativeCall& call, void*) {
  bool ok = false;
  std::string args = AuthenticatorsArgsJson(call, "getLastAuthenticationTime", &ok);
  if (ok) CallBiometricJson(call, "getLastAuthenticationTime", args);
}

void BiometricManager_cancelAuthentication(nacre::NativeCall& call, void*) {
  int64_t token = 0;
  if (!call.AsInt64(0, "token", &token)) return;
  CallBiometricJson(call, "cancelAuthentication", "[" + std::to_string(token) + "]");
}

void BiometricManager_startAuthentication(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "authenticate");
  jobject bridge = NacreBridge();
  if (!self || !bridge) return;
  void* act_ptr = nullptr;
  if (!call.AsNative(0, "Activity", true, "activity", &act_ptr)) return;
  std::string options_json;
  if (!call.AsString(1, &options_json)) return;
  int callback_id = 0;
  if (!call.AsCallback(2, true, &callback_id)) return;

  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "biometricStart", "(J[BI)I");
  jlong act_id = act_ptr ? reinterpret_cast<jlong>(reinterpret_cast<intptr_t>(act_ptr)) : 0;
  jint token = env->CallIntMethod(bridge, mid, act_id, ToJByteArray(env, options_json),
                                  static_cast<jint>(callback_id));
  if (NacreCheckJavaException(env, call)) {
    NacreReleaseCallback(callback_id);
    return;
  }
  call.ReturnInt(static_cast<int64_t>(token));
}

}  // namespace

void RegisterBiometricHelpers(nacre::Engine* engine, int) {
  nacre::NativeClassDef d;
  d.name = "BiometricManager";
  d.super_name = "EventTarget";
  d.constructable = false;
  d.unconstructable_hint = "Illegal constructor: use application.biometricManager";
  d.methods = {
      {"canAuthenticate", BiometricManager_canAuthenticate, nullptr},
      {"getStrings", BiometricManager_getStrings, nullptr},
      {"getLastAuthenticationTime", BiometricManager_getLastAuthenticationTime, nullptr},
      {"cancelAuthentication", BiometricManager_cancelAuthentication, nullptr},
      {"_startAuthentication", BiometricManager_startAuthentication, nullptr},
  };
  engine->RegisterClass(std::move(d));
}
