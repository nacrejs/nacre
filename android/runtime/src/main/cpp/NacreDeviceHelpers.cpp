// Native C++ V8 bindings for Build, SharedPreferences, ClipboardManager, Toast, and Permissions.
#include "NacreDeviceHelpers.h"

#include <cmath>
#include <cstdint>
#include <string>
#include <vector>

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

std::string Utf16ToUtf8(const std::u16string& u16) {
  std::string out;
  out.reserve(u16.size());
  for (size_t i = 0; i < u16.size(); i++) {
    uint32_t cp = u16[i];
    if (cp >= 0xD800 && cp <= 0xDBFF && i + 1 < u16.size()) {
      uint32_t lo = u16[i + 1];
      if (lo >= 0xDC00 && lo <= 0xDFFF) {
        cp = 0x10000 + (((cp - 0xD800) << 10) | (lo - 0xDC00));
        i++;
      }
    }
    if (cp < 0x80) {
      out.push_back(static_cast<char>(cp));
    } else if (cp < 0x800) {
      out.push_back(static_cast<char>(0xC0 | (cp >> 6)));
      out.push_back(static_cast<char>(0x80 | (cp & 0x3F)));
    } else if (cp < 0x10000) {
      out.push_back(static_cast<char>(0xE0 | (cp >> 12)));
      out.push_back(static_cast<char>(0x80 | ((cp >> 6) & 0x3F)));
      out.push_back(static_cast<char>(0x80 | (cp & 0x3F)));
    } else {
      out.push_back(static_cast<char>(0xF0 | (cp >> 18)));
      out.push_back(static_cast<char>(0x80 | ((cp >> 12) & 0x3F)));
      out.push_back(static_cast<char>(0x80 | ((cp >> 6) & 0x3F)));
      out.push_back(static_cast<char>(0x80 | (cp & 0x3F)));
    }
  }
  return out;
}

std::string JStringToUtf8(JNIEnv* env, jstring s) {
  if (!s) return {};
  return Utf16ToUtf8(NacreFromCharSequence(env, s));
}

int g_device_sdk_int = 0;

int ReadSdkIntFull(JNIEnv* env, int sdk_int) {
  if (sdk_int < 36) return 0;
  static jclass ver_cls = NacreFindGlobalClass(env, "android/os/Build$VERSION");
  jfieldID fid = env->GetStaticFieldID(ver_cls, "SDK_INT_FULL", "I");
  if (env->ExceptionCheck()) {
    env->ExceptionClear();
    return 0;
  }
  return static_cast<int>(env->GetStaticIntField(ver_cls, fid));
}

void AppendStaticString(JNIEnv* env, jclass cls, const char* name, std::string* json, bool* first) {
  jfieldID fid = env->GetStaticFieldID(cls, name, "Ljava/lang/String;");
  auto val = static_cast<jstring>(env->GetStaticObjectField(cls, fid));
  if (!*first) json->push_back(',');
  *first = false;
  *json += JsonQuote(name);
  json->push_back(':');
  *json += val ? JsonQuote(JStringToUtf8(env, val)) : "null";
  if (val) env->DeleteLocalRef(val);
}

void AppendStaticStringArray(JNIEnv* env, jclass cls, const char* name, std::string* json,
                             bool* first) {
  jfieldID fid = env->GetStaticFieldID(cls, name, "[Ljava/lang/String;");
  auto arr = static_cast<jobjectArray>(env->GetStaticObjectField(cls, fid));
  if (!*first) json->push_back(',');
  *first = false;
  *json += JsonQuote(name);
  *json += ":[";
  if (arr) {
    jsize len = env->GetArrayLength(arr);
    for (jsize i = 0; i < len; i++) {
      if (i > 0) json->push_back(',');
      auto item = static_cast<jstring>(env->GetObjectArrayElement(arr, i));
      *json += item ? JsonQuote(JStringToUtf8(env, item)) : "null";
      if (item) env->DeleteLocalRef(item);
    }
    env->DeleteLocalRef(arr);
  }
  json->push_back(']');
}

void AppendStaticInt(JNIEnv* env, jclass cls, const char* name, std::string* json, bool* first) {
  jfieldID fid = env->GetStaticFieldID(cls, name, "I");
  jint val = env->GetStaticIntField(cls, fid);
  if (!*first) json->push_back(',');
  *first = false;
  *json += JsonQuote(name);
  json->push_back(':');
  *json += std::to_string(static_cast<int>(val));
}

void AppendStaticLong(JNIEnv* env, jclass cls, const char* name, std::string* json, bool* first) {
  jfieldID fid = env->GetStaticFieldID(cls, name, "J");
  jlong val = env->GetStaticLongField(cls, fid);
  if (!*first) json->push_back(',');
  *first = false;
  *json += JsonQuote(name);
  json->push_back(':');
  *json += std::to_string(static_cast<long long>(val));
}

// ---- Build ----

void Build_snapshot(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  jclass build_cls = NacreFindGlobalClass(env, "android/os/Build");
  jclass ver_cls = NacreFindGlobalClass(env, "android/os/Build$VERSION");
  jclass list_cls = NacreFindGlobalClass(env, "java/util/List");
  jclass part_cls = NacreFindGlobalClass(env, "android/os/Build$Partition");

  std::string out = "{\"build\":{";
  bool first = true;
  const char* str_fields[] = {"BOARD", "BOOTLOADER", "BRAND", "DEVICE", "DISPLAY", "FINGERPRINT",
                              "HARDWARE", "HOST", "ID", "MANUFACTURER", "MODEL", "PRODUCT",
                              "TAGS", "TYPE", "UNKNOWN", "USER"};
  for (const char* f : str_fields) AppendStaticString(env, build_cls, f, &out, &first);
  AppendStaticStringArray(env, build_cls, "SUPPORTED_32_BIT_ABIS", &out, &first);
  AppendStaticStringArray(env, build_cls, "SUPPORTED_64_BIT_ABIS", &out, &first);
  AppendStaticStringArray(env, build_cls, "SUPPORTED_ABIS", &out, &first);
  AppendStaticLong(env, build_cls, "TIME", &out, &first);
  if (g_device_sdk_int >= 31) {
    AppendStaticString(env, build_cls, "ODM_SKU", &out, &first);
    AppendStaticString(env, build_cls, "SKU", &out, &first);
    AppendStaticString(env, build_cls, "SOC_MANUFACTURER", &out, &first);
    AppendStaticString(env, build_cls, "SOC_MODEL", &out, &first);
  }
  if (g_device_sdk_int >= 37) {
    AppendStaticString(env, build_cls, "STRONGBOX_MANUFACTURER", &out, &first);
    AppendStaticString(env, build_cls, "STRONGBOX_MODEL", &out, &first);
  }

  out += "},\"version\":{";
  first = true;
  const char* ver_strs[] = {"BASE_OS", "CODENAME", "INCREMENTAL", "RELEASE",
                            "RELEASE_OR_CODENAME", "SECURITY_PATCH"};
  for (const char* f : ver_strs) AppendStaticString(env, ver_cls, f, &out, &first);
  AppendStaticInt(env, ver_cls, "PREVIEW_SDK_INT", &out, &first);
  AppendStaticInt(env, ver_cls, "SDK_INT", &out, &first);
  if (g_device_sdk_int >= 31) {
    AppendStaticInt(env, ver_cls, "MEDIA_PERFORMANCE_CLASS", &out, &first);
  }
  if (g_device_sdk_int >= 33) {
    AppendStaticString(env, ver_cls, "RELEASE_OR_PREVIEW_DISPLAY", &out, &first);
  }
  if (g_device_sdk_int >= 36) {
    AppendStaticInt(env, ver_cls, "SDK_INT_FULL", &out, &first);
  }

  out += "},\"fingerprintedPartitions\":[";
  jmethodID get_parts = env->GetStaticMethodID(build_cls, "getFingerprintedPartitions", "()Ljava/util/List;");
  jobject parts_list = env->CallStaticObjectMethod(build_cls, get_parts);
  if (parts_list) {
    jmethodID list_size = env->GetMethodID(list_cls, "size", "()I");
    jmethodID list_get = env->GetMethodID(list_cls, "get", "(I)Ljava/lang/Object;");
    jmethodID part_name = env->GetMethodID(part_cls, "getName", "()Ljava/lang/String;");
    jmethodID part_fp = env->GetMethodID(part_cls, "getFingerprint", "()Ljava/lang/String;");
    jmethodID part_time = env->GetMethodID(part_cls, "getBuildTimeMillis", "()J");
    jint n = env->CallIntMethod(parts_list, list_size);
    for (jint i = 0; i < n; i++) {
      if (i > 0) out.push_back(',');
      jobject p = env->CallObjectMethod(parts_list, list_get, i);
      auto jname = static_cast<jstring>(env->CallObjectMethod(p, part_name));
      auto jfp = static_cast<jstring>(env->CallObjectMethod(p, part_fp));
      jlong ts = env->CallLongMethod(p, part_time);
      out += "{\"name\":";
      out += JsonQuote(JStringToUtf8(env, jname));
      out += ",\"fingerprint\":";
      out += JsonQuote(JStringToUtf8(env, jfp));
      out += ",\"buildTimeMillis\":";
      out += std::to_string(static_cast<long long>(ts));
      out.push_back('}');
      if (jname) env->DeleteLocalRef(jname);
      if (jfp) env->DeleteLocalRef(jfp);
      env->DeleteLocalRef(p);
    }
    env->DeleteLocalRef(parts_list);
  }
  out += "]}";
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnJson(out);
}

void Build_radioVersion_Get(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass build_cls = NacreFindGlobalClass(env, "android/os/Build");
  static jmethodID mid = env->GetStaticMethodID(build_cls, "getRadioVersion", "()Ljava/lang/String;");
  auto s = static_cast<jstring>(env->CallStaticObjectMethod(build_cls, mid));
  if (NacreCheckJavaException(env, call)) return;
  if (!s) {
    call.ReturnNull();
    return;
  }
  std::u16string u16 = NacreFromCharSequence(env, s);
  if (u16.empty()) {
    call.ReturnNull();
  } else {
    call.ReturnUtf16(u16);
  }
}

void Build_getBackportedFixStatus(nacre::NativeCall& call, void*) {
  if (call.ArgCount() < 1) {
    call.ThrowTypeError("getBackportedFixStatus: 1 argument required, but only 0 present");
    return;
  }
  double val = 0;
  if (!call.AsDouble(0, "id", &val)) return;
  int64_t id = static_cast<int64_t>(std::trunc(val));
  JNIEnv* env = NacreCurrentEnv();
  static jclass build_cls = NacreFindGlobalClass(env, "android/os/Build");
  static jmethodID mid = env->GetStaticMethodID(build_cls, "getBackportedFixStatus", "(J)I");
  jint status = env->CallStaticIntMethod(build_cls, mid, static_cast<jlong>(id));
  if (NacreCheckJavaException(env, call)) return;
  switch (static_cast<int>(status)) {
    case 1: call.ReturnString("fixed"); break;
    case 2: call.ReturnString("notApplicable"); break;
    case 3: call.ReturnString("notFixed"); break;
    default: call.ReturnString("unknown"); break;
  }
}

// ---- SharedPreferences ----

void Storage_getRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "get")) return;
  std::u16string key;
  if (!call.AsUtf16(0, &key)) return;
  jobject bridge = NacreBridge();
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "storageGet", "(Ljava/lang/String;)Ljava/lang/String;");
  auto res = static_cast<jstring>(env->CallObjectMethod(bridge, mid, NacreToJString(env, key)));
  if (NacreCheckJavaException(env, call)) return;
  if (!res) {
    call.ReturnNull();
    return;
  }
  call.ReturnUtf16(NacreFromCharSequence(env, res));
}

void Storage_setRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "set")) return;
  std::u16string key, json;
  if (!call.AsUtf16(0, &key) || !call.AsUtf16(1, &json)) return;
  jobject bridge = NacreBridge();
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "storageSet", "(Ljava/lang/String;Ljava/lang/String;)V");
  env->CallVoidMethod(bridge, mid, NacreToJString(env, key), NacreToJString(env, json));
  NacreCheckJavaException(env, call);
}

void Storage_remove(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "remove")) return;
  if (call.ArgCount() < 1 || !call.IsStringValue(call.Arg(0))) {
    call.ThrowTypeError("remove: key must be a string");
    return;
  }
  std::u16string key;
  if (!call.AsUtf16(0, &key)) return;
  jobject bridge = NacreBridge();
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "storageRemove", "(Ljava/lang/String;)V");
  env->CallVoidMethod(bridge, mid, NacreToJString(env, key));
  NacreCheckJavaException(env, call);
}

void Storage_has(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "has")) return;
  if (call.ArgCount() < 1 || !call.IsStringValue(call.Arg(0))) {
    call.ThrowTypeError("has: key must be a string");
    return;
  }
  std::u16string key;
  if (!call.AsUtf16(0, &key)) return;
  jobject bridge = NacreBridge();
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "storageHas", "(Ljava/lang/String;)Z");
  jboolean res = env->CallBooleanMethod(bridge, mid, NacreToJString(env, key));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void Storage_keys(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "keys")) return;
  jobject bridge = NacreBridge();
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "storageKeysJson", "()Ljava/lang/String;");
  auto res = static_cast<jstring>(env->CallObjectMethod(bridge, mid));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnJson(res ? JStringToUtf8(env, res) : "[]");
}

void Storage_clear(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "clear")) return;
  jobject bridge = NacreBridge();
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "storageClear", "()V");
  env->CallVoidMethod(bridge, mid);
  NacreCheckJavaException(env, call);
}

// ---- ClipboardManager ----

void Clipboard_primaryClipJson(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "primaryClip")) return;
  jobject bridge = NacreBridge();
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "clipboardPrimaryClipJson", "()Ljava/lang/String;");
  auto res = static_cast<jstring>(env->CallObjectMethod(bridge, mid));
  if (NacreCheckJavaException(env, call)) return;
  if (!res) {
    call.ReturnNull();
    return;
  }
  call.ReturnJson(JStringToUtf8(env, res));
}

void Clipboard_primaryClipDescriptionJson(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "primaryClipDescription")) return;
  jobject bridge = NacreBridge();
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "clipboardPrimaryClipDescriptionJson", "()Ljava/lang/String;");
  auto res = static_cast<jstring>(env->CallObjectMethod(bridge, mid));
  if (NacreCheckJavaException(env, call)) return;
  if (!res) {
    call.ReturnNull();
    return;
  }
  call.ReturnJson(JStringToUtf8(env, res));
}

void Clipboard_setPrimaryClipJson(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "primaryClip")) return;
  bool is_null = false;
  std::u16string json;
  if (!call.AsUtf16OrNull(0, &is_null, &json)) return;
  jobject bridge = NacreBridge();
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "clipboardSetPrimaryClipJson", "(Ljava/lang/String;)V");
  env->CallVoidMethod(bridge, mid, is_null ? nullptr : NacreToJString(env, json));
  NacreCheckJavaException(env, call);
}

// ---- Toast ----

void Toast_Ctor(nacre::NativeCall& call, void*) {
  std::u16string text;
  std::u16string duration;
  if (!call.AsUtf16(0, &text) || !call.AsUtf16(1, &duration)) return;
  jobject bridge = NacreBridge();
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid =
      env->GetMethodID(cls, "createToast", "(Ljava/lang/String;Ljava/lang/String;)Landroid/widget/Toast;");
  jobject toast = env->CallObjectMethod(bridge, mid, NacreToJString(env, text), NacreToJString(env, duration));
  if (NacreCheckJavaException(env, call) || !toast) return;
  call.BindSelf({NacreIntern(env, toast), "Toast"});
}

void Toast_setText(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "text");
  if (!self) return;
  std::u16string text;
  if (!call.AsUtf16(0, &text)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/widget/Toast");
  static jmethodID mid = env->GetMethodID(cls, "setText", "(Ljava/lang/CharSequence;)V");
  env->CallVoidMethod(self, mid, NacreToJString(env, text));
  NacreCheckJavaException(env, call);
}

void Toast_setDuration(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "duration");
  if (!self) return;
  std::u16string duration;
  if (!call.AsUtf16(0, &duration)) return;
  void* ptr = call.SelfPtr();
  jobject bridge = NacreBridge();
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "setToastDuration", "(JLjava/lang/String;)V");
  jlong id = static_cast<jlong>(reinterpret_cast<intptr_t>(ptr));
  env->CallVoidMethod(bridge, mid, id, NacreToJString(env, duration));
  NacreCheckJavaException(env, call);
}

void Toast_show(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "show");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/widget/Toast");
  static jmethodID mid = env->GetMethodID(cls, "show", "()V");
  env->CallVoidMethod(self, mid);
  NacreCheckJavaException(env, call);
}

void Toast_cancel(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "cancel");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/widget/Toast");
  static jmethodID mid = env->GetMethodID(cls, "cancel", "()V");
  env->CallVoidMethod(self, mid);
  NacreCheckJavaException(env, call);
}

// ---- Permissions ----

void Activity_isDestroyed(nacre::NativeCall& call, void*) {
  void* ptr = call.SelfPtr();
  if (!ptr) {
    call.ReturnBool(true);
    return;
  }
  JNIEnv* env = NacreCurrentEnv();
  jobject self = NacreObject(env, ptr);
  if (!self) {
    call.ReturnBool(true);
    return;
  }
  static jclass cls = NacreFindGlobalClass(env, "android/app/Activity");
  static jmethodID mid = env->GetMethodID(cls, "isDestroyed", "()Z");
  jboolean res = env->CallBooleanMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void Activity_hasWindowFocus_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "hasWindowFocus");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/app/Activity");
  static jmethodID mid = env->GetMethodID(cls, "hasWindowFocus", "()Z");
  jboolean res = env->CallBooleanMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void Activity_finish(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "finish");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/app/Activity");
  static jmethodID mid = env->GetMethodID(cls, "finish", "()V");
  env->CallVoidMethod(self, mid);
  NacreCheckJavaException(env, call);
}

void Activity_shouldShowRequestPermissionRationale(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "shouldShowRequestPermissionRationale");
  if (!self) return;
  std::u16string permission;
  if (!call.AsUtf16(0, &permission)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/app/Activity");
  static jmethodID mid = env->GetMethodID(cls, "shouldShowRequestPermissionRationale", "(Ljava/lang/String;)Z");
  jboolean res = env->CallBooleanMethod(self, mid, NacreToJString(env, permission));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void Activity_requestPermissions(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "requestPermissions");
  jobject bridge = NacreBridge();
  if (!self || !bridge) return;
  std::vector<std::string> names;
  if (!call.AsStringArray(0, "requestPermissions", &names)) return;
  int cb_id = 0;
  if (!call.AsCallback(1, true, &cb_id)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass str_cls = NacreFindGlobalClass(env, "java/lang/String");
  jobjectArray jnames = env->NewObjectArray(static_cast<jsize>(names.size()), str_cls, nullptr);
  for (jsize i = 0; i < static_cast<jsize>(names.size()); i++) {
    jstring js = env->NewStringUTF(names[static_cast<size_t>(i)].c_str());
    env->SetObjectArrayElement(jnames, i, js);
    env->DeleteLocalRef(js);
  }
  jlong act_id = static_cast<jlong>(reinterpret_cast<intptr_t>(call.SelfPtr()));
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "requestPermissionsCallback", "(J[Ljava/lang/String;I)V");
  env->CallVoidMethod(bridge, mid, act_id, jnames, static_cast<jint>(cb_id));
  NacreCheckJavaException(env, call);
}

void Build_checkSelfPermission(nacre::NativeCall& call, void*) {
  std::u16string permission;
  if (!call.AsUtf16(0, &permission)) return;
  jobject bridge = NacreBridge();
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "checkSelfPermission", "(Ljava/lang/String;)Ljava/lang/String;");
  auto res = static_cast<jstring>(env->CallObjectMethod(bridge, mid, NacreToJString(env, permission)));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnUtf16(res ? NacreFromCharSequence(env, res) : u"denied");
}

}  // namespace

void RegisterDeviceHelpers(nacre::Engine* engine, int sdk_int) {
  g_device_sdk_int = sdk_int;
  JNIEnv* env = NacreCurrentEnv();
  int sdk_int_full = ReadSdkIntFull(env, sdk_int);

  nacre::NativeClassDef build_def;
  build_def.name = "Build";
  build_def.super_name = nullptr;
  build_def.constructable = false;
  build_def.unconstructable_hint = "Build only has static fields";
  build_def.static_properties.push_back({"radioVersion", Build_radioVersion_Get, nullptr, nullptr});
  build_def.static_methods.push_back({"_snapshot", Build_snapshot, nullptr});
  build_def.static_methods.push_back({"_checkSelfPermission", Build_checkSelfPermission, nullptr});
  if (sdk_int >= 36 && sdk_int_full >= 3600001) {
    build_def.static_methods.push_back({"getBackportedFixStatus", Build_getBackportedFixStatus, nullptr});
  }
  engine->RegisterClass(std::move(build_def));

  nacre::NativeClassDef storage_def;
  storage_def.name = "SharedPreferences";
  storage_def.super_name = "EventTarget";
  storage_def.constructable = false;
  storage_def.unconstructable_hint = "SharedPreferences is created by the system, not by new";
  storage_def.methods.push_back({"_getRaw", Storage_getRaw, nullptr});
  storage_def.methods.push_back({"_setRaw", Storage_setRaw, nullptr});
  storage_def.methods.push_back({"remove", Storage_remove, nullptr});
  storage_def.methods.push_back({"has", Storage_has, nullptr});
  storage_def.methods.push_back({"keys", Storage_keys, nullptr});
  storage_def.methods.push_back({"clear", Storage_clear, nullptr});
  engine->RegisterClass(std::move(storage_def));

  nacre::NativeClassDef clipboard_def;
  clipboard_def.name = "ClipboardManager";
  clipboard_def.super_name = "EventTarget";
  clipboard_def.constructable = false;
  clipboard_def.unconstructable_hint = "ClipboardManager is created by the system, not by new";
  clipboard_def.methods.push_back({"_primaryClipJson", Clipboard_primaryClipJson, nullptr});
  clipboard_def.methods.push_back({"_primaryClipDescriptionJson", Clipboard_primaryClipDescriptionJson, nullptr});
  clipboard_def.methods.push_back({"_setPrimaryClipJson", Clipboard_setPrimaryClipJson, nullptr});
  engine->RegisterClass(std::move(clipboard_def));

  nacre::NativeClassDef toast_def;
  toast_def.name = "Toast";
  toast_def.super_name = "EventTarget";
  toast_def.constructable = true;
  toast_def.ctor = Toast_Ctor;
  toast_def.methods.push_back({"_setText", Toast_setText, nullptr});
  toast_def.methods.push_back({"_setDuration", Toast_setDuration, nullptr});
  toast_def.methods.push_back({"show", Toast_show, nullptr});
  toast_def.methods.push_back({"cancel", Toast_cancel, nullptr});
  engine->RegisterClass(std::move(toast_def));

  engine->ExtendClass("Activity", {
      {"hasWindowFocus", Activity_hasWindowFocus_Get, nullptr, nullptr},
  }, {
      {"finish", Activity_finish, nullptr},
      {"_isDestroyed", Activity_isDestroyed, nullptr},
      {"_shouldShowRequestPermissionRationale", Activity_shouldShowRequestPermissionRationale, nullptr},
      {"_requestPermissions", Activity_requestPermissions, nullptr},
  });
}
