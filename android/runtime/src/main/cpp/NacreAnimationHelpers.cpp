// Native C++ V8 bindings for BaseInterpolator, Animator/ValueAnimator/ObjectAnimator,
// View.animate(), CLOCK_MONOTONIC timestamp helper, and WindowInsetsAnimation / softInputAdjust.
#include "NacreAnimationHelpers.h"

#include <time.h>

#include <cmath>
#include <cstdint>
#include <string>
#include <vector>

#include "NacreAndroidBinding.h"

namespace {

jlong ObjId(void* ptr) {
  return static_cast<jlong>(reinterpret_cast<intptr_t>(ptr));
}

bool RequireOptions(nacre::NativeCall& call, const char* cls, bool* has_opts) {
  *has_opts = false;
  if (call.ArgCount() == 0 || call.IsNullOrUndefined(0)) return true;
  if (!call.IsObjectValue(call.Arg(0))) {
    call.ThrowTypeError(std::string("Failed to construct '") + cls + "': parameter 1 is not of type 'object'.");
    return false;
  }
  *has_opts = true;
  return true;
}

bool ReadOptFloat(nacre::NativeCall& call, const char* key, double def, double* out) {
  if (!call.HasField(0, key)) {
    *out = def;
    return true;
  }
  nacre::JsValue v = call.Field(call.Arg(0), key);
  return call.AsDoubleValue(v, key, out);
}

// ---- BaseInterpolator & 10 subclasses ----

void BaseInterpolator_getInterpolation(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "getInterpolation");
  if (!self) return;
  if (call.ArgCount() < 1) {
    call.ThrowTypeError("getInterpolation: 1 argument required, but only 0 present");
    return;
  }
  double input = 0.0;
  if (!call.AsDouble(0, "input", &input)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/animation/BaseInterpolator");
  static jmethodID mid = env->GetMethodID(cls, "getInterpolation", "(F)F");
  jfloat res = env->CallFloatMethod(self, mid, static_cast<jfloat>(input));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnNumber(static_cast<double>(res));
}

void LinearInterpolator_Ctor(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/animation/LinearInterpolator");
  static jmethodID mid = env->GetMethodID(cls, "<init>", "()V");
  jobject obj = env->NewObject(cls, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "LinearInterpolator"});
}

void AccelerateDecelerateInterpolator_Ctor(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/animation/AccelerateDecelerateInterpolator");
  static jmethodID mid = env->GetMethodID(cls, "<init>", "()V");
  jobject obj = env->NewObject(cls, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "AccelerateDecelerateInterpolator"});
}

void BounceInterpolator_Ctor(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/animation/BounceInterpolator");
  static jmethodID mid = env->GetMethodID(cls, "<init>", "()V");
  jobject obj = env->NewObject(cls, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "BounceInterpolator"});
}

void SingleFloatOptInterpolatorCtor(nacre::NativeCall& call, const char* js_name, const char* jni_name,
                                    const char* key, double def) {
  bool has_opts = false;
  if (!RequireOptions(call, js_name, &has_opts)) return;
  double val = def;
  if (has_opts && !ReadOptFloat(call, key, def, &val)) return;
  JNIEnv* env = NacreCurrentEnv();
  jclass cls = NacreFindGlobalClass(env, jni_name);
  jmethodID mid = env->GetMethodID(cls, "<init>", "(F)V");
  jobject obj = env->NewObject(cls, mid, static_cast<jfloat>(val));
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), js_name});
}

void AccelerateInterpolator_Ctor(nacre::NativeCall& c, void*) {
  SingleFloatOptInterpolatorCtor(c, "AccelerateInterpolator", "android/view/animation/AccelerateInterpolator", "factor", 1.0);
}

void DecelerateInterpolator_Ctor(nacre::NativeCall& c, void*) {
  SingleFloatOptInterpolatorCtor(c, "DecelerateInterpolator", "android/view/animation/DecelerateInterpolator", "factor", 1.0);
}

void AnticipateInterpolator_Ctor(nacre::NativeCall& c, void*) {
  SingleFloatOptInterpolatorCtor(c, "AnticipateInterpolator", "android/view/animation/AnticipateInterpolator", "tension", 2.0);
}

void OvershootInterpolator_Ctor(nacre::NativeCall& c, void*) {
  SingleFloatOptInterpolatorCtor(c, "OvershootInterpolator", "android/view/animation/OvershootInterpolator", "tension", 2.0);
}

void AnticipateOvershootInterpolator_Ctor(nacre::NativeCall& call, void*) {
  bool has_opts = false;
  if (!RequireOptions(call, "AnticipateOvershootInterpolator", &has_opts)) return;
  double tension = 2.0;
  double extra = 1.5;
  if (has_opts) {
    if (!ReadOptFloat(call, "tension", 2.0, &tension) ||
        !ReadOptFloat(call, "extraTension", 1.5, &extra)) return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/animation/AnticipateOvershootInterpolator");
  static jmethodID mid = env->GetMethodID(cls, "<init>", "(FF)V");
  jobject obj = env->NewObject(cls, mid, static_cast<jfloat>(tension), static_cast<jfloat>(extra));
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "AnticipateOvershootInterpolator"});
}

void CycleInterpolator_Ctor(nacre::NativeCall& call, void*) {
  if (call.ArgCount() < 1) {
    call.ThrowTypeError("Failed to construct 'CycleInterpolator': 1 argument required, but only 0 present.");
    return;
  }
  double cycles = 0.0;
  if (!call.AsDouble(0, "cycles", &cycles)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/animation/CycleInterpolator");
  static jmethodID mid = env->GetMethodID(cls, "<init>", "(F)V");
  jobject obj = env->NewObject(cls, mid, static_cast<jfloat>(cycles));
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "CycleInterpolator"});
}

void PathInterpolator_Ctor(nacre::NativeCall& call, void*) {
  if (call.ArgCount() < 1) {
    call.ThrowTypeError("Failed to construct 'PathInterpolator': 1 argument required, but only 0 present.");
    return;
  }
  if (!call.IsObjectValue(call.Arg(0))) {
    call.ThrowTypeError("Failed to construct 'PathInterpolator': parameter 1 is not of type 'object'.");
    return;
  }
  double x1 = 0, y1 = 0, x2 = 0, y2 = 0;
  if (!call.ReadDoubleField(call.Arg(0), "x1", "x1", &x1) ||
      !call.ReadDoubleField(call.Arg(0), "y1", "y1", &y1) ||
      !call.ReadDoubleField(call.Arg(0), "x2", "x2", &x2) ||
      !call.ReadDoubleField(call.Arg(0), "y2", "y2", &y2)) return;
  if (x1 < 0.0 || x1 > 1.0 || x2 < 0.0 || x2 > 1.0) {
    call.ThrowError("RangeError", "PathInterpolator: x1 and x2 must be between 0 and 1");
    return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/animation/PathInterpolator");
  static jmethodID mid = env->GetMethodID(cls, "<init>", "(FFFF)V");
  jobject obj = env->NewObject(cls, mid, static_cast<jfloat>(x1), static_cast<jfloat>(y1),
                               static_cast<jfloat>(x2), static_cast<jfloat>(y2));
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "PathInterpolator"});
}

// ---- Animator / ValueAnimator / ObjectAnimator ----

void Animator_voidMethod(nacre::NativeCall& call, const char* name) {
  jobject self = NacreRequireSelf(call, name);
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/animation/Animator");
  jmethodID mid = env->GetMethodID(cls, name, "()V");
  env->CallVoidMethod(self, mid);
  NacreCheckJavaException(env, call);
}

void Animator_boolGetter(nacre::NativeCall& call, const char* method, const char* prop) {
  jobject self = NacreRequireSelf(call, prop);
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/animation/Animator");
  jmethodID mid = env->GetMethodID(cls, method, "()Z");
  jboolean res = env->CallBooleanMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void Animator_start(nacre::NativeCall& c, void*) { Animator_voidMethod(c, "start"); }
void Animator_cancel(nacre::NativeCall& c, void*) { Animator_voidMethod(c, "cancel"); }
void Animator_end(nacre::NativeCall& c, void*) { Animator_voidMethod(c, "end"); }
void Animator_pause(nacre::NativeCall& c, void*) { Animator_voidMethod(c, "pause"); }
void Animator_resume(nacre::NativeCall& c, void*) { Animator_voidMethod(c, "resume"); }
void Animator_isRunning_Get(nacre::NativeCall& c, void*) { Animator_boolGetter(c, "isRunning", "isRunning"); }
void Animator_isStarted_Get(nacre::NativeCall& c, void*) { Animator_boolGetter(c, "isStarted", "isStarted"); }
void Animator_isPaused_Get(nacre::NativeCall& c, void*) { Animator_boolGetter(c, "isPaused", "isPaused"); }

void ValueAnimator_Ctor(nacre::NativeCall& call, void*) {
  jobject bridge = NacreBridge();
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "createValueAnimator", "()Landroid/animation/ValueAnimator;");
  jobject obj = env->CallObjectMethod(bridge, mid);
  if (NacreCheckJavaException(env, call) || !obj) return;
  call.BindSelf({NacreIntern(env, obj), "ValueAnimator"});
}

void ObjectAnimator_Ctor(nacre::NativeCall& call, void*) {
  jobject bridge = NacreBridge();
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "createObjectAnimator", "()Landroid/animation/ObjectAnimator;");
  jobject obj = env->CallObjectMethod(bridge, mid);
  if (NacreCheckJavaException(env, call) || !obj) return;
  call.BindSelf({NacreIntern(env, obj), "ObjectAnimator"});
}

void ValueAnimator_reverse(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "reverse");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/animation/ValueAnimator");
  static jmethodID mid = env->GetMethodID(cls, "reverse", "()V");
  env->CallVoidMethod(self, mid);
  NacreCheckJavaException(env, call);
}

void ValueAnimator_setDurationRaw(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "duration");
  if (!self) return;
  int64_t ms = 0;
  if (!call.AsInt64(0, "duration", &ms)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/animation/ValueAnimator");
  static jmethodID mid = env->GetMethodID(cls, "setDuration", "(J)Landroid/animation/ValueAnimator;");
  jobject ret = env->CallObjectMethod(self, mid, static_cast<jlong>(ms));
  if (ret) env->DeleteLocalRef(ret);
  NacreCheckJavaException(env, call);
}

void ValueAnimator_setStartDelayRaw(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "startDelay");
  if (!self) return;
  int64_t ms = 0;
  if (!call.AsInt64(0, "startDelay", &ms)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/animation/ValueAnimator");
  static jmethodID mid = env->GetMethodID(cls, "setStartDelay", "(J)V");
  env->CallVoidMethod(self, mid, static_cast<jlong>(ms));
  NacreCheckJavaException(env, call);
}

void ValueAnimator_setRepeatCountRaw(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "repeatCount");
  if (!self) return;
  int64_t cnt = 0;
  if (!call.AsInt64(0, "repeatCount", &cnt)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/animation/ValueAnimator");
  static jmethodID mid = env->GetMethodID(cls, "setRepeatCount", "(I)V");
  env->CallVoidMethod(self, mid, static_cast<jint>(cnt));
  NacreCheckJavaException(env, call);
}

void ValueAnimator_setRepeatModeRaw(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "repeatMode");
  if (!self) return;
  int64_t mode = 1;
  if (!call.AsInt64(0, "repeatMode", &mode)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/animation/ValueAnimator");
  static jmethodID mid = env->GetMethodID(cls, "setRepeatMode", "(I)V");
  env->CallVoidMethod(self, mid, static_cast<jint>(mode));
  NacreCheckJavaException(env, call);
}

void ValueAnimator_setInterpolatorRaw(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "interpolator");
  if (!self) return;
  void* ip_ptr = nullptr;
  if (!call.AsNative(0, "BaseInterpolator", true, "interpolator", &ip_ptr)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/animation/ValueAnimator");
  static jmethodID mid = env->GetMethodID(cls, "setInterpolator", "(Landroid/animation/TimeInterpolator;)V");
  env->CallVoidMethod(self, mid, ip_ptr ? NacreObject(env, ip_ptr) : nullptr);
  NacreCheckJavaException(env, call);
}

void ValueAnimator_currentPlayTime_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "currentPlayTime");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/animation/ValueAnimator");
  static jmethodID mid = env->GetMethodID(cls, "getCurrentPlayTime", "()J");
  jlong res = env->CallLongMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnInt(static_cast<int64_t>(res));
}

void ValueAnimator_currentPlayTime_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "currentPlayTime");
  if (!self) return;
  double val = 0.0;
  if (!call.AsDouble(0, "currentPlayTime", &val)) return;
  if (val < 0.0) {
    call.ThrowError("RangeError", "currentPlayTime: expected a non-negative number");
    return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/animation/ValueAnimator");
  static jmethodID mid = env->GetMethodID(cls, "setCurrentPlayTime", "(J)V");
  env->CallVoidMethod(self, mid, static_cast<jlong>(std::llround(val)));
  NacreCheckJavaException(env, call);
}

void ValueAnimator_animatedFraction_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "animatedFraction");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/animation/ValueAnimator");
  static jmethodID mid = env->GetMethodID(cls, "getAnimatedFraction", "()F");
  jfloat res = env->CallFloatMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnNumber(static_cast<double>(res));
}

void ValueAnimator_animatedValue_Get(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "animatedValue")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "animatorAnimatedValueJson", "(J)Ljava/lang/String;");
  auto s = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr())));
  if (NacreCheckJavaException(env, call)) return;
  std::u16string u16 = s ? NacreFromCharSequence(env, s) : u"null";
  std::string utf8;
  utf8.reserve(u16.size());
  for (char16_t ch : u16) utf8.push_back(static_cast<char>(ch));
  call.ReturnJson(utf8);
}

void ValueAnimator_setFloatValuesRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "values")) return;
  bool is_null = false;
  std::vector<double> vals;
  if (!call.AsDoubleArray(0, "values", false, &is_null, &vals)) return;
  JNIEnv* env = NacreCurrentEnv();
  jfloatArray arr = env->NewFloatArray(static_cast<jsize>(vals.size()));
  std::vector<jfloat> tmp(vals.size());
  for (size_t i = 0; i < vals.size(); i++) tmp[i] = static_cast<jfloat>(vals[i]);
  env->SetFloatArrayRegion(arr, 0, static_cast<jsize>(tmp.size()), tmp.data());
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "animatorSetFloatValues", "(J[F)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), arr);
  env->DeleteLocalRef(arr);
  NacreCheckJavaException(env, call);
}

void ValueAnimator_setArgbValuesRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "values")) return;
  bool is_null = false;
  std::vector<double> vals;
  if (!call.AsDoubleArray(0, "values", false, &is_null, &vals)) return;
  JNIEnv* env = NacreCurrentEnv();
  jintArray arr = env->NewIntArray(static_cast<jsize>(vals.size()));
  std::vector<jint> tmp(vals.size());
  for (size_t i = 0; i < vals.size(); i++) tmp[i] = static_cast<jint>(static_cast<int64_t>(vals[i]));
  env->SetIntArrayRegion(arr, 0, static_cast<jsize>(tmp.size()), tmp.data());
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "animatorSetArgbValues", "(J[I)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), arr);
  env->DeleteLocalRef(arr);
  NacreCheckJavaException(env, call);
}

void ObjectAnimator_configureRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "ObjectAnimator")) return;
  void* view_ptr = nullptr;
  if (!call.AsNative(0, "View", false, "target", &view_ptr)) return;
  std::u16string prop;
  if (!call.AsUtf16(1, &prop)) return;
  bool is_null = false;
  std::vector<double> vals;
  if (!call.AsDoubleArray(2, "values", false, &is_null, &vals)) return;
  JNIEnv* env = NacreCurrentEnv();
  jfloatArray arr = env->NewFloatArray(static_cast<jsize>(vals.size()));
  std::vector<jfloat> tmp(vals.size());
  for (size_t i = 0; i < vals.size(); i++) tmp[i] = static_cast<jfloat>(vals[i]);
  env->SetFloatArrayRegion(arr, 0, static_cast<jsize>(tmp.size()), tmp.data());
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid =
      env->GetMethodID(cls, "objectAnimatorConfigure", "(JJLjava/lang/String;[F)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), ObjId(view_ptr),
                      NacreToJString(env, prop), arr);
  env->DeleteLocalRef(arr);
  NacreCheckJavaException(env, call);
}

void ObjectAnimator_setAutoCancelRaw(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "autoCancel");
  if (!self) return;
  bool v = false;
  if (!call.AsBool(0, &v)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/animation/ObjectAnimator");
  static jmethodID mid = env->GetMethodID(cls, "setAutoCancel", "(Z)V");
  env->CallVoidMethod(self, mid, v ? JNI_TRUE : JNI_FALSE);
  NacreCheckJavaException(env, call);
}

void ObjectAnimator_releaseRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "release")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "objectAnimatorRelease", "(J)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()));
  NacreCheckJavaException(env, call);
}

// ---- View.animate helpers & monotonic clock ----

void View_startAnimateRaw(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "animate");
  if (!self) return;
  int64_t anim_id = 0, dur = 0, delay = 0;
  std::vector<std::string> props;
  bool is_null = false;
  std::vector<double> vals;
  void* interp_ptr = nullptr;
  int cb_id = 0;
  if (!call.AsInt64(0, "id", &anim_id) ||
      !call.AsStringArray(1, "props", &props) ||
      !call.AsDoubleArray(2, "values", false, &is_null, &vals) ||
      !call.AsInt64(3, "duration", &dur) ||
      !call.AsInt64(4, "delay", &delay) ||
      !call.AsNative(5, "BaseInterpolator", true, "interpolator", &interp_ptr) ||
      !call.AsCallback(6, true, &cb_id)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass str_cls = NacreFindGlobalClass(env, "java/lang/String");
  jobjectArray jprops = env->NewObjectArray(static_cast<jsize>(props.size()), str_cls, nullptr);
  for (jsize i = 0; i < static_cast<jsize>(props.size()); i++) {
    jstring js = env->NewStringUTF(props[static_cast<size_t>(i)].c_str());
    env->SetObjectArrayElement(jprops, i, js);
    env->DeleteLocalRef(js);
  }
  jfloatArray jvals = env->NewFloatArray(static_cast<jsize>(vals.size()));
  std::vector<jfloat> tmp(vals.size());
  for (size_t i = 0; i < vals.size(); i++) tmp[i] = static_cast<jfloat>(vals[i]);
  env->SetFloatArrayRegion(jvals, 0, static_cast<jsize>(tmp.size()), tmp.data());
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(
      cls, "viewStartAnimation", "(JI[Ljava/lang/String;[FJJJI)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), static_cast<jint>(anim_id),
                      jprops, jvals, static_cast<jlong>(dur), static_cast<jlong>(delay),
                      interp_ptr ? ObjId(interp_ptr) : 0LL, static_cast<jint>(cb_id));
  env->DeleteLocalRef(jprops);
  env->DeleteLocalRef(jvals);
  NacreCheckJavaException(env, call);
}

void View_cancelAnimateRaw(nacre::NativeCall& call, void*) {
  int64_t anim_id = 0;
  if (!call.AsInt64(0, "id", &anim_id)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "viewCancelAnimation", "(I)V");
  env->CallVoidMethod(NacreBridge(), mid, static_cast<jint>(anim_id));
  NacreCheckJavaException(env, call);
}

void View_isAttachedToWindow_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "isAttachedToWindow");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/View");
  static jmethodID mid = env->GetMethodID(cls, "isAttachedToWindow", "()Z");
  jboolean res = env->CallBooleanMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

// ---- Activity softInputAdjust & WindowInsetsAnimation progress ----

void Activity_softInputAdjustRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "softInputAdjust")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "activitySoftInputAdjust", "(J)Ljava/lang/String;");
  auto s = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr())));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnUtf16(s ? NacreFromCharSequence(env, s) : u"unspecified");
}

void Activity_setSoftInputAdjustRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "softInputAdjust")) return;
  std::u16string name;
  if (!call.AsUtf16(0, &name)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "activitySetSoftInputAdjust", "(JLjava/lang/String;)Ljava/lang/String;");
  auto err = static_cast<jstring>(
      env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), NacreToJString(env, name)));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnUtf16(err ? NacreFromCharSequence(env, err) : u"");
}

void Activity_consumeProgressInsets(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "consumeProgressInsets")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid =
      env->GetMethodID(cls, "activityConsumeProgressInsets", "(J)Landroid/view/WindowInsets;");
  jobject res = env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr()));
  if (NacreCheckJavaException(env, call)) return;
  if (!res) {
    call.ReturnNull();
    return;
  }
  call.ReturnNative({NacreIntern(env, res), "WindowInsets"});
}

void Activity_setInsetsAnimCallback(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "setInsetsAnimCallback")) return;
  int cb_id = 0;
  if (call.ArgCount() >= 1 && !call.IsNullOrUndefined(0)) {
    if (!call.AsCallback(0, false, &cb_id)) return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "activitySetInsetsAnimCallback", "(JI)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), static_cast<jint>(cb_id));
  NacreCheckJavaException(env, call);
}

void Animator_durationScale_Get(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "animatorDurationScale", "()D");
  jdouble res = env->CallDoubleMethod(NacreBridge(), mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnNumber(static_cast<double>(res));
}

void Animator_monotonicNowMs(nacre::NativeCall& call, void*) {
  struct timespec ts {};
  clock_gettime(CLOCK_MONOTONIC, &ts);
  double ms = static_cast<double>(ts.tv_sec) * 1000.0 + static_cast<double>(ts.tv_nsec) / 1.0e6;
  call.ReturnNumber(ms);
}

}  // namespace

void RegisterAnimationHelpers(nacre::Engine* engine, int) {
  nacre::NativeClassDef base_interp;
  base_interp.name = "BaseInterpolator";
  base_interp.super_name = nullptr;
  base_interp.constructable = false;
  base_interp.unconstructable_hint = "BaseInterpolator is abstract and cannot be constructed";
  base_interp.methods.push_back({"getInterpolation", BaseInterpolator_getInterpolation, nullptr});
  engine->RegisterClass(std::move(base_interp));

  auto reg_interp = [engine](const char* name, nacre::NativeConstructorFn ctor) {
    nacre::NativeClassDef def;
    def.name = name;
    def.super_name = "BaseInterpolator";
    def.constructable = true;
    def.ctor = ctor;
    engine->RegisterClass(std::move(def));
  };
  reg_interp("LinearInterpolator", LinearInterpolator_Ctor);
  reg_interp("AccelerateInterpolator", AccelerateInterpolator_Ctor);
  reg_interp("DecelerateInterpolator", DecelerateInterpolator_Ctor);
  reg_interp("AccelerateDecelerateInterpolator", AccelerateDecelerateInterpolator_Ctor);
  reg_interp("AnticipateInterpolator", AnticipateInterpolator_Ctor);
  reg_interp("OvershootInterpolator", OvershootInterpolator_Ctor);
  reg_interp("AnticipateOvershootInterpolator", AnticipateOvershootInterpolator_Ctor);
  reg_interp("BounceInterpolator", BounceInterpolator_Ctor);
  reg_interp("CycleInterpolator", CycleInterpolator_Ctor);
  reg_interp("PathInterpolator", PathInterpolator_Ctor);

  nacre::NativeClassDef anim_def;
  anim_def.name = "Animator";
  anim_def.super_name = "EventTarget";
  anim_def.constructable = false;
  anim_def.unconstructable_hint = "Animator is abstract and cannot be constructed";
  anim_def.properties = {
      {"isRunning", Animator_isRunning_Get, nullptr, nullptr},
      {"isStarted", Animator_isStarted_Get, nullptr, nullptr},
      {"isPaused", Animator_isPaused_Get, nullptr, nullptr},
  };
  anim_def.methods = {
      {"start", Animator_start, nullptr},
      {"cancel", Animator_cancel, nullptr},
      {"end", Animator_end, nullptr},
      {"pause", Animator_pause, nullptr},
      {"resume", Animator_resume, nullptr},
  };
  anim_def.static_properties = {
      {"_durationScale", Animator_durationScale_Get, nullptr, nullptr},
  };
  anim_def.static_methods = {
      {"_monotonicNowMs", Animator_monotonicNowMs, nullptr},
  };
  engine->RegisterClass(std::move(anim_def));

  nacre::NativeClassDef va_def;
  va_def.name = "ValueAnimator";
  va_def.super_name = "Animator";
  va_def.constructable = true;
  va_def.ctor = ValueAnimator_Ctor;
  va_def.properties = {
      {"currentPlayTime", ValueAnimator_currentPlayTime_Get, ValueAnimator_currentPlayTime_Set, nullptr},
      {"animatedFraction", ValueAnimator_animatedFraction_Get, nullptr, nullptr},
      {"animatedValue", ValueAnimator_animatedValue_Get, nullptr, nullptr},
  };
  va_def.methods = {
      {"reverse", ValueAnimator_reverse, nullptr},
      {"_setDuration", ValueAnimator_setDurationRaw, nullptr},
      {"_setStartDelay", ValueAnimator_setStartDelayRaw, nullptr},
      {"_setRepeatCount", ValueAnimator_setRepeatCountRaw, nullptr},
      {"_setRepeatMode", ValueAnimator_setRepeatModeRaw, nullptr},
      {"_setInterpolator", ValueAnimator_setInterpolatorRaw, nullptr},
      {"_setFloatValues", ValueAnimator_setFloatValuesRaw, nullptr},
      {"_setArgbValues", ValueAnimator_setArgbValuesRaw, nullptr},
  };
  engine->RegisterClass(std::move(va_def));

  nacre::NativeClassDef oa_def;
  oa_def.name = "ObjectAnimator";
  oa_def.super_name = "ValueAnimator";
  oa_def.constructable = true;
  oa_def.ctor = ObjectAnimator_Ctor;
  oa_def.methods = {
      {"_configure", ObjectAnimator_configureRaw, nullptr},
      {"_setAutoCancel", ObjectAnimator_setAutoCancelRaw, nullptr},
      {"_release", ObjectAnimator_releaseRaw, nullptr},
  };
  engine->RegisterClass(std::move(oa_def));

  engine->ExtendClass("View", {
      {"_isAttachedToWindow", View_isAttachedToWindow_Get, nullptr, nullptr},
  }, {
      {"_startAnimate", View_startAnimateRaw, nullptr},
      {"_cancelAnimate", View_cancelAnimateRaw, nullptr},
  });

  engine->ExtendClass("Activity", {}, {
      {"_softInputAdjust", Activity_softInputAdjustRaw, nullptr},
      {"_setSoftInputAdjust", Activity_setSoftInputAdjustRaw, nullptr},
      {"_consumeProgressInsets", Activity_consumeProgressInsets, nullptr},
      {"_setInsetsAnimCallback", Activity_setInsetsAnimCallback, nullptr},
  });
}
