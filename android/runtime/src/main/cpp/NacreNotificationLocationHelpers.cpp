// Native C++ V8 bindings for NotificationManager and LocationManager.
#include "NacreNotificationLocationHelpers.h"

#include <cstdint>
#include <string>
#include <vector>

#include "NacreAndroidBinding.h"

namespace {

jlong ObjId(void* ptr) {
  return static_cast<jlong>(reinterpret_cast<intptr_t>(ptr));
}

// ---- NotificationManager ----

void NotificationManager_areNotificationsEnabled_Get(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "areNotificationsEnabled")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "notificationAreEnabled", "()Z");
  jboolean res = env->CallBooleanMethod(NacreBridge(), mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void NotificationManager_channelsJson_Get(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "notificationChannels")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "notificationChannelsJson", "()Ljava/lang/String;");
  auto res = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnUtf16(res ? NacreFromCharSequence(env, res) : u"[]");
}

void NotificationManager_activeNotificationsJson_Get(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "activeNotifications")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "notificationActiveNotificationsJson", "()Ljava/lang/String;");
  auto res = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnUtf16(res ? NacreFromCharSequence(env, res) : u"[]");
}

void NotificationManager_createChannelRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "createNotificationChannel")) return;
  std::u16string json;
  if (!call.AsUtf16(0, &json)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "notificationCreateChannel", "(Ljava/lang/String;)V");
  jstring jjson = NacreToJString(env, json);
  env->CallVoidMethod(NacreBridge(), mid, jjson);
  env->DeleteLocalRef(jjson);
  NacreCheckJavaException(env, call);
}

void NotificationManager_getChannelJsonRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "getNotificationChannel")) return;
  std::u16string id;
  if (!call.AsUtf16(0, &id)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "notificationGetChannelJson", "(Ljava/lang/String;)Ljava/lang/String;");
  jstring jid = NacreToJString(env, id);
  auto res = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid, jid));
  env->DeleteLocalRef(jid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnUtf16(res ? NacreFromCharSequence(env, res) : u"null");
}

void NotificationManager_deleteNotificationChannel(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "deleteNotificationChannel")) return;
  if (call.ArgCount() < 1) {
    call.ThrowTypeError("Failed to execute 'deleteNotificationChannel' on 'NotificationManager': 1 argument required, but only 0 present.");
    return;
  }
  std::u16string id;
  if (!call.AsUtf16(0, &id)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "notificationDeleteChannel", "(Ljava/lang/String;)V");
  jstring jid = NacreToJString(env, id);
  env->CallVoidMethod(NacreBridge(), mid, jid);
  env->DeleteLocalRef(jid);
  NacreCheckJavaException(env, call);
}

void NotificationManager_notifyRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "notify")) return;
  int64_t id = 0;
  if (!call.AsInt64(0, "id", &id)) return;
  jstring jtag = nullptr;
  JNIEnv* env = NacreCurrentEnv();
  if (!call.IsNullOrUndefined(1)) {
    std::u16string tag;
    if (!call.AsUtf16(1, &tag)) return;
    jtag = NacreToJString(env, tag);
  }
  std::u16string spec_json;
  if (!call.AsUtf16(2, &spec_json)) {
    if (jtag) env->DeleteLocalRef(jtag);
    return;
  }
  std::vector<nacre::JsValue> bmp_vals;
  bool bmp_null = false;
  if (!call.AsJsArray(3, "bitmaps", true, &bmp_null, &bmp_vals)) {
    if (jtag) env->DeleteLocalRef(jtag);
    return;
  }
  std::vector<jlong> bmp_ids;
  bmp_ids.reserve(bmp_vals.size());
  for (const auto& bv : bmp_vals) {
    void* ptr = nullptr;
    if (!call.AsNativeValue(bv, "Bitmap", false, "bitmap", &ptr)) {
      if (jtag) env->DeleteLocalRef(jtag);
      return;
    }
    bmp_ids.push_back(ObjId(ptr));
  }
  jlongArray jbmps = env->NewLongArray(static_cast<jsize>(bmp_ids.size()));
  if (!bmp_ids.empty()) {
    env->SetLongArrayRegion(jbmps, 0, static_cast<jsize>(bmp_ids.size()), bmp_ids.data());
  }
  jstring jspec = NacreToJString(env, spec_json);
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(
      cls, "notificationNotifyJson", "(ILjava/lang/String;Ljava/lang/String;[J)Ljava/lang/String;");
  auto res = static_cast<jstring>(env->CallObjectMethod(
      NacreBridge(), mid, static_cast<jint>(id), jtag, jspec, jbmps));
  if (jtag) env->DeleteLocalRef(jtag);
  env->DeleteLocalRef(jspec);
  env->DeleteLocalRef(jbmps);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnUtf16(res ? NacreFromCharSequence(env, res) : u"null");
}

void NotificationManager_cancelRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "cancel")) return;
  int64_t id = 0;
  if (!call.AsInt64(0, "id", &id)) return;
  JNIEnv* env = NacreCurrentEnv();
  jstring jtag = nullptr;
  if (call.ArgCount() >= 2 && !call.IsNullOrUndefined(1)) {
    std::u16string tag;
    if (!call.AsUtf16(1, &tag)) return;
    jtag = NacreToJString(env, tag);
  }
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "notificationCancel", "(ILjava/lang/String;)V");
  env->CallVoidMethod(NacreBridge(), mid, static_cast<jint>(id), jtag);
  if (jtag) env->DeleteLocalRef(jtag);
  NacreCheckJavaException(env, call);
}

void NotificationManager_cancelAll(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "cancelAll")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "notificationCancelAll", "()V");
  env->CallVoidMethod(NacreBridge(), mid);
  NacreCheckJavaException(env, call);
}

// ---- LocationManager ----

void LocationManager_ProviderConst_Get(nacre::NativeCall& call, void* data) {
  call.ReturnString(static_cast<const char*>(data));
}

void LocationManager_monotonicNowMs(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "locationMonotonicNowMs", "()D");
  jdouble res = env->CallDoubleMethod(NacreBridge(), mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnNumber(static_cast<double>(res));
}

void LocationManager_isLocationEnabled_Get(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "isLocationEnabled")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "locationIsEnabled", "()Z");
  jboolean res = env->CallBooleanMethod(NacreBridge(), mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void LocationManager_getProvidersJson(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "getProviders")) return;
  bool enabled_only = false;
  if (call.ArgCount() >= 1 && !call.IsNullOrUndefined(0)) {
    if (!call.AsBool(0, &enabled_only)) return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "locationProvidersJson", "(Z)Ljava/lang/String;");
  auto res = static_cast<jstring>(
      env->CallObjectMethod(NacreBridge(), mid, static_cast<jboolean>(enabled_only ? JNI_TRUE : JNI_FALSE)));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnUtf16(res ? NacreFromCharSequence(env, res) : u"[]");
}

void LocationManager_hasProvider(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "hasProvider")) return;
  if (call.ArgCount() < 1) {
    call.ThrowTypeError("Failed to execute 'hasProvider' on 'LocationManager': 1 argument required, but only 0 present.");
    return;
  }
  std::u16string provider;
  if (!call.AsUtf16(0, &provider)) return;
  if (provider.empty()) {
    call.ThrowTypeError("Failed to execute 'hasProvider' on 'LocationManager': the provider name is empty");
    return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "locationHasProvider", "(Ljava/lang/String;)Z");
  jstring jprov = NacreToJString(env, provider);
  jboolean res = env->CallBooleanMethod(NacreBridge(), mid, jprov);
  env->DeleteLocalRef(jprov);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void LocationManager_isProviderEnabled(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "isProviderEnabled")) return;
  if (call.ArgCount() < 1) {
    call.ThrowTypeError("Failed to execute 'isProviderEnabled' on 'LocationManager': 1 argument required, but only 0 present.");
    return;
  }
  std::u16string provider;
  if (!call.AsUtf16(0, &provider)) return;
  if (provider.empty()) {
    call.ThrowTypeError("Failed to execute 'isProviderEnabled' on 'LocationManager': the provider name is empty");
    return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "locationIsProviderEnabled", "(Ljava/lang/String;)Z");
  jstring jprov = NacreToJString(env, provider);
  jboolean res = env->CallBooleanMethod(NacreBridge(), mid, jprov);
  env->DeleteLocalRef(jprov);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void LocationManager_lastKnownJson(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "getLastKnownLocation")) return;
  std::u16string provider;
  if (!call.AsUtf16(0, &provider)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "locationLastKnownJson", "(Ljava/lang/String;)Ljava/lang/String;");
  jstring jprov = NacreToJString(env, provider);
  auto res = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid, jprov));
  env->DeleteLocalRef(jprov);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnUtf16(res ? NacreFromCharSequence(env, res) : u"null");
}

void LocationManager_requestUpdatesRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "requestLocationUpdates")) return;
  std::u16string provider;
  if (!call.AsUtf16(0, &provider)) return;
  std::u16string req_json;
  if (!call.AsUtf16(1, &req_json)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(
      cls, "locationRequestUpdatesJson", "(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;");
  jstring jprov = NacreToJString(env, provider);
  jstring jreq = NacreToJString(env, req_json);
  auto res = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid, jprov, jreq));
  env->DeleteLocalRef(jprov);
  env->DeleteLocalRef(jreq);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnUtf16(res ? NacreFromCharSequence(env, res) : u"null");
}

void LocationManager_removeUpdatesRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "removeUpdates")) return;
  std::u16string provider;
  if (!call.AsUtf16(0, &provider)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "locationRemoveUpdates", "(Ljava/lang/String;)V");
  jstring jprov = NacreToJString(env, provider);
  env->CallVoidMethod(NacreBridge(), mid, jprov);
  env->DeleteLocalRef(jprov);
  NacreCheckJavaException(env, call);
}

void LocationManager_cancelCurrentRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "cancelCurrentLocation")) return;
  int64_t token = 0;
  if (!call.AsInt64(0, "token", &token)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "locationCancelCurrent", "(I)V");
  env->CallVoidMethod(NacreBridge(), mid, static_cast<jint>(token));
  NacreCheckJavaException(env, call);
}

}  // namespace

void RegisterNotificationLocationHelpers(nacre::Engine* engine, int sdk_int) {
  nacre::NativeClassDef nm;
  nm.name = "NotificationManager";
  nm.super_name = "EventTarget";
  nm.constructable = false;
  nm.unconstructable_hint = "Illegal constructor: use application.notificationManager";
  nm.properties = {
      {"areNotificationsEnabled", NotificationManager_areNotificationsEnabled_Get, nullptr, nullptr},
      {"_notificationChannelsJson", NotificationManager_channelsJson_Get, nullptr, nullptr},
      {"_activeNotificationsJson", NotificationManager_activeNotificationsJson_Get, nullptr, nullptr},
  };
  nm.methods = {
      {"_createNotificationChannel", NotificationManager_createChannelRaw, nullptr},
      {"_getNotificationChannelJson", NotificationManager_getChannelJsonRaw, nullptr},
      {"deleteNotificationChannel", NotificationManager_deleteNotificationChannel, nullptr},
      {"_notifyRaw", NotificationManager_notifyRaw, nullptr},
      {"_cancelRaw", NotificationManager_cancelRaw, nullptr},
      {"cancelAll", NotificationManager_cancelAll, nullptr},
  };
  engine->RegisterClass(std::move(nm));

  nacre::NativeClassDef lm;
  lm.name = "LocationManager";
  lm.super_name = "EventTarget";
  lm.constructable = false;
  lm.unconstructable_hint = "Illegal constructor: use application.locationManager";
  lm.static_properties = {
      {"GPS_PROVIDER", LocationManager_ProviderConst_Get, nullptr, const_cast<char*>("gps")},
      {"NETWORK_PROVIDER", LocationManager_ProviderConst_Get, nullptr, const_cast<char*>("network")},
      {"PASSIVE_PROVIDER", LocationManager_ProviderConst_Get, nullptr, const_cast<char*>("passive")},
  };
  if (sdk_int >= 31) {
    lm.static_properties.push_back(
        {"FUSED_PROVIDER", LocationManager_ProviderConst_Get, nullptr, const_cast<char*>("fused")});
  }
  lm.static_methods = {
      {"_monotonicNowMs", LocationManager_monotonicNowMs, nullptr},
  };
  lm.properties = {
      {"isLocationEnabled", LocationManager_isLocationEnabled_Get, nullptr, nullptr},
  };
  lm.methods = {
      {"_getProvidersJson", LocationManager_getProvidersJson, nullptr},
      {"isProviderEnabled", LocationManager_isProviderEnabled, nullptr},
      {"_getLastKnownLocationJson", LocationManager_lastKnownJson, nullptr},
      {"_requestUpdatesRaw", LocationManager_requestUpdatesRaw, nullptr},
      {"_removeUpdates", LocationManager_removeUpdatesRaw, nullptr},
      {"_cancelCurrentLocation", LocationManager_cancelCurrentRaw, nullptr},
  };
  if (sdk_int >= 31) {
    lm.methods.push_back({"hasProvider", LocationManager_hasProvider, nullptr});
  }
  engine->RegisterClass(std::move(lm));
}
