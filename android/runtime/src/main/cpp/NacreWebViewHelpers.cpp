// Native C++ V8 bindings for pure-native android.webkit classes: WebView, WebSettings,
// CookieManager, WebStorage, WebBackForwardList, WebHistoryItem, and WebMessagePort.
#include "NacreWebViewHelpers.h"

#include <cmath>
#include <cstdint>
#include <limits>
#include <string>
#include <vector>

#include "NacreAndroidBinding.h"

namespace {

jlong ObjId(void* ptr) {
  return static_cast<jlong>(reinterpret_cast<intptr_t>(ptr));
}

jclass BridgeClass(JNIEnv* env) {
  return NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
}

bool CheckInt32(nacre::NativeCall& call, const char* what, int64_t value) {
  if (value < std::numeric_limits<int32_t>::min() || value > std::numeric_limits<int32_t>::max()) {
    call.ThrowError("RangeError", std::string(what) + ": integer out of 32-bit range");
    return false;
  }
  return true;
}

bool RequireArgCount(nacre::NativeCall& call, int needed, const char* method, const char* cls) {
  if (call.ArgCount() >= needed) return true;
  call.ThrowTypeError("Failed to execute '" + std::string(method) + "' on '" + std::string(cls) +
                      "': " + std::to_string(needed) + " argument" + (needed > 1 ? "s" : "") +
                      " required, but only " + std::to_string(call.ArgCount()) + " present.");
  return false;
}

jstring OptionalUtf16ToJString(JNIEnv* env, const nacre::NativeCall& call, int index, bool* ok) {
  bool is_null = false;
  std::u16string s;
  if (!call.AsUtf16OrNull(index, &is_null, &s)) {
    *ok = false;
    return nullptr;
  }
  *ok = true;
  return is_null ? nullptr : NacreToJString(env, s);
}

void ReturnNullableUtf16(JNIEnv* env, nacre::NativeCall& call, jstring res) {
  if (!res) {
    call.ReturnNull();
    return;
  }
  std::u16string u16 = NacreFromCharSequence(env, res);
  env->DeleteLocalRef(res);
  call.ReturnUtf16(u16);
}

void ReturnUtf16OrEmpty(JNIEnv* env, nacre::NativeCall& call, jstring res) {
  if (!res) {
    call.ReturnString("");
    return;
  }
  std::u16string u16 = NacreFromCharSequence(env, res);
  env->DeleteLocalRef(res);
  call.ReturnUtf16(u16);
}

void ReturnNullableBitmap(JNIEnv* env, nacre::NativeCall& call, jobject bmp) {
  if (!bmp) {
    call.ReturnNull();
    return;
  }
  call.ReturnNative({NacreIntern(env, bmp), "Bitmap"});
  env->DeleteLocalRef(bmp);
}

void VoidMethod(nacre::NativeCall& call, void* data) {
  const char* method = static_cast<const char*>(data);
  if (!NacreRequireSelf(call, method)) return;
  JNIEnv* env = NacreCurrentEnv();
  jmethodID mid = env->GetMethodID(BridgeClass(env), method, "(J)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()));
  NacreCheckJavaException(env, call);
}

void BoolMethod0(nacre::NativeCall& call, void* data) {
  const char* method = static_cast<const char*>(data);
  if (!NacreRequireSelf(call, method)) return;
  JNIEnv* env = NacreCurrentEnv();
  jmethodID mid = env->GetMethodID(BridgeClass(env), method, "(J)Z");
  jboolean res = env->CallBooleanMethod(NacreBridge(), mid, ObjId(call.SelfPtr()));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void IntPropGet(nacre::NativeCall& call, void* data) {
  const char* method = static_cast<const char*>(data);
  if (!NacreRequireSelf(call, method)) return;
  JNIEnv* env = NacreCurrentEnv();
  jmethodID mid = env->GetMethodID(BridgeClass(env), method, "(J)I");
  jint res = env->CallIntMethod(NacreBridge(), mid, ObjId(call.SelfPtr()));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnInt(static_cast<int64_t>(res));
}

void NullableTextPropGet(nacre::NativeCall& call, void* data) {
  const char* method = static_cast<const char*>(data);
  if (!NacreRequireSelf(call, method)) return;
  JNIEnv* env = NacreCurrentEnv();
  jmethodID mid = env->GetMethodID(BridgeClass(env), method, "(J)Ljava/lang/String;");
  auto res = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr())));
  if (NacreCheckJavaException(env, call)) return;
  ReturnNullableUtf16(env, call, res);
}

jlongArray PackPortIds(JNIEnv* env, nacre::NativeCall& call, int index, const char* what, bool* ok) {
  if (index >= call.ArgCount() || call.IsNullOrUndefined(index)) {
    *ok = true;
    return env->NewLongArray(0);
  }
  std::vector<void*> ptrs;
  if (!call.AsNativeArray(index, "WebMessagePort", what, &ptrs)) {
    *ok = false;
    return nullptr;
  }
  std::vector<jlong> ids(ptrs.size());
  for (size_t i = 0; i < ptrs.size(); ++i) ids[i] = ObjId(ptrs[i]);
  jlongArray arr = env->NewLongArray(static_cast<jsize>(ids.size()));
  if (!ids.empty()) {
    env->SetLongArrayRegion(arr, 0, static_cast<jsize>(ids.size()), ids.data());
  }
  *ok = true;
  return arr;
}

void ReturnPortArray(JNIEnv* env, nacre::NativeCall& call, jobjectArray arr) {
  if (!arr) {
    call.ReturnNativeArray({});
    return;
  }
  const jsize len = env->GetArrayLength(arr);
  std::vector<nacre::NativeObjectRef> refs;
  refs.reserve(static_cast<size_t>(len));
  for (jsize i = 0; i < len; ++i) {
    jobject elem = env->GetObjectArrayElement(arr, i);
    refs.push_back({NacreIntern(env, elem), "WebMessagePort"});
    env->DeleteLocalRef(elem);
  }
  env->DeleteLocalRef(arr);
  call.ReturnNativeArray(refs);
}

// ---- WebView ----

void WebView_Ctor(nacre::NativeCall& call, void*) {
  if (!RequireArgCount(call, 1, "constructor", "WebView")) return;
  void* act = nullptr;
  if (!call.AsNative(0, "Activity", false, "activity", &act)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "webViewCreate", "(J)Landroid/webkit/WebView;");
  jobject obj = env->CallObjectMethod(NacreBridge(), mid, ObjId(act));
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreInternOwned(env, obj, act), "WebView"});
  env->DeleteLocalRef(obj);
}

void WebView_settings_Get(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "settings")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "webViewSettings", "(J)Landroid/webkit/WebSettings;");
  jobject obj = env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr()));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnOwnedNative("settings", {NacreInternOwned(env, obj, call.SelfPtr()), "WebSettings"});
  env->DeleteLocalRef(obj);
}

void WebView_favicon_Get(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "favicon")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "webViewFavicon", "(J)Landroid/graphics/Bitmap;");
  jobject obj = env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr()));
  if (NacreCheckJavaException(env, call)) return;
  ReturnNullableBitmap(env, call, obj);
}

void WebView_canGoBackOrForward(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "canGoBackOrForward")) return;
  if (!RequireArgCount(call, 1, "canGoBackOrForward", "WebView")) return;
  int64_t steps = 0;
  if (!call.AsInt64(0, "steps", &steps) || !CheckInt32(call, "steps", steps)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(BridgeClass(env), "webViewCanGoBackOrForward", "(JI)Z");
  jboolean res = env->CallBooleanMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), static_cast<jint>(steps));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void WebView_goBackOrForward(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "goBackOrForward")) return;
  if (!RequireArgCount(call, 1, "goBackOrForward", "WebView")) return;
  int64_t steps = 0;
  if (!call.AsInt64(0, "steps", &steps) || !CheckInt32(call, "steps", steps)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(BridgeClass(env), "webViewGoBackOrForward", "(JI)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), static_cast<jint>(steps));
  NacreCheckJavaException(env, call);
}

void WebView_loadUrlRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "loadUrl")) return;
  std::u16string url;
  if (!call.AsUtf16(0, &url)) return;
  JNIEnv* env = NacreCurrentEnv();
  bool ok = false;
  jstring jheaders = OptionalUtf16ToJString(env, call, 1, &ok);
  if (!ok) return;
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "webViewLoadUrl", "(JLjava/lang/String;Ljava/lang/String;)V");
  jstring jurl = NacreToJString(env, url);
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), jurl, jheaders);
  env->DeleteLocalRef(jurl);
  if (jheaders) env->DeleteLocalRef(jheaders);
  NacreCheckJavaException(env, call);
}

void WebView_postUrlRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "postUrl")) return;
  std::u16string url;
  if (!call.AsUtf16(0, &url)) return;
  void* blob = nullptr;
  if (!call.AsNative(1, "Blob", false, "postData", &blob)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(BridgeClass(env), "webViewPostUrl", "(JLjava/lang/String;J)V");
  jstring jurl = NacreToJString(env, url);
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), jurl, ObjId(blob));
  env->DeleteLocalRef(jurl);
  NacreCheckJavaException(env, call);
}

void WebView_loadDataRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "loadData")) return;
  std::u16string data;
  if (!call.AsUtf16(0, &data)) return;
  JNIEnv* env = NacreCurrentEnv();
  bool ok1 = false;
  bool ok2 = false;
  jstring jmime = OptionalUtf16ToJString(env, call, 1, &ok1);
  if (!ok1) return;
  jstring jenc = OptionalUtf16ToJString(env, call, 2, &ok2);
  if (!ok2) {
    if (jmime) env->DeleteLocalRef(jmime);
    return;
  }
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "webViewLoadData",
      "(JLjava/lang/String;Ljava/lang/String;Ljava/lang/String;)V");
  jstring jdata = NacreToJString(env, data);
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), jdata, jmime, jenc);
  env->DeleteLocalRef(jdata);
  if (jmime) env->DeleteLocalRef(jmime);
  if (jenc) env->DeleteLocalRef(jenc);
  NacreCheckJavaException(env, call);
}

void WebView_loadDataWithBaseURLRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "loadDataWithBaseURL")) return;
  std::u16string data;
  if (!call.AsUtf16(1, &data)) return;
  JNIEnv* env = NacreCurrentEnv();
  bool ok0 = false, ok2 = false, ok3 = false, ok4 = false;
  jstring jbase = OptionalUtf16ToJString(env, call, 0, &ok0);
  if (!ok0) return;
  jstring jmime = OptionalUtf16ToJString(env, call, 2, &ok2);
  if (!ok2) {
    if (jbase) env->DeleteLocalRef(jbase);
    return;
  }
  jstring jenc = OptionalUtf16ToJString(env, call, 3, &ok3);
  if (!ok3) {
    if (jbase) env->DeleteLocalRef(jbase);
    if (jmime) env->DeleteLocalRef(jmime);
    return;
  }
  jstring jhist = OptionalUtf16ToJString(env, call, 4, &ok4);
  if (!ok4) {
    if (jbase) env->DeleteLocalRef(jbase);
    if (jmime) env->DeleteLocalRef(jmime);
    if (jenc) env->DeleteLocalRef(jenc);
    return;
  }
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "webViewLoadDataWithBaseURL",
      "(JLjava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V");
  jstring jdata = NacreToJString(env, data);
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), jbase, jdata, jmime, jenc, jhist);
  env->DeleteLocalRef(jdata);
  if (jbase) env->DeleteLocalRef(jbase);
  if (jmime) env->DeleteLocalRef(jmime);
  if (jenc) env->DeleteLocalRef(jenc);
  if (jhist) env->DeleteLocalRef(jhist);
  NacreCheckJavaException(env, call);
}

void WebView_boolArgMethod(nacre::NativeCall& call, void* data) {
  const char* method = static_cast<const char*>(data);
  if (!NacreRequireSelf(call, method)) return;
  if (!RequireArgCount(call, 1, method, "WebView")) return;
  bool flag = false;
  if (!call.AsBool(0, &flag)) return;
  JNIEnv* env = NacreCurrentEnv();
  jmethodID mid = env->GetMethodID(BridgeClass(env), method, "(JZ)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), flag ? JNI_TRUE : JNI_FALSE);
  NacreCheckJavaException(env, call);
}

void WebView_boolArgBoolReturnMethod(nacre::NativeCall& call, void* data) {
  const char* method = static_cast<const char*>(data);
  if (!NacreRequireSelf(call, method)) return;
  if (!RequireArgCount(call, 1, method, "WebView")) return;
  bool flag = false;
  if (!call.AsBool(0, &flag)) return;
  JNIEnv* env = NacreCurrentEnv();
  jmethodID mid = env->GetMethodID(BridgeClass(env), method, "(JZ)Z");
  jboolean res = env->CallBooleanMethod(
      NacreBridge(), mid, ObjId(call.SelfPtr()), flag ? JNI_TRUE : JNI_FALSE);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void WebView_flingScroll(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "flingScroll")) return;
  if (!RequireArgCount(call, 2, "flingScroll", "WebView")) return;
  int64_t vx = 0, vy = 0;
  if (!call.AsInt64(0, "vx", &vx) || !CheckInt32(call, "vx", vx)) return;
  if (!call.AsInt64(1, "vy", &vy) || !CheckInt32(call, "vy", vy)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(BridgeClass(env), "webViewFlingScroll", "(JII)V");
  env->CallVoidMethod(
      NacreBridge(), mid, ObjId(call.SelfPtr()), static_cast<jint>(vx), static_cast<jint>(vy));
  NacreCheckJavaException(env, call);
}

void WebView_zoomBy(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "zoomBy")) return;
  if (!RequireArgCount(call, 1, "zoomBy", "WebView")) return;
  double factor = 0.0;
  if (!call.AsDouble(0, "zoomFactor", &factor)) return;
  if (!std::isfinite(factor)) {
    call.ThrowTypeError("zoomBy: zoomFactor must be finite");
    return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(BridgeClass(env), "webViewZoomBy", "(JF)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), static_cast<jfloat>(factor));
  NacreCheckJavaException(env, call);
}

void WebView_findAllAsync(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "findAllAsync")) return;
  if (!RequireArgCount(call, 1, "findAllAsync", "WebView")) return;
  std::u16string find;
  if (!call.AsUtf16(0, &find)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "webViewFindAllAsync", "(JLjava/lang/String;)V");
  jstring jfind = NacreToJString(env, find);
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), jfind);
  env->DeleteLocalRef(jfind);
  NacreCheckJavaException(env, call);
}

void WebView_copyBackForwardList(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "copyBackForwardList")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "webViewCopyBackForwardList", "(J)Landroid/webkit/WebBackForwardList;");
  jobject obj = env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr()));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnNative({NacreIntern(env, obj), "WebBackForwardList"});
  env->DeleteLocalRef(obj);
}

void WebView_evaluateJavascriptRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "evaluateJavascript")) return;
  if (!RequireArgCount(call, 1, "evaluateJavascript", "WebView")) return;
  std::u16string script;
  if (!call.AsUtf16(0, &script)) return;
  int cb_id = 0;
  if (call.ArgCount() >= 2 && !call.IsNullOrUndefined(1)) {
    if (!call.AsCallback(1, true, &cb_id)) return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "webViewEvaluateJavascript", "(JLjava/lang/String;I)V");
  jstring jscript = NacreToJString(env, script);
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), jscript, static_cast<jint>(cb_id));
  env->DeleteLocalRef(jscript);
  if (NacreCheckJavaException(env, call)) {
    if (cb_id > 0) NacreReleaseCallback(cb_id);
  }
}

void WebView_createWebMessageChannel(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "createWebMessageChannel")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "webViewCreateWebMessageChannel", "(J)[Landroid/webkit/WebMessagePort;");
  auto arr = static_cast<jobjectArray>(env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr())));
  if (NacreCheckJavaException(env, call)) return;
  ReturnPortArray(env, call, arr);
}

void WebView_postWebMessageRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "postWebMessage")) return;
  JNIEnv* env = NacreCurrentEnv();
  bool ok_data = false;
  jstring jdata = OptionalUtf16ToJString(env, call, 0, &ok_data);
  if (!ok_data) return;
  bool ok_ports = false;
  jlongArray jports = PackPortIds(env, call, 1, "ports", &ok_ports);
  if (!ok_ports) {
    if (jdata) env->DeleteLocalRef(jdata);
    return;
  }
  std::u16string origin;
  if (!call.AsUtf16(2, &origin)) {
    if (jdata) env->DeleteLocalRef(jdata);
    env->DeleteLocalRef(jports);
    return;
  }
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "webViewPostWebMessage", "(JLjava/lang/String;[JLjava/lang/String;)V");
  jstring jorigin = NacreToJString(env, origin);
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), jdata, jports, jorigin);
  if (jdata) env->DeleteLocalRef(jdata);
  env->DeleteLocalRef(jports);
  env->DeleteLocalRef(jorigin);
  NacreCheckJavaException(env, call);
}

void WebView_currentPackageJson(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "webViewCurrentPackageJson", "()Ljava/lang/String;");
  auto res = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid));
  if (NacreCheckJavaException(env, call)) return;
  ReturnUtf16OrEmpty(env, call, res);
}

void WebView_setDebuggingEnabled(nacre::NativeCall& call, void*) {
  if (!RequireArgCount(call, 1, "setWebContentsDebuggingEnabled", "WebView")) return;
  bool enabled = false;
  if (!call.AsBool(0, &enabled)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(BridgeClass(env), "webViewSetDebuggingEnabled", "(Z)V");
  env->CallVoidMethod(NacreBridge(), mid, enabled ? JNI_TRUE : JNI_FALSE);
  NacreCheckJavaException(env, call);
}

void WebView_clearClientCertPreferencesRaw(nacre::NativeCall& call, void*) {
  int cb_id = 0;
  if (call.ArgCount() >= 1 && !call.IsNullOrUndefined(0)) {
    if (!call.AsCallback(0, true, &cb_id)) return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(BridgeClass(env), "webViewClearClientCertPreferences", "(I)V");
  env->CallVoidMethod(NacreBridge(), mid, static_cast<jint>(cb_id));
  if (NacreCheckJavaException(env, call)) {
    if (cb_id > 0) NacreReleaseCallback(cb_id);
  }
}

// ---- WebSettings ----

void WebSettings_boolGet(nacre::NativeCall& call, void* data) {
  const char* prop = static_cast<const char*>(data);
  if (!NacreRequireSelf(call, prop)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "webSettingsBoolGet", "(JLjava/lang/String;)Z");
  jstring jprop = env->NewStringUTF(prop);
  jboolean res = env->CallBooleanMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), jprop);
  env->DeleteLocalRef(jprop);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void WebSettings_boolSet(nacre::NativeCall& call, void* data) {
  const char* prop = static_cast<const char*>(data);
  if (!NacreRequireSelf(call, prop)) return;
  bool val = false;
  if (!call.AsBool(0, &val)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "webSettingsBoolSet", "(JLjava/lang/String;Z)V");
  jstring jprop = env->NewStringUTF(prop);
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), jprop, val ? JNI_TRUE : JNI_FALSE);
  env->DeleteLocalRef(jprop);
  NacreCheckJavaException(env, call);
}

void WebSettings_intGet(nacre::NativeCall& call, void* data) {
  const char* prop = static_cast<const char*>(data);
  if (!NacreRequireSelf(call, prop)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "webSettingsIntGet", "(JLjava/lang/String;)I");
  jstring jprop = env->NewStringUTF(prop);
  jint res = env->CallIntMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), jprop);
  env->DeleteLocalRef(jprop);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnInt(static_cast<int64_t>(res));
}

void WebSettings_intSet(nacre::NativeCall& call, void* data) {
  const char* prop = static_cast<const char*>(data);
  if (!NacreRequireSelf(call, prop)) return;
  int64_t val = 0;
  if (!call.AsInt64(0, prop, &val) || !CheckInt32(call, prop, val)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "webSettingsIntSet", "(JLjava/lang/String;I)V");
  jstring jprop = env->NewStringUTF(prop);
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), jprop, static_cast<jint>(val));
  env->DeleteLocalRef(jprop);
  NacreCheckJavaException(env, call);
}

void WebSettings_stringGet(nacre::NativeCall& call, void* data) {
  const char* prop = static_cast<const char*>(data);
  if (!NacreRequireSelf(call, prop)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "webSettingsStringGet", "(JLjava/lang/String;)Ljava/lang/String;");
  jstring jprop = env->NewStringUTF(prop);
  auto res = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), jprop));
  env->DeleteLocalRef(jprop);
  if (NacreCheckJavaException(env, call)) return;
  ReturnUtf16OrEmpty(env, call, res);
}

void WebSettings_stringSet(nacre::NativeCall& call, void* data) {
  const char* prop = static_cast<const char*>(data);
  if (!NacreRequireSelf(call, prop)) return;
  std::u16string val;
  if (!call.AsUtf16(0, &val)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "webSettingsStringSet", "(JLjava/lang/String;Ljava/lang/String;)V");
  jstring jprop = env->NewStringUTF(prop);
  jstring jval = NacreToJString(env, val);
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), jprop, jval);
  env->DeleteLocalRef(jprop);
  env->DeleteLocalRef(jval);
  NacreCheckJavaException(env, call);
}

struct EnumPair {
  const char* getter;
  const char* setter;
};

void WebSettings_enumGet(nacre::NativeCall& call, void* data) {
  auto* p = static_cast<EnumPair*>(data);
  if (!NacreRequireSelf(call, p->getter)) return;
  JNIEnv* env = NacreCurrentEnv();
  jmethodID mid = env->GetMethodID(BridgeClass(env), p->getter, "(J)Ljava/lang/String;");
  auto res = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr())));
  if (NacreCheckJavaException(env, call)) return;
  ReturnUtf16OrEmpty(env, call, res);
}

void WebSettings_enumSet(nacre::NativeCall& call, void* data) {
  auto* p = static_cast<EnumPair*>(data);
  if (!NacreRequireSelf(call, p->setter)) return;
  std::u16string name;
  if (!call.AsUtf16(0, &name)) return;
  JNIEnv* env = NacreCurrentEnv();
  jmethodID mid = env->GetMethodID(BridgeClass(env), p->setter, "(JLjava/lang/String;)Ljava/lang/String;");
  jstring jname = NacreToJString(env, name);
  auto warn = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), jname));
  env->DeleteLocalRef(jname);
  if (NacreCheckJavaException(env, call)) return;
  if (warn) {
    std::u16string u16 = NacreFromCharSequence(env, warn);
    env->DeleteLocalRef(warn);
    if (!u16.empty()) {
      std::string msg;
      msg.reserve(u16.size());
      for (char16_t ch : u16) msg.push_back(static_cast<char>(ch < 128 ? ch : '?'));
      call.Warn("[Nacre] " + msg + ", ignored");
    }
  }
}

void WebSettings_getDefaultUserAgent(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "webSettingsDefaultUserAgent", "()Ljava/lang/String;");
  auto res = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid));
  if (NacreCheckJavaException(env, call)) return;
  ReturnUtf16OrEmpty(env, call, res);
}

EnumPair kCacheMode{"webSettingsCacheModeGet", "webSettingsCacheModeSet"};
EnumPair kMixedContent{"webSettingsMixedContentGet", "webSettingsMixedContentSet"};

// ---- CookieManager ----

void CookieManager_getInstance(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "cookieManagerGetInstance", "()Landroid/webkit/CookieManager;");
  jobject obj = env->CallObjectMethod(NacreBridge(), mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnNative({NacreIntern(env, obj), "CookieManager"});
  env->DeleteLocalRef(obj);
}

void CookieManager_setAcceptCookie(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "setAcceptCookie")) return;
  if (!RequireArgCount(call, 1, "setAcceptCookie", "CookieManager")) return;
  bool accept = false;
  if (!call.AsBool(0, &accept)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(BridgeClass(env), "cookieManagerSetAcceptCookie", "(JZ)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), accept ? JNI_TRUE : JNI_FALSE);
  NacreCheckJavaException(env, call);
}

void CookieManager_acceptThirdPartyCookies(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "acceptThirdPartyCookies")) return;
  if (!RequireArgCount(call, 1, "acceptThirdPartyCookies", "CookieManager")) return;
  void* wv = nullptr;
  if (!call.AsNative(0, "WebView", false, "webview", &wv)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(BridgeClass(env), "cookieManagerAcceptThirdParty", "(JJ)Z");
  jboolean res = env->CallBooleanMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), ObjId(wv));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void CookieManager_setAcceptThirdPartyCookies(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "setAcceptThirdPartyCookies")) return;
  if (!RequireArgCount(call, 2, "setAcceptThirdPartyCookies", "CookieManager")) return;
  void* wv = nullptr;
  if (!call.AsNative(0, "WebView", false, "webview", &wv)) return;
  bool accept = false;
  if (!call.AsBool(1, &accept)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(BridgeClass(env), "cookieManagerSetAcceptThirdParty", "(JJZ)V");
  env->CallVoidMethod(
      NacreBridge(), mid, ObjId(call.SelfPtr()), ObjId(wv), accept ? JNI_TRUE : JNI_FALSE);
  NacreCheckJavaException(env, call);
}

void CookieManager_setCookieRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "setCookie")) return;
  if (!RequireArgCount(call, 2, "setCookie", "CookieManager")) return;
  std::u16string url, value;
  if (!call.AsUtf16(0, &url) || !call.AsUtf16(1, &value)) return;
  int cb_id = 0;
  if (call.ArgCount() >= 3 && !call.IsNullOrUndefined(2)) {
    if (!call.AsCallback(2, true, &cb_id)) return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "cookieManagerSetCookie", "(JLjava/lang/String;Ljava/lang/String;I)V");
  jstring jurl = NacreToJString(env, url);
  jstring jval = NacreToJString(env, value);
  env->CallVoidMethod(
      NacreBridge(), mid, ObjId(call.SelfPtr()), jurl, jval, static_cast<jint>(cb_id));
  env->DeleteLocalRef(jurl);
  env->DeleteLocalRef(jval);
  if (NacreCheckJavaException(env, call)) {
    if (cb_id > 0) NacreReleaseCallback(cb_id);
  }
}

void CookieManager_getCookie(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "getCookie")) return;
  if (!RequireArgCount(call, 1, "getCookie", "CookieManager")) return;
  std::u16string url;
  if (!call.AsUtf16(0, &url)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "cookieManagerGetCookie", "(JLjava/lang/String;)Ljava/lang/String;");
  jstring jurl = NacreToJString(env, url);
  auto res = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), jurl));
  env->DeleteLocalRef(jurl);
  if (NacreCheckJavaException(env, call)) return;
  ReturnNullableUtf16(env, call, res);
}

void CookieManager_optionalCbMethod(nacre::NativeCall& call, void* data) {
  const char* method = static_cast<const char*>(data);
  if (!NacreRequireSelf(call, method)) return;
  int cb_id = 0;
  if (call.ArgCount() >= 1 && !call.IsNullOrUndefined(0)) {
    if (!call.AsCallback(0, true, &cb_id)) return;
  }
  JNIEnv* env = NacreCurrentEnv();
  jmethodID mid = env->GetMethodID(BridgeClass(env), method, "(JI)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), static_cast<jint>(cb_id));
  if (NacreCheckJavaException(env, call)) {
    if (cb_id > 0) NacreReleaseCallback(cb_id);
  }
}

// ---- WebStorage ----

void WebStorage_getInstance(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "webStorageGetInstance", "()Landroid/webkit/WebStorage;");
  jobject obj = env->CallObjectMethod(NacreBridge(), mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnNative({NacreIntern(env, obj), "WebStorage"});
  env->DeleteLocalRef(obj);
}

void WebStorage_deleteOrigin(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "deleteOrigin")) return;
  if (!RequireArgCount(call, 1, "deleteOrigin", "WebStorage")) return;
  std::u16string origin;
  if (!call.AsUtf16(0, &origin)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "webStorageDeleteOrigin", "(JLjava/lang/String;)V");
  jstring jorig = NacreToJString(env, origin);
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), jorig);
  env->DeleteLocalRef(jorig);
  NacreCheckJavaException(env, call);
}

void WebStorage_getOriginsRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "getOrigins")) return;
  int cb_id = 0;
  if (!call.AsCallback(0, true, &cb_id)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(BridgeClass(env), "webStorageGetOrigins", "(JI)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), static_cast<jint>(cb_id));
  if (NacreCheckJavaException(env, call)) {
    NacreReleaseCallback(cb_id);
  }
}

void WebStorage_originCbMethod(nacre::NativeCall& call, void* data) {
  const char* method = static_cast<const char*>(data);
  if (!NacreRequireSelf(call, method)) return;
  std::u16string origin;
  if (!call.AsUtf16(0, &origin)) return;
  int cb_id = 0;
  if (!call.AsCallback(1, true, &cb_id)) return;
  JNIEnv* env = NacreCurrentEnv();
  jmethodID mid = env->GetMethodID(BridgeClass(env), method, "(JLjava/lang/String;I)V");
  jstring jorig = NacreToJString(env, origin);
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), jorig, static_cast<jint>(cb_id));
  env->DeleteLocalRef(jorig);
  if (NacreCheckJavaException(env, call)) {
    NacreReleaseCallback(cb_id);
  }
}

// ---- WebBackForwardList & WebHistoryItem ----

void WebBackForwardList_currentItem_Get(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "currentItem")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "bfListCurrentItem", "(J)Landroid/webkit/WebHistoryItem;");
  jobject obj = env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr()));
  if (NacreCheckJavaException(env, call)) return;
  if (!obj) {
    call.ReturnNull();
    return;
  }
  call.ReturnNative({NacreIntern(env, obj), "WebHistoryItem"});
  env->DeleteLocalRef(obj);
}

void WebBackForwardList_getItemAtIndex(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "getItemAtIndex")) return;
  if (!RequireArgCount(call, 1, "getItemAtIndex", "WebBackForwardList")) return;
  int64_t idx = 0;
  if (!call.AsInt64(0, "index", &idx) || !CheckInt32(call, "index", idx)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "bfListGetItemAtIndex", "(JI)Landroid/webkit/WebHistoryItem;");
  jobject obj = env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), static_cast<jint>(idx));
  if (NacreCheckJavaException(env, call)) return;
  if (!obj) {
    call.ReturnNull();
    return;
  }
  call.ReturnNative({NacreIntern(env, obj), "WebHistoryItem"});
  env->DeleteLocalRef(obj);
}

void WebHistoryItem_stringGet(nacre::NativeCall& call, void* data) {
  const char* method = static_cast<const char*>(data);
  if (!NacreRequireSelf(call, method)) return;
  JNIEnv* env = NacreCurrentEnv();
  jmethodID mid = env->GetMethodID(BridgeClass(env), method, "(J)Ljava/lang/String;");
  auto res = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr())));
  if (NacreCheckJavaException(env, call)) return;
  ReturnUtf16OrEmpty(env, call, res);
}

void WebHistoryItem_favicon_Get(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "favicon")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "historyItemFavicon", "(J)Landroid/graphics/Bitmap;");
  jobject obj = env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr()));
  if (NacreCheckJavaException(env, call)) return;
  ReturnNullableBitmap(env, call, obj);
}

// ---- WebMessagePort ----

void WebMessagePort_postMessageRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "postMessage")) return;
  JNIEnv* env = NacreCurrentEnv();
  bool ok_data = false;
  jstring jdata = OptionalUtf16ToJString(env, call, 0, &ok_data);
  if (!ok_data) return;
  bool ok_ports = false;
  jlongArray jports = PackPortIds(env, call, 1, "ports", &ok_ports);
  if (!ok_ports) {
    if (jdata) env->DeleteLocalRef(jdata);
    return;
  }
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "webMessagePortPostMessage", "(JLjava/lang/String;[J)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), jdata, jports);
  if (jdata) env->DeleteLocalRef(jdata);
  env->DeleteLocalRef(jports);
  NacreCheckJavaException(env, call);
}

void WebMessagePort_takePortsRaw(nacre::NativeCall& call, void*) {
  int64_t token = 0;
  if (!call.AsInt64(0, "token", &token) || !CheckInt32(call, "token", token)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "webMessagePortTakePorts", "(I)[Landroid/webkit/WebMessagePort;");
  auto arr = static_cast<jobjectArray>(
      env->CallObjectMethod(NacreBridge(), mid, static_cast<jint>(token)));
  if (NacreCheckJavaException(env, call)) return;
  ReturnPortArray(env, call, arr);
}

void WebViewFeature_isFeatureSupported(nacre::NativeCall& call, void*) {
  if (!RequireArgCount(call, 1, "isFeatureSupported", "WebViewFeature")) return;
  std::u16string feat;
  if (!call.AsUtf16(0, &feat)) return;
  JNIEnv* env = NacreCurrentEnv();
  jstring jfeat = NacreToJString(env, feat);
  jmethodID mid = env->GetMethodID(BridgeClass(env), "webViewFeatureIsSupported", "(Ljava/lang/String;)Z");
  jboolean ok = env->CallBooleanMethod(NacreBridge(), mid, jfeat);
  env->DeleteLocalRef(jfeat);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(ok == JNI_TRUE);
}

void WebViewCompat_addDocumentStartJavaScriptRaw(nacre::NativeCall& call, void*) {
  if (!RequireArgCount(call, 3, "addDocumentStartJavaScript", "WebViewCompat")) return;
  void* wv = nullptr;
  std::u16string script;
  std::u16string rules;
  if (!call.AsNative(0, "WebView", false, "webView", &wv)) return;
  if (!call.AsUtf16(1, &script) || !call.AsUtf16(2, &rules)) return;
  JNIEnv* env = NacreCurrentEnv();
  jstring jscript = NacreToJString(env, script);
  jstring jrules = NacreToJString(env, rules);
  jmethodID mid = env->GetMethodID(
      BridgeClass(env),
      "webViewCompatAddDocumentStartJavaScript",
      "(JLjava/lang/String;Ljava/lang/String;)Landroidx/webkit/ScriptHandler;");
  jobject res = env->CallObjectMethod(NacreBridge(), mid, ObjId(wv), jscript, jrules);
  env->DeleteLocalRef(jscript);
  env->DeleteLocalRef(jrules);
  if (NacreCheckJavaException(env, call)) return;
  if (!res) {
    call.ReturnNull();
    return;
  }
  call.ReturnNative({NacreIntern(env, res), "ScriptHandler"});
  env->DeleteLocalRef(res);
}

}  // namespace

void RegisterWebViewHelpers(nacre::Engine* engine, int sdk_int) {
  nacre::NativeClassDef wv;
  wv.name = "WebView";
  wv.super_name = "ViewGroup";
  wv.constructable = true;
  wv.ctor = WebView_Ctor;
  wv.static_methods = {
      {"_currentPackageJson", WebView_currentPackageJson, nullptr},
      {"setWebContentsDebuggingEnabled", WebView_setDebuggingEnabled, nullptr},
      {"_clearClientCertPreferences", WebView_clearClientCertPreferencesRaw, nullptr},
  };
  wv.properties = {
      {"settings", WebView_settings_Get, nullptr, nullptr},
      {"url", NullableTextPropGet, nullptr, const_cast<char*>("webViewUrl")},
      {"originalUrl", NullableTextPropGet, nullptr, const_cast<char*>("webViewOriginalUrl")},
      {"title", NullableTextPropGet, nullptr, const_cast<char*>("webViewTitle")},
      {"progress", IntPropGet, nullptr, const_cast<char*>("webViewProgress")},
      {"contentHeight", IntPropGet, nullptr, const_cast<char*>("webViewContentHeight")},
      {"favicon", WebView_favicon_Get, nullptr, nullptr},
  };
  wv.methods = {
      {"destroy", VoidMethod, const_cast<char*>("webViewDestroy")},
      {"_loadUrl", WebView_loadUrlRaw, nullptr},
      {"_postUrl", WebView_postUrlRaw, nullptr},
      {"_loadData", WebView_loadDataRaw, nullptr},
      {"_loadDataWithBaseURL", WebView_loadDataWithBaseURLRaw, nullptr},
      {"reload", VoidMethod, const_cast<char*>("webViewReload")},
      {"stopLoading", VoidMethod, const_cast<char*>("webViewStopLoading")},
      {"canGoBack", BoolMethod0, const_cast<char*>("webViewCanGoBack")},
      {"canGoForward", BoolMethod0, const_cast<char*>("webViewCanGoForward")},
      {"canGoBackOrForward", WebView_canGoBackOrForward, nullptr},
      {"goBack", VoidMethod, const_cast<char*>("webViewGoBack")},
      {"goForward", VoidMethod, const_cast<char*>("webViewGoForward")},
      {"goBackOrForward", WebView_goBackOrForward, nullptr},
      {"clearCache", WebView_boolArgMethod, const_cast<char*>("webViewClearCache")},
      {"clearFormData", VoidMethod, const_cast<char*>("webViewClearFormData")},
      {"clearHistory", VoidMethod, const_cast<char*>("webViewClearHistory")},
      {"clearMatches", VoidMethod, const_cast<char*>("webViewClearMatches")},
      {"clearSslPreferences", VoidMethod, const_cast<char*>("webViewClearSslPreferences")},
      {"copyBackForwardList", WebView_copyBackForwardList, nullptr},
      {"onPause", VoidMethod, const_cast<char*>("webViewOnPause")},
      {"onResume", VoidMethod, const_cast<char*>("webViewOnResume")},
      {"pauseTimers", VoidMethod, const_cast<char*>("webViewPauseTimers")},
      {"resumeTimers", VoidMethod, const_cast<char*>("webViewResumeTimers")},
      {"pageUp", WebView_boolArgBoolReturnMethod, const_cast<char*>("webViewPageUp")},
      {"pageDown", WebView_boolArgBoolReturnMethod, const_cast<char*>("webViewPageDown")},
      {"flingScroll", WebView_flingScroll, nullptr},
      {"zoomIn", BoolMethod0, const_cast<char*>("webViewZoomIn")},
      {"zoomOut", BoolMethod0, const_cast<char*>("webViewZoomOut")},
      {"zoomBy", WebView_zoomBy, nullptr},
      {"findAllAsync", WebView_findAllAsync, nullptr},
      {"findNext", WebView_boolArgMethod, const_cast<char*>("webViewFindNext")},
      {"_evaluateJavascript", WebView_evaluateJavascriptRaw, nullptr},
      {"createWebMessageChannel", WebView_createWebMessageChannel, nullptr},
      {"_postWebMessage", WebView_postWebMessageRaw, nullptr},
  };
  engine->RegisterClass(std::move(wv));

  nacre::NativeClassDef ws;
  ws.name = "WebSettings";
  ws.constructable = false;
  ws.unconstructable_hint = "Illegal constructor: use webView.settings";
  ws.static_methods = {
      {"getDefaultUserAgent", WebSettings_getDefaultUserAgent, nullptr},
  };
  ws.properties = {
      {"javaScriptEnabled", WebSettings_boolGet, WebSettings_boolSet, const_cast<char*>("javaScriptEnabled")},
      {"domStorageEnabled", WebSettings_boolGet, WebSettings_boolSet, const_cast<char*>("domStorageEnabled")},
      {"databaseEnabled", WebSettings_boolGet, WebSettings_boolSet, const_cast<char*>("databaseEnabled")},
      {"allowFileAccess", WebSettings_boolGet, WebSettings_boolSet, const_cast<char*>("allowFileAccess")},
      {"allowContentAccess", WebSettings_boolGet, WebSettings_boolSet, const_cast<char*>("allowContentAccess")},
      {"allowFileAccessFromFileURLs", WebSettings_boolGet, WebSettings_boolSet, const_cast<char*>("allowFileAccessFromFileURLs")},
      {"allowUniversalAccessFromFileURLs", WebSettings_boolGet, WebSettings_boolSet, const_cast<char*>("allowUniversalAccessFromFileURLs")},
      {"javaScriptCanOpenWindowsAutomatically", WebSettings_boolGet, WebSettings_boolSet, const_cast<char*>("javaScriptCanOpenWindowsAutomatically")},
      {"supportMultipleWindows", WebSettings_boolGet, WebSettings_boolSet, const_cast<char*>("supportMultipleWindows")},
      {"supportZoom", WebSettings_boolGet, WebSettings_boolSet, const_cast<char*>("supportZoom")},
      {"loadsImagesAutomatically", WebSettings_boolGet, WebSettings_boolSet, const_cast<char*>("loadsImagesAutomatically")},
      {"blockNetworkImage", WebSettings_boolGet, WebSettings_boolSet, const_cast<char*>("blockNetworkImage")},
      {"blockNetworkLoads", WebSettings_boolGet, WebSettings_boolSet, const_cast<char*>("blockNetworkLoads")},
      {"mediaPlaybackRequiresUserGesture", WebSettings_boolGet, WebSettings_boolSet, const_cast<char*>("mediaPlaybackRequiresUserGesture")},
      {"useWideViewPort", WebSettings_boolGet, WebSettings_boolSet, const_cast<char*>("useWideViewPort")},
      {"loadWithOverviewMode", WebSettings_boolGet, WebSettings_boolSet, const_cast<char*>("loadWithOverviewMode")},
      {"builtInZoomControls", WebSettings_boolGet, WebSettings_boolSet, const_cast<char*>("builtInZoomControls")},
      {"displayZoomControls", WebSettings_boolGet, WebSettings_boolSet, const_cast<char*>("displayZoomControls")},
      {"safeBrowsingEnabled", WebSettings_boolGet, WebSettings_boolSet, const_cast<char*>("safeBrowsingEnabled")},
      {"offscreenPreRaster", WebSettings_boolGet, WebSettings_boolSet, const_cast<char*>("offscreenPreRaster")},
      {"defaultFontSize", WebSettings_intGet, WebSettings_intSet, const_cast<char*>("defaultFontSize")},
      {"defaultFixedFontSize", WebSettings_intGet, WebSettings_intSet, const_cast<char*>("defaultFixedFontSize")},
      {"minimumFontSize", WebSettings_intGet, WebSettings_intSet, const_cast<char*>("minimumFontSize")},
      {"minimumLogicalFontSize", WebSettings_intGet, WebSettings_intSet, const_cast<char*>("minimumLogicalFontSize")},
      {"textZoom", WebSettings_intGet, WebSettings_intSet, const_cast<char*>("textZoom")},
      {"userAgentString", WebSettings_stringGet, WebSettings_stringSet, const_cast<char*>("userAgentString")},
      {"defaultTextEncodingName", WebSettings_stringGet, WebSettings_stringSet, const_cast<char*>("defaultTextEncodingName")},
      {"cacheMode", WebSettings_enumGet, WebSettings_enumSet, &kCacheMode},
      {"mixedContentMode", WebSettings_enumGet, WebSettings_enumSet, &kMixedContent},
  };
  if (sdk_int >= 33) {
    ws.properties.push_back(
        {"algorithmicDarkeningAllowed", WebSettings_boolGet, WebSettings_boolSet,
         const_cast<char*>("algorithmicDarkeningAllowed")});
  }
  engine->RegisterClass(std::move(ws));

  nacre::NativeClassDef cm;
  cm.name = "CookieManager";
  cm.constructable = false;
  cm.unconstructable_hint = "Illegal constructor: use CookieManager.getInstance()";
  cm.static_methods = {
      {"getInstance", CookieManager_getInstance, nullptr},
  };
  cm.methods = {
      {"acceptCookie", BoolMethod0, const_cast<char*>("cookieManagerAcceptCookie")},
      {"setAcceptCookie", CookieManager_setAcceptCookie, nullptr},
      {"acceptThirdPartyCookies", CookieManager_acceptThirdPartyCookies, nullptr},
      {"setAcceptThirdPartyCookies", CookieManager_setAcceptThirdPartyCookies, nullptr},
      {"_setCookie", CookieManager_setCookieRaw, nullptr},
      {"getCookie", CookieManager_getCookie, nullptr},
      {"_removeSessionCookies", CookieManager_optionalCbMethod, const_cast<char*>("cookieManagerRemoveSessionCookies")},
      {"_removeAllCookies", CookieManager_optionalCbMethod, const_cast<char*>("cookieManagerRemoveAllCookies")},
      {"hasCookies", BoolMethod0, const_cast<char*>("cookieManagerHasCookies")},
      {"flush", VoidMethod, const_cast<char*>("cookieManagerFlush")},
  };
  engine->RegisterClass(std::move(cm));

  nacre::NativeClassDef st;
  st.name = "WebStorage";
  st.constructable = false;
  st.unconstructable_hint = "Illegal constructor: use WebStorage.getInstance()";
  st.static_methods = {
      {"getInstance", WebStorage_getInstance, nullptr},
  };
  st.methods = {
      {"deleteOrigin", WebStorage_deleteOrigin, nullptr},
      {"deleteAllData", VoidMethod, const_cast<char*>("webStorageDeleteAllData")},
      {"_getOrigins", WebStorage_getOriginsRaw, nullptr},
      {"_getQuotaForOrigin", WebStorage_originCbMethod, const_cast<char*>("webStorageGetQuota")},
      {"_getUsageForOrigin", WebStorage_originCbMethod, const_cast<char*>("webStorageGetUsage")},
  };
  engine->RegisterClass(std::move(st));

  nacre::NativeClassDef bf;
  bf.name = "WebBackForwardList";
  bf.constructable = false;
  bf.unconstructable_hint = "Illegal constructor: use webView.copyBackForwardList()";
  bf.properties = {
      {"currentIndex", IntPropGet, nullptr, const_cast<char*>("bfListCurrentIndex")},
      {"size", IntPropGet, nullptr, const_cast<char*>("bfListSize")},
      {"currentItem", WebBackForwardList_currentItem_Get, nullptr, nullptr},
  };
  bf.methods = {
      {"getItemAtIndex", WebBackForwardList_getItemAtIndex, nullptr},
  };
  engine->RegisterClass(std::move(bf));

  nacre::NativeClassDef hi;
  hi.name = "WebHistoryItem";
  hi.constructable = false;
  hi.unconstructable_hint = "Illegal constructor: obtained from WebBackForwardList";
  hi.properties = {
      {"url", WebHistoryItem_stringGet, nullptr, const_cast<char*>("historyItemUrl")},
      {"originalUrl", WebHistoryItem_stringGet, nullptr, const_cast<char*>("historyItemOriginalUrl")},
      {"title", WebHistoryItem_stringGet, nullptr, const_cast<char*>("historyItemTitle")},
      {"favicon", WebHistoryItem_favicon_Get, nullptr, nullptr},
  };
  engine->RegisterClass(std::move(hi));

  nacre::NativeClassDef mp;
  mp.name = "WebMessagePort";
  mp.super_name = "EventTarget";
  mp.constructable = false;
  mp.unconstructable_hint = "Illegal constructor: use webView.createWebMessageChannel()";
  mp.static_methods = {
      {"_takePorts", WebMessagePort_takePortsRaw, nullptr},
  };
  mp.methods = {
      {"_postMessage", WebMessagePort_postMessageRaw, nullptr},
      {"close", VoidMethod, const_cast<char*>("webMessagePortClose")},
  };
  engine->RegisterClass(std::move(mp));

  nacre::NativeClassDef sh;
  sh.name = "ScriptHandler";
  sh.constructable = false;
  sh.unconstructable_hint = "Illegal constructor: obtained from WebViewCompat.addDocumentStartJavaScript()";
  sh.methods = {
      {"remove", VoidMethod, const_cast<char*>("scriptHandlerRemove")},
  };
  engine->RegisterClass(std::move(sh));

  nacre::NativeClassDef wvf;
  wvf.name = "WebViewFeature";
  wvf.constructable = false;
  wvf.unconstructable_hint = "Illegal constructor: WebViewFeature has only static methods";
  wvf.static_methods = {
      {"isFeatureSupported", WebViewFeature_isFeatureSupported, nullptr},
  };
  engine->RegisterClass(std::move(wvf));

  nacre::NativeClassDef wvc;
  wvc.name = "WebViewCompat";
  wvc.constructable = false;
  wvc.unconstructable_hint = "Illegal constructor: WebViewCompat has only static methods";
  wvc.static_methods = {
      {"_addDocumentStartJavaScript", WebViewCompat_addDocumentStartJavaScriptRaw, nullptr},
  };
  engine->RegisterClass(std::move(wvc));
}
