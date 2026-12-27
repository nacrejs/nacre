// Native C++ V8 bindings for Activity window properties/actions and View.keepScreenOn.
#include "NacreWindowHelpers.h"

#include <cstdint>
#include <string>

#include "NacreAndroidBinding.h"

namespace {

int g_window_sdk_int = 0;

jlong ActivityId(nacre::NativeCall& call) {
  return static_cast<jlong>(reinterpret_cast<intptr_t>(call.SelfPtr()));
}

void View_keepScreenOn_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "keepScreenOn");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/View");
  static jmethodID mid = env->GetMethodID(cls, "getKeepScreenOn", "()Z");
  jboolean res = env->CallBooleanMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void View_keepScreenOn_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "keepScreenOn");
  if (!self) return;
  bool val = false;
  if (!call.AsBool(0, &val)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/View");
  static jmethodID mid = env->GetMethodID(cls, "setKeepScreenOn", "(Z)V");
  env->CallVoidMethod(self, mid, val ? JNI_TRUE : JNI_FALSE);
  NacreCheckJavaException(env, call);
}

void Activity_isInMultiWindowMode_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "isInMultiWindowMode");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/app/Activity");
  static jmethodID mid = env->GetMethodID(cls, "isInMultiWindowMode", "()Z");
  jboolean res = env->CallBooleanMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void Activity_requestedOrientationRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "requestedOrientation")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "windowRequestedOrientation", "(J)Ljava/lang/String;");
  auto s = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid, ActivityId(call)));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnUtf16(s ? NacreFromCharSequence(env, s) : u"unspecified");
}

void Activity_setRequestedOrientationRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "requestedOrientation")) return;
  std::u16string name;
  if (!call.AsUtf16(0, &name)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "windowSetRequestedOrientation", "(JLjava/lang/String;)Ljava/lang/String;");
  auto err = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid, ActivityId(call), NacreToJString(env, name)));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnUtf16(err ? NacreFromCharSequence(env, err) : u"");
}

void Activity_isSecureRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "isSecure")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "windowIsSecure", "(J)Z");
  jboolean res = env->CallBooleanMethod(NacreBridge(), mid, ActivityId(call));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void Activity_setSecureRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "isSecure")) return;
  bool val = false;
  if (!call.AsBool(0, &val)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "windowSetSecure", "(JZ)V");
  env->CallVoidMethod(NacreBridge(), mid, ActivityId(call), val ? JNI_TRUE : JNI_FALSE);
  NacreCheckJavaException(env, call);
}

void Activity_screenBrightnessRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "screenBrightness")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "windowScreenBrightness", "(J)D");
  jdouble res = env->CallDoubleMethod(NacreBridge(), mid, ActivityId(call));
  if (NacreCheckJavaException(env, call)) return;
  if (res < 0.0) call.ReturnNull();
  else call.ReturnNumber(static_cast<double>(res));
}

void Activity_setScreenBrightnessRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "screenBrightness")) return;
  double val = -1.0;
  if (!call.IsNullOrUndefined(0)) {
    if (!call.AsDouble(0, "screenBrightness", &val)) return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "windowSetScreenBrightness", "(JD)V");
  env->CallVoidMethod(NacreBridge(), mid, ActivityId(call), static_cast<jdouble>(val));
  NacreCheckJavaException(env, call);
}

void Activity_volumeControlStreamRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "volumeControlStream")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "windowVolumeControlStream", "(J)Ljava/lang/String;");
  auto s = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid, ActivityId(call)));
  if (NacreCheckJavaException(env, call)) return;
  std::u16string u16 = s ? NacreFromCharSequence(env, s) : u"";
  if (u16.empty()) call.ReturnNull();
  else call.ReturnUtf16(u16);
}

void Activity_setVolumeControlStreamRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "volumeControlStream")) return;
  bool is_null = false;
  std::u16string name;
  if (!call.AsUtf16OrNull(0, &is_null, &name)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "windowSetVolumeControlStream", "(JLjava/lang/String;)Ljava/lang/String;");
  auto err = static_cast<jstring>(
      env->CallObjectMethod(NacreBridge(), mid, ActivityId(call), is_null ? nullptr : NacreToJString(env, name)));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnUtf16(err ? NacreFromCharSequence(env, err) : u"");
}

void Activity_recentsScreenshotEnabledRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "recentsScreenshotEnabled")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "windowRecentsScreenshotEnabled", "(J)Z");
  jboolean res = env->CallBooleanMethod(NacreBridge(), mid, ActivityId(call));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void Activity_setRecentsScreenshotEnabledRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "recentsScreenshotEnabled")) return;
  bool val = true;
  if (!call.AsBool(0, &val)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "windowSetRecentsScreenshotEnabled", "(JZ)V");
  env->CallVoidMethod(NacreBridge(), mid, ActivityId(call), val ? JNI_TRUE : JNI_FALSE);
  NacreCheckJavaException(env, call);
}

void Activity_reportFullyDrawnRaw(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "reportFullyDrawn");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/app/Activity");
  static jmethodID mid = env->GetMethodID(cls, "reportFullyDrawn", "()V");
  env->CallVoidMethod(self, mid);
  NacreCheckJavaException(env, call);
}

void Activity_finishAndRemoveTaskRaw(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "finishAndRemoveTask");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/app/Activity");
  static jmethodID mid = env->GetMethodID(cls, "finishAndRemoveTask", "()V");
  env->CallVoidMethod(self, mid);
  NacreCheckJavaException(env, call);
}

void Activity_moveTaskToBackRaw(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "moveTaskToBack");
  if (!self) return;
  bool non_root = false;
  if (call.ArgCount() >= 1 && !call.IsNullOrUndefined(0)) {
    if (!call.AsBool(0, &non_root)) return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/app/Activity");
  static jmethodID mid = env->GetMethodID(cls, "moveTaskToBack", "(Z)Z");
  jboolean res = env->CallBooleanMethod(self, mid, non_root ? JNI_TRUE : JNI_FALSE);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void Activity_canDetectScreenCapture(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "windowCanDetectScreenCapture", "()Z");
  jboolean res = env->CallBooleanMethod(NacreBridge(), mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

}  // namespace

void RegisterWindowHelpers(nacre::Engine* engine, int sdk_int) {
  g_window_sdk_int = sdk_int;

  engine->ExtendClass("View", {
      {"keepScreenOn", View_keepScreenOn_Get, View_keepScreenOn_Set, nullptr},
  }, {});

  std::vector<nacre::NativeMethodDef> methods = {
      {"_requestedOrientation", Activity_requestedOrientationRaw, nullptr},
      {"_setRequestedOrientation", Activity_setRequestedOrientationRaw, nullptr},
      {"_isSecure", Activity_isSecureRaw, nullptr},
      {"_setSecure", Activity_setSecureRaw, nullptr},
      {"_screenBrightness", Activity_screenBrightnessRaw, nullptr},
      {"_setScreenBrightness", Activity_setScreenBrightnessRaw, nullptr},
      {"_isInMultiWindowMode", Activity_isInMultiWindowMode_Get, nullptr},
      {"_volumeControlStream", Activity_volumeControlStreamRaw, nullptr},
      {"_setVolumeControlStream", Activity_setVolumeControlStreamRaw, nullptr},
      {"_reportFullyDrawn", Activity_reportFullyDrawnRaw, nullptr},
      {"_finishAndRemoveTask", Activity_finishAndRemoveTaskRaw, nullptr},
      {"_moveTaskToBack", Activity_moveTaskToBackRaw, nullptr},
      {"_canDetectScreenCapture", Activity_canDetectScreenCapture, nullptr},
  };
  if (sdk_int >= 33) {
    methods.push_back({"_recentsScreenshotEnabled", Activity_recentsScreenshotEnabledRaw, nullptr});
    methods.push_back({"_setRecentsScreenshotEnabled", Activity_setRecentsScreenshotEnabledRaw, nullptr});
  }
  engine->ExtendClass("Activity", {}, methods);
}
