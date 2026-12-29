// Native C++ V8 bindings for AImageDecoder, AnimatedImageDrawable, Bitmap pixel helpers, and ImageView.cropToPadding.
#include "NacreImageHelpers.h"

#include <cmath>
#include <cstdint>
#include <limits>
#include <string>

#include "NacreAndroidBinding.h"

namespace {

jlong ObjId(void* ptr) {
  return static_cast<jlong>(reinterpret_cast<intptr_t>(ptr));
}

// ---- AnimatedImageDrawable ----

void AnimatedImageDrawable_isRunning_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "isRunning");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/drawable/AnimatedImageDrawable");
  static jmethodID mid = env->GetMethodID(cls, "isRunning", "()Z");
  jboolean res = env->CallBooleanMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void AnimatedImageDrawable_repeatCount_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "repeatCount");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/drawable/AnimatedImageDrawable");
  static jmethodID mid = env->GetMethodID(cls, "getRepeatCount", "()I");
  jint res = env->CallIntMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  if (res == -1) {
    call.ReturnString("infinite");
  } else {
    call.ReturnInt(static_cast<int64_t>(res));
  }
}

void AnimatedImageDrawable_repeatCount_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "repeatCount");
  if (!self) return;
  if (call.ArgCount() < 1) {
    call.ThrowTypeError("repeatCount: expected a value");
    return;
  }
  jint count = -1;
  nacre::JsValue v = call.Arg(0);
  if (call.IsStringValue(v)) {
    std::u16string s;
    if (!call.AsUtf16Value(v, &s)) return;
    if (s != u"infinite") {
      call.ThrowTypeError("repeatCount has invalid string value; expected 'infinite' or a non-negative integer");
      return;
    }
    count = -1;
  } else if (call.IsNumberValue(v)) {
    double d = 0.0;
    if (!call.AsDoubleValue(v, "repeatCount", &d)) return;
    if (!std::isfinite(d) || std::floor(d) != d) {
      call.ThrowTypeError("repeatCount must be a non-negative integer or 'infinite'");
      return;
    }
    if (d < 0.0) {
      call.ThrowError("RangeError", "repeatCount must be non-negative or 'infinite'");
      return;
    }
    if (d > static_cast<double>(std::numeric_limits<int32_t>::max())) {
      call.ThrowError("RangeError", "repeatCount is out of range");
      return;
    }
    count = static_cast<jint>(d);
  } else {
    call.ThrowTypeError("repeatCount must be a non-negative integer or 'infinite'");
    return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/drawable/AnimatedImageDrawable");
  static jmethodID mid = env->GetMethodID(cls, "setRepeatCount", "(I)V");
  env->CallVoidMethod(self, mid, count);
  NacreCheckJavaException(env, call);
}

void AnimatedImageDrawable_start(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "start");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/drawable/AnimatedImageDrawable");
  static jmethodID mid = env->GetMethodID(cls, "start", "()V");
  env->CallVoidMethod(self, mid);
  NacreCheckJavaException(env, call);
}

void AnimatedImageDrawable_stop(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "stop");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/drawable/AnimatedImageDrawable");
  static jmethodID mid = env->GetMethodID(cls, "stop", "()V");
  env->CallVoidMethod(self, mid);
  NacreCheckJavaException(env, call);
}

void AnimatedImageDrawable_subscribeRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "_subscribe")) return;
  std::u16string type;
  bool on = false;
  if (!call.AsUtf16(0, &type) || !call.AsBool(1, &on)) return;
  int cb_id = 0;
  if (call.ArgCount() >= 3 && !call.IsNullOrUndefined(2)) {
    if (!call.AsCallback(2, false, &cb_id)) return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "animatedSubscribe", "(JLjava/lang/String;ZI)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), NacreToJString(env, type),
                      on ? JNI_TRUE : JNI_FALSE, static_cast<jint>(cb_id));
  NacreCheckJavaException(env, call);
}

// ---- AImageDecoder static ----

void AImageDecoder_isMimeTypeSupported(nacre::NativeCall& call, void*) {
  if (call.ArgCount() < 1) {
    call.ThrowTypeError("isMimeTypeSupported: 1 argument required, but only 0 present");
    return;
  }
  if (!call.IsStringValue(call.Arg(0))) {
    call.ThrowTypeError("isMimeTypeSupported: mimeType must be a string");
    return;
  }
  std::u16string mime;
  if (!call.AsUtf16(0, &mime)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/ImageDecoder");
  static jmethodID mid = env->GetStaticMethodID(cls, "isMimeTypeSupported", "(Ljava/lang/String;)Z");
  jboolean res = env->CallStaticBooleanMethod(cls, mid, NacreToJString(env, mime));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

// ---- Bitmap extensions ----

void Bitmap_isPremultiplied_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "isPremultiplied");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/Bitmap");
  static jmethodID mid = env->GetMethodID(cls, "isPremultiplied", "()Z");
  jboolean res = env->CallBooleanMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void Bitmap_ptrRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "_ptr")) return;
  call.ReturnNumber(static_cast<double>(ObjId(call.SelfPtr())));
}

// ---- ImageView extensions ----

void ImageView_cropToPadding_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "cropToPadding");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/widget/ImageView");
  static jmethodID mid = env->GetMethodID(cls, "getCropToPadding", "()Z");
  jboolean res = env->CallBooleanMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void ImageView_cropToPadding_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "cropToPadding");
  if (!self) return;
  bool val = false;
  if (!call.AsBool(0, &val)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/widget/ImageView");
  static jmethodID mid = env->GetMethodID(cls, "setCropToPadding", "(Z)V");
  env->CallVoidMethod(self, mid, val ? JNI_TRUE : JNI_FALSE);
  NacreCheckJavaException(env, call);
}

}  // namespace

void RegisterImageHelpers(nacre::Engine* engine, int) {
  nacre::NativeClassDef anim_def;
  anim_def.name = "AnimatedImageDrawable";
  anim_def.super_name = "Drawable";
  anim_def.constructable = false;
  anim_def.unconstructable_hint = "AnimatedImageDrawable cannot be constructed directly; use AImageDecoder.decodeDrawable";
  anim_def.properties = {
      {"isRunning", AnimatedImageDrawable_isRunning_Get, nullptr, nullptr},
      {"repeatCount", AnimatedImageDrawable_repeatCount_Get, AnimatedImageDrawable_repeatCount_Set, nullptr},
  };
  anim_def.methods = {
      {"start", AnimatedImageDrawable_start, nullptr},
      {"stop", AnimatedImageDrawable_stop, nullptr},
      {"_subscribe", AnimatedImageDrawable_subscribeRaw, nullptr},
  };
  engine->RegisterClass(std::move(anim_def));

  nacre::NativeClassDef decoder_def;
  decoder_def.name = "AImageDecoder";
  decoder_def.super_name = nullptr;
  decoder_def.constructable = false;
  decoder_def.unconstructable_hint = "AImageDecoder cannot be constructed";
  decoder_def.static_methods = {
      {"isMimeTypeSupported", AImageDecoder_isMimeTypeSupported, nullptr},
  };
  engine->RegisterClass(std::move(decoder_def));

  engine->ExtendClass("Bitmap", {
      {"isPremultiplied", Bitmap_isPremultiplied_Get, nullptr, nullptr},
  }, {
      {"_ptr", Bitmap_ptrRaw, nullptr},
  });

  engine->ExtendClass("ImageView", {
      {"cropToPadding", ImageView_cropToPadding_Get, ImageView_cropToPadding_Set, nullptr},
  }, {});
}
