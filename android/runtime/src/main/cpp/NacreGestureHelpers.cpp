// Handwritten C++ V8 bindings for VelocityTracker and ScaleGestureDetector.
#include "NacreGestureHelpers.h"

#include <limits>
#include <string>

#include "NacreAndroidBinding.h"

namespace {

jlong ObjId(void* ptr) {
  return static_cast<jlong>(reinterpret_cast<intptr_t>(ptr));
}

jclass BridgeClass(JNIEnv* env) {
  return NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
}

bool RequireArgCount(nacre::NativeCall& call, int needed, const char* method, const char* cls) {
  if (call.ArgCount() >= needed) return true;
  call.ThrowTypeError("Failed to execute '" + std::string(method) + "' on '" + std::string(cls) +
                      "': " + std::to_string(needed) + " argument" + (needed > 1 ? "s" : "") +
                      " required, but only " + std::to_string(call.ArgCount()) + " present.");
  return false;
}

// ---- VelocityTracker ----

void VelocityTracker_obtain(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  jmethodID mid = env->GetMethodID(BridgeClass(env), "velocityTrackerObtain", "()Landroid/view/VelocityTracker;");
  jobject res = env->CallObjectMethod(NacreBridge(), mid);
  if (NacreCheckJavaException(env, call)) return;
  if (!res) { call.ReturnNull(); return; }
  call.ReturnNative({NacreIntern(env, res), "VelocityTracker"});
  env->DeleteLocalRef(res);
}

void VelocityTracker_recycle(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "recycle")) return;
  JNIEnv* env = NacreCurrentEnv();
  jmethodID mid = env->GetMethodID(BridgeClass(env), "velocityTrackerRecycle", "(J)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()));
  NacreCheckJavaException(env, call);
}

void VelocityTracker_addMovementJson(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "addMovement")) return;
  if (!RequireArgCount(call, 2, "addMovement", "VelocityTracker")) return;
  std::u16string type, json;
  if (!call.AsUtf16(0, &type) || !call.AsUtf16(1, &json)) return;
  JNIEnv* env = NacreCurrentEnv();
  jstring jtype = NacreToJString(env, type);
  jstring jjson = NacreToJString(env, json);
  jmethodID mid = env->GetMethodID(BridgeClass(env), "velocityTrackerAddMovementJson",
                                   "(JLjava/lang/String;Ljava/lang/String;)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), jtype, jjson);
  env->DeleteLocalRef(jtype);
  env->DeleteLocalRef(jjson);
  NacreCheckJavaException(env, call);
}

void VelocityTracker_computeCurrentVelocity(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "computeCurrentVelocity")) return;
  if (!RequireArgCount(call, 1, "computeCurrentVelocity", "VelocityTracker")) return;
  int64_t units = 0;
  if (!call.AsInt64(0, "units", &units)) return;
  double max_vel = std::numeric_limits<float>::max();
  if (call.ArgCount() >= 2 && !call.IsNullOrUndefined(1)) {
    if (!call.AsDouble(1, "maxVelocity", &max_vel)) return;
  }
  JNIEnv* env = NacreCurrentEnv();
  jmethodID mid = env->GetMethodID(BridgeClass(env), "velocityTrackerComputeCurrentVelocity", "(JIF)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), static_cast<jint>(units),
                      static_cast<jfloat>(max_vel));
  NacreCheckJavaException(env, call);
}

void VelocityTracker_velocityGet(nacre::NativeCall& call, void* data) {
  const char* method = static_cast<const char*>(data);
  if (!NacreRequireSelf(call, method)) return;
  int64_t pointer_id = -1;
  if (call.ArgCount() >= 1 && !call.IsNullOrUndefined(0)) {
    if (!call.AsInt64(0, "id", &pointer_id)) return;
  }
  JNIEnv* env = NacreCurrentEnv();
  jmethodID mid = env->GetMethodID(BridgeClass(env), method, "(JI)F");
  jfloat res = env->CallFloatMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), static_cast<jint>(pointer_id));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnNumber(static_cast<double>(res));
}

// ---- ScaleGestureDetector ----

void ScaleGestureDetector_Ctor(nacre::NativeCall& call, void*) {
  void* act = nullptr;
  if (!call.AsNative(0, "Activity", false, "activity", &act)) return;
  JNIEnv* env = NacreCurrentEnv();
  jmethodID mid = env->GetMethodID(BridgeClass(env), "scaleGestureDetectorCreate",
                                   "(J)Lnacre/runtime/NacreScaleGestureDetector;");
  jobject obj = env->CallObjectMethod(NacreBridge(), mid, ObjId(act));
  if (NacreCheckJavaException(env, call) || !obj) return;
  call.BindSelf({NacreInternOwned(env, obj, act), "ScaleGestureDetector"});
  env->DeleteLocalRef(obj);
}

void ScaleGestureDetector_onTouchEventJson(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "onTouchEvent")) return;
  if (!RequireArgCount(call, 2, "onTouchEvent", "ScaleGestureDetector")) return;
  std::u16string type, json;
  if (!call.AsUtf16(0, &type) || !call.AsUtf16(1, &json)) return;
  JNIEnv* env = NacreCurrentEnv();
  jstring jtype = NacreToJString(env, type);
  jstring jjson = NacreToJString(env, json);
  jmethodID mid = env->GetMethodID(BridgeClass(env), "scaleGestureDetectorOnTouchEventJson",
                                   "(JLjava/lang/String;Ljava/lang/String;)Z");
  jboolean res = env->CallBooleanMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), jtype, jjson);
  env->DeleteLocalRef(jtype);
  env->DeleteLocalRef(jjson);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

struct BoolPropNames {
  const char* get;
  const char* set;
};

constexpr BoolPropNames kQuickScaleNames{"scaleGestureDetectorIsQuickScaleEnabled", "setScaleGestureDetectorIsQuickScaleEnabled"};
constexpr BoolPropNames kStylusScaleNames{"scaleGestureDetectorIsStylusScaleEnabled", "setScaleGestureDetectorIsStylusScaleEnabled"};

void SgdBoolGet(nacre::NativeCall& call, void* data) {
  const char* method = static_cast<const BoolPropNames*>(data)->get;
  if (!NacreRequireSelf(call, method)) return;
  JNIEnv* env = NacreCurrentEnv();
  jmethodID mid = env->GetMethodID(BridgeClass(env), method, "(J)Z");
  jboolean res = env->CallBooleanMethod(NacreBridge(), mid, ObjId(call.SelfPtr()));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void SgdBoolSet(nacre::NativeCall& call, void* data) {
  const char* method = static_cast<const BoolPropNames*>(data)->set;
  if (!NacreRequireSelf(call, method)) return;
  bool v = false;
  if (!call.AsBool(0, &v)) return;
  JNIEnv* env = NacreCurrentEnv();
  jmethodID mid = env->GetMethodID(BridgeClass(env), method, "(JZ)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), v ? JNI_TRUE : JNI_FALSE);
  NacreCheckJavaException(env, call);
}

constexpr BoolPropNames kInProgressNames{"scaleGestureDetectorIsInProgress", nullptr};

void SgdFloatGet(nacre::NativeCall& call, void* data) {
  const char* method = static_cast<const char*>(data);
  if (!NacreRequireSelf(call, method)) return;
  JNIEnv* env = NacreCurrentEnv();
  jmethodID mid = env->GetMethodID(BridgeClass(env), method, "(J)F");
  jfloat res = env->CallFloatMethod(NacreBridge(), mid, ObjId(call.SelfPtr()));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnNumber(static_cast<double>(res));
}

void SgdLongGet(nacre::NativeCall& call, void* data) {
  const char* method = static_cast<const char*>(data);
  if (!NacreRequireSelf(call, method)) return;
  JNIEnv* env = NacreCurrentEnv();
  jmethodID mid = env->GetMethodID(BridgeClass(env), method, "(J)J");
  jlong res = env->CallLongMethod(NacreBridge(), mid, ObjId(call.SelfPtr()));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnNumber(static_cast<double>(res));
}

}  // namespace

void RegisterGestureHelpers(nacre::Engine* engine, int) {
  nacre::NativeClassDef vt;
  vt.name = "VelocityTracker";
  vt.constructable = false;
  vt.unconstructable_hint = "Illegal constructor: use VelocityTracker.obtain()";
  vt.static_methods = {
      {"obtain", VelocityTracker_obtain, nullptr},
  };
  vt.methods = {
      {"recycle", VelocityTracker_recycle, nullptr},
      {"_addMovementJson", VelocityTracker_addMovementJson, nullptr},
      {"computeCurrentVelocity", VelocityTracker_computeCurrentVelocity, nullptr},
      {"getXVelocity", VelocityTracker_velocityGet, const_cast<char*>("velocityTrackerGetXVelocity")},
      {"getYVelocity", VelocityTracker_velocityGet, const_cast<char*>("velocityTrackerGetYVelocity")},
  };
  engine->RegisterClass(std::move(vt));

  nacre::NativeClassDef sgd;
  sgd.name = "ScaleGestureDetector";
  sgd.super_name = "EventTarget";
  sgd.constructable = true;
  sgd.ctor = ScaleGestureDetector_Ctor;
  sgd.properties = {
      {"isInProgress", SgdBoolGet, nullptr, const_cast<BoolPropNames*>(&kInProgressNames)},
      {"isQuickScaleEnabled", SgdBoolGet, SgdBoolSet, const_cast<BoolPropNames*>(&kQuickScaleNames)},
      {"isStylusScaleEnabled", SgdBoolGet, SgdBoolSet, const_cast<BoolPropNames*>(&kStylusScaleNames)},
      {"scaleFactor", SgdFloatGet, nullptr, const_cast<char*>("scaleGestureDetectorScaleFactor")},
      {"focusX", SgdFloatGet, nullptr, const_cast<char*>("scaleGestureDetectorFocusX")},
      {"focusY", SgdFloatGet, nullptr, const_cast<char*>("scaleGestureDetectorFocusY")},
      {"currentSpan", SgdFloatGet, nullptr, const_cast<char*>("scaleGestureDetectorCurrentSpan")},
      {"currentSpanX", SgdFloatGet, nullptr, const_cast<char*>("scaleGestureDetectorCurrentSpanX")},
      {"currentSpanY", SgdFloatGet, nullptr, const_cast<char*>("scaleGestureDetectorCurrentSpanY")},
      {"previousSpan", SgdFloatGet, nullptr, const_cast<char*>("scaleGestureDetectorPreviousSpan")},
      {"previousSpanX", SgdFloatGet, nullptr, const_cast<char*>("scaleGestureDetectorPreviousSpanX")},
      {"previousSpanY", SgdFloatGet, nullptr, const_cast<char*>("scaleGestureDetectorPreviousSpanY")},
      {"eventTime", SgdLongGet, nullptr, const_cast<char*>("scaleGestureDetectorEventTime")},
      {"timeDelta", SgdLongGet, nullptr, const_cast<char*>("scaleGestureDetectorTimeDelta")},
  };
  sgd.methods = {
      {"_onTouchEventJson", ScaleGestureDetector_onTouchEventJson, nullptr},
  };
  engine->RegisterClass(std::move(sgd));
}
