// Native C++ V8 bindings for Typeface, View.textAlignment, TextView/EditText extended
// layout and styling APIs, and SpannableStringBuilder / 9 span classes.
#include "NacreTextHelpers.h"

#include <cmath>
#include <cstdint>
#include <string>
#include <vector>

#include "NacreAndroidBinding.h"

namespace {

jlong ObjId(void* ptr) {
  return static_cast<jlong>(reinterpret_cast<intptr_t>(ptr));
}

const char* ResolveWrapClass(JNIEnv* env, void* ptr, const char* fallback) {
  static thread_local std::string buf;
  buf = NacreClassName(env, ptr);
  return buf.empty() ? fallback : buf.c_str();
}

// ---- Table specs for TextView / EditText uniform members ----

struct PropSpec {
  const char* prop;
  const char* getter;
  const char* setter;
  const char* jni_class;
};

constexpr PropSpec kTvIntProps[] = {
    {"minLines", "getMinLines", "setMinLines", "android/widget/TextView"},
    {"minEms", "getMinEms", "setMinEms", "android/widget/TextView"},
    {"maxEms", "getMaxEms", "setMaxEms", "android/widget/TextView"},
    {"minWidth", "getMinWidth", "setMinWidth", "android/widget/TextView"},
    {"maxWidth", "getMaxWidth", "setMaxWidth", "android/widget/TextView"},
    {"marqueeRepeatLimit", "getMarqueeRepeatLimit", "setMarqueeRepeatLimit", "android/widget/TextView"},
    {"autoLinkMask", "getAutoLinkMask", "setAutoLinkMask", "android/widget/TextView"},
};

constexpr PropSpec kTvBoolProps[] = {
    {"isElegantTextHeight", "isElegantTextHeight", "setElegantTextHeight", "android/widget/TextView"},
    {"isFallbackLineSpacing", "isFallbackLineSpacing", "setFallbackLineSpacing", "android/widget/TextView"},
    {"linksClickable", "getLinksClickable", "setLinksClickable", "android/widget/TextView"},
    {"isCursorVisible", "isCursorVisible", "setCursorVisible", "android/widget/TextView"},
    {"showSoftInputOnFocus", "getShowSoftInputOnFocus", "setShowSoftInputOnFocus", "android/widget/TextView"},
};

constexpr PropSpec kTvDrawableProps[] = {
    {"textCursorDrawable", "getTextCursorDrawable", "setTextCursorDrawable", "android/widget/TextView"},
    {"textSelectHandle", "getTextSelectHandle", "setTextSelectHandle", "android/widget/TextView"},
    {"textSelectHandleLeft", "getTextSelectHandleLeft", "setTextSelectHandleLeft", "android/widget/TextView"},
    {"textSelectHandleRight", "getTextSelectHandleRight", "setTextSelectHandleRight", "android/widget/TextView"},
};

void TvIntGet(nacre::NativeCall& call, void* data) {
  auto* spec = static_cast<const PropSpec*>(data);
  jobject self = NacreRequireSelf(call, spec->prop);
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  jclass cls = NacreFindGlobalClass(env, spec->jni_class);
  jmethodID mid = env->GetMethodID(cls, spec->getter, "()I");
  jint res = env->CallIntMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnInt(static_cast<int64_t>(res));
}

void TvIntSet(nacre::NativeCall& call, void* data) {
  auto* spec = static_cast<const PropSpec*>(data);
  jobject self = NacreRequireSelf(call, spec->prop);
  if (!self) return;
  int64_t v = 0;
  if (!call.AsInt64(0, spec->prop, &v)) return;
  JNIEnv* env = NacreCurrentEnv();
  jclass cls = NacreFindGlobalClass(env, spec->jni_class);
  jmethodID mid = env->GetMethodID(cls, spec->setter, "(I)V");
  env->CallVoidMethod(self, mid, static_cast<jint>(v));
  NacreCheckJavaException(env, call);
}

void TvBoolGet(nacre::NativeCall& call, void* data) {
  auto* spec = static_cast<const PropSpec*>(data);
  jobject self = NacreRequireSelf(call, spec->prop);
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  jclass cls = NacreFindGlobalClass(env, spec->jni_class);
  jmethodID mid = env->GetMethodID(cls, spec->getter, "()Z");
  jboolean res = env->CallBooleanMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void TvBoolSet(nacre::NativeCall& call, void* data) {
  auto* spec = static_cast<const PropSpec*>(data);
  jobject self = NacreRequireSelf(call, spec->prop);
  if (!self) return;
  bool v = false;
  if (!call.AsBool(0, &v)) return;
  JNIEnv* env = NacreCurrentEnv();
  jclass cls = NacreFindGlobalClass(env, spec->jni_class);
  jmethodID mid = env->GetMethodID(cls, spec->setter, "(Z)V");
  env->CallVoidMethod(self, mid, v ? JNI_TRUE : JNI_FALSE);
  NacreCheckJavaException(env, call);
}

void Tv_selectAllOnFocus_Get(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "selectAllOnFocus")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "textViewGetSelectAllOnFocus", "(J)Z");
  jboolean res = env->CallBooleanMethod(NacreBridge(), mid, ObjId(call.SelfPtr()));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void Tv_selectAllOnFocus_Set(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "selectAllOnFocus")) return;
  bool v = false;
  if (!call.AsBool(0, &v)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "textViewSetSelectAllOnFocus", "(JZ)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), v ? JNI_TRUE : JNI_FALSE);
  NacreCheckJavaException(env, call);
}

void TvDrawableGet(nacre::NativeCall& call, void* data) {
  auto* spec = static_cast<const PropSpec*>(data);
  jobject self = NacreRequireSelf(call, spec->prop);
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  jclass cls = NacreFindGlobalClass(env, spec->jni_class);
  jmethodID mid = env->GetMethodID(cls, spec->getter, "()Landroid/graphics/drawable/Drawable;");
  jobject res = env->CallObjectMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  if (!res) {
    call.ReturnNull();
    return;
  }
  void* ptr = NacreIntern(env, res);
  call.ReturnNative({ptr, ResolveWrapClass(env, ptr, "Drawable")});
}

void TvDrawableSet(nacre::NativeCall& call, void* data) {
  auto* spec = static_cast<const PropSpec*>(data);
  jobject self = NacreRequireSelf(call, spec->prop);
  if (!self) return;
  void* dr_ptr = nullptr;
  if (call.ArgCount() >= 1 && !call.IsNullOrUndefined(0)) {
    if (!call.AsNative(0, "Drawable", false, spec->prop, &dr_ptr)) return;
  }
  JNIEnv* env = NacreCurrentEnv();
  jclass cls = NacreFindGlobalClass(env, spec->jni_class);
  jmethodID mid = env->GetMethodID(cls, spec->setter, "(Landroid/graphics/drawable/Drawable;)V");
  env->CallVoidMethod(self, mid, dr_ptr ? NacreObject(env, dr_ptr) : nullptr);
  NacreCheckJavaException(env, call);
}

// ---- Typeface ----

void Typeface_static_const(nacre::NativeCall& call, void* data) {
  const char* field = static_cast<const char*>(data);
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/Typeface");
  jfieldID fid = env->GetStaticFieldID(cls, field, "Landroid/graphics/Typeface;");
  jobject obj = env->GetStaticObjectField(cls, fid);
  if (NacreCheckJavaException(env, call)) return;
  if (!obj) {
    call.ReturnNull();
    return;
  }
  call.ReturnNative({NacreIntern(env, obj), "Typeface"});
}

void Typeface_create(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  jstring family_str = nullptr;
  void* family_ptr = nullptr;
  if (call.ArgCount() >= 1 && !call.IsNullOrUndefined(0)) {
    nacre::JsValue arg0 = call.Arg(0);
    if (call.IsStringValue(arg0)) {
      std::u16string s;
      if (!call.AsUtf16Value(arg0, &s)) return;
      family_str = NacreToJString(env, s);
    } else if (!call.AsNativeValue(arg0, "Typeface", false, "family", &family_ptr)) {
      return;
    }
  }
  bool has_weight = false;
  int64_t weight = 400;
  bool has_italic = false;
  bool italic = false;
  if (call.ArgCount() >= 2 && !call.IsNullOrUndefined(1)) {
    if (!call.IsObjectValue(call.Arg(1))) {
      call.ThrowTypeError("Typeface.create: options must be an object");
      return;
    }
    if (call.HasField(1, "weight")) {
      double w = 0.0;
      if (!call.ReadDoubleField(call.Arg(1), "weight", "weight", &w)) return;
      if (!std::isfinite(w) || std::floor(w) != w) {
        call.ThrowTypeError("Typeface.create: weight must be an integer");
        return;
      }
      has_weight = true;
      weight = static_cast<int64_t>(w);
    }
    if (call.HasField(1, "italic")) {
      has_italic = true;
      if (!call.ReadBoolField(call.Arg(1), "italic", false, &italic)) return;
    }
  }
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(
      cls, "typefaceCreate", "(Ljava/lang/String;JIZZZ)Landroid/graphics/Typeface;");
  jobject res = env->CallObjectMethod(
      NacreBridge(), mid, family_str, ObjId(family_ptr),
      static_cast<jint>(weight), italic ? JNI_TRUE : JNI_FALSE,
      has_weight ? JNI_TRUE : JNI_FALSE, has_italic ? JNI_TRUE : JNI_FALSE);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnNative({NacreIntern(env, res), "Typeface"});
}

void Typeface_fromAsset(nacre::NativeCall& call, void*) {
  std::u16string path;
  if (!call.AsUtf16(0, &path)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "typefaceFromAsset", "(Ljava/lang/String;)Landroid/graphics/Typeface;");
  jobject res = env->CallObjectMethod(NacreBridge(), mid, NacreToJString(env, path));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnNative({NacreIntern(env, res), "Typeface"});
}

void Typeface_fromFile(nacre::NativeCall& call, void*) {
  std::u16string path;
  if (!call.AsUtf16(0, &path)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "typefaceFromFile", "(Ljava/lang/String;)Landroid/graphics/Typeface;");
  jobject res = env->CallObjectMethod(NacreBridge(), mid, NacreToJString(env, path));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnNative({NacreIntern(env, res), "Typeface"});
}

void Typeface_weight_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "weight");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/Typeface");
  static jmethodID mid = env->GetMethodID(cls, "getWeight", "()I");
  call.ReturnInt(static_cast<int64_t>(env->CallIntMethod(self, mid)));
}

void Typeface_isItalic_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "isItalic");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/Typeface");
  static jmethodID mid = env->GetMethodID(cls, "isItalic", "()Z");
  call.ReturnBool(env->CallBooleanMethod(self, mid) == JNI_TRUE);
}

// ---- View.textAlignment ----

void View_textAlignment_Get(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "textAlignment")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "viewGetTextAlignment", "(J)Ljava/lang/String;");
  auto res = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr())));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnUtf16(res ? NacreFromCharSequence(env, res) : u"inherit");
}

void View_textAlignment_Set(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "textAlignment")) return;
  std::u16string name;
  if (!call.AsUtf16(0, &name)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "viewSetTextAlignment", "(JLjava/lang/String;)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), NacreToJString(env, name));
  NacreCheckJavaException(env, call);
}

// ---- TextView extensions ----

constexpr const char* kTvClass = "android/widget/TextView";

void Tv_typeface_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "typeface");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kTvClass);
  static jmethodID mid = env->GetMethodID(cls, "getTypeface", "()Landroid/graphics/Typeface;");
  jobject res = env->CallObjectMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  if (!res) { call.ReturnNull(); return; }
  call.ReturnNative({NacreIntern(env, res), "Typeface"});
}

void Tv_typeface_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "typeface");
  if (!self) return;
  void* tf_ptr = nullptr;
  if (call.ArgCount() >= 1 && !call.IsNullOrUndefined(0)) {
    if (!call.AsNative(0, "Typeface", false, "typeface", &tf_ptr)) return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kTvClass);
  static jmethodID mid = env->GetMethodID(cls, "setTypeface", "(Landroid/graphics/Typeface;)V");
  env->CallVoidMethod(self, mid, tf_ptr ? NacreObject(env, tf_ptr) : nullptr);
  NacreCheckJavaException(env, call);
}

void Tv_fontSettings_Get(nacre::NativeCall& call, void* data) {
  const char* method = static_cast<const char*>(data);
  jobject self = NacreRequireSelf(call, method);
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kTvClass);
  jmethodID mid = env->GetMethodID(cls, method, "()Ljava/lang/String;");
  auto res = static_cast<jstring>(env->CallObjectMethod(self, mid));
  if (NacreCheckJavaException(env, call)) return;
  if (!res) { call.ReturnNull(); return; }
  call.ReturnUtf16(NacreFromCharSequence(env, res));
}

void Tv_fontVariationSettings_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "fontVariationSettings");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  jstring val = nullptr;
  if (call.ArgCount() >= 1 && !call.IsNullOrUndefined(0)) {
    std::u16string s;
    if (!call.AsUtf16(0, &s)) return;
    val = NacreToJString(env, s);
  }
  static jclass cls = NacreFindGlobalClass(env, kTvClass);
  static jmethodID mid = env->GetMethodID(cls, "setFontVariationSettings", "(Ljava/lang/String;)Z");
  env->CallBooleanMethod(self, mid, val);
  NacreCheckJavaException(env, call);
}

void Tv_fontFeatureSettings_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "fontFeatureSettings");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  jstring val = nullptr;
  if (call.ArgCount() >= 1 && !call.IsNullOrUndefined(0)) {
    std::u16string s;
    if (!call.AsUtf16(0, &s)) return;
    val = NacreToJString(env, s);
  }
  static jclass cls = NacreFindGlobalClass(env, kTvClass);
  static jmethodID mid = env->GetMethodID(cls, "setFontFeatureSettings", "(Ljava/lang/String;)V");
  env->CallVoidMethod(self, mid, val);
  NacreCheckJavaException(env, call);
}

void Tv_textSize_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "textSize");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kTvClass);
  static jmethodID mid = env->GetMethodID(cls, "getTextSize", "()F");
  call.ReturnNumber(static_cast<double>(env->CallFloatMethod(self, mid)));
}

void Tv_textSize_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "textSize");
  if (!self) return;
  double v = 0.0;
  if (!call.AsDouble(0, "textSize", &v)) return;
  if (!std::isfinite(v) || v < 0.0) {
    call.ThrowError("RangeError", "textSize must be non-negative");
    return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kTvClass);
  static jmethodID mid = env->GetMethodID(cls, "setTextSize", "(IF)V");
  env->CallVoidMethod(self, mid, static_cast<jint>(0), static_cast<jfloat>(v));
  NacreCheckJavaException(env, call);
}

void Tv_letterSpacing_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "letterSpacing");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kTvClass);
  static jmethodID mid = env->GetMethodID(cls, "getLetterSpacing", "()F");
  call.ReturnNumber(static_cast<double>(env->CallFloatMethod(self, mid)));
}

void Tv_letterSpacing_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "letterSpacing");
  if (!self) return;
  double v = 0.0;
  if (!call.AsDouble(0, "letterSpacing", &v)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kTvClass);
  static jmethodID mid = env->GetMethodID(cls, "setLetterSpacing", "(F)V");
  env->CallVoidMethod(self, mid, static_cast<jfloat>(v));
  NacreCheckJavaException(env, call);
}

void Tv_lineHeight_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "lineHeight");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kTvClass);
  static jmethodID mid = env->GetMethodID(cls, "getLineHeight", "()I");
  call.ReturnInt(static_cast<int64_t>(env->CallIntMethod(self, mid)));
}

void Tv_lineHeight_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "lineHeight");
  if (!self) return;
  int64_t v = 0;
  if (!call.AsInt64(0, "lineHeight", &v)) return;
  if (v < 0) {
    call.ThrowError("RangeError", "lineHeight must be non-negative");
    return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kTvClass);
  static jmethodID mid = env->GetMethodID(cls, "setLineHeight", "(I)V");
  env->CallVoidMethod(self, mid, static_cast<jint>(v));
  NacreCheckJavaException(env, call);
}

void Tv_setLineSpacing(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "setLineSpacing");
  if (!self) return;
  double add = 0.0, mult = 1.0;
  if (!call.AsDouble(0, "add", &add) || !call.AsDouble(1, "mult", &mult)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kTvClass);
  static jmethodID mid = env->GetMethodID(cls, "setLineSpacing", "(FF)V");
  env->CallVoidMethod(self, mid, static_cast<jfloat>(add), static_cast<jfloat>(mult));
  NacreCheckJavaException(env, call);
}

void Tv_setEms(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "setEms");
  if (!self) return;
  int64_t ems = 0;
  if (!call.AsInt64(0, "ems", &ems)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kTvClass);
  static jmethodID mid = env->GetMethodID(cls, "setEms", "(I)V");
  env->CallVoidMethod(self, mid, static_cast<jint>(ems));
  NacreCheckJavaException(env, call);
}

void Tv_textColor_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "textColor");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kTvClass);
  static jmethodID mid = env->GetMethodID(cls, "getCurrentTextColor", "()I");
  call.ReturnInt(static_cast<int64_t>(env->CallIntMethod(self, mid)));
}

void Tv_textColor_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "textColor");
  if (!self) return;
  int64_t c = 0;
  if (!call.AsInt64(0, "textColor", &c)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kTvClass);
  static jmethodID mid = env->GetMethodID(cls, "setTextColor", "(I)V");
  env->CallVoidMethod(self, mid, static_cast<jint>(c));
  NacreCheckJavaException(env, call);
}

void Tv_hintTextColor_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "hintTextColor");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kTvClass);
  static jmethodID mid = env->GetMethodID(cls, "getCurrentHintTextColor", "()I");
  call.ReturnInt(static_cast<int64_t>(env->CallIntMethod(self, mid)));
}

void Tv_hintTextColor_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "hintTextColor");
  if (!self) return;
  int64_t c = 0;
  if (!call.AsInt64(0, "hintTextColor", &c)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kTvClass);
  static jmethodID mid = env->GetMethodID(cls, "setHintTextColor", "(I)V");
  env->CallVoidMethod(self, mid, static_cast<jint>(c));
  NacreCheckJavaException(env, call);
}

void Tv_linkTextColor_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "linkTextColor");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kTvClass);
  static jmethodID mid = env->GetMethodID(cls, "getLinkTextColors", "()Landroid/content/res/ColorStateList;");
  jobject csl = env->CallObjectMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  if (!csl) { call.ReturnInt(0); return; }
  static jclass csl_cls = NacreFindGlobalClass(env, "android/content/res/ColorStateList");
  static jmethodID def_mid = env->GetMethodID(csl_cls, "getDefaultColor", "()I");
  call.ReturnInt(static_cast<int64_t>(env->CallIntMethod(csl, def_mid)));
}

void Tv_linkTextColor_Set(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "linkTextColor")) return;
  int64_t c = 0;
  if (!call.AsInt64(0, "linkTextColor", &c)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "textViewSetLinkTextColor", "(JI)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), static_cast<jint>(c));
  NacreCheckJavaException(env, call);
}

void Tv_textShadow_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "textShadow");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kTvClass);
  static jmethodID r_mid = env->GetMethodID(cls, "getShadowRadius", "()F");
  static jmethodID dx_mid = env->GetMethodID(cls, "getShadowDx", "()F");
  static jmethodID dy_mid = env->GetMethodID(cls, "getShadowDy", "()F");
  static jmethodID c_mid = env->GetMethodID(cls, "getShadowColor", "()I");
  jfloat r = env->CallFloatMethod(self, r_mid);
  jfloat dx = env->CallFloatMethod(self, dx_mid);
  jfloat dy = env->CallFloatMethod(self, dy_mid);
  jint c = env->CallIntMethod(self, c_mid);
  std::string json = "{\"radius\":" + std::to_string(r) +
                     ",\"dx\":" + std::to_string(dx) +
                     ",\"dy\":" + std::to_string(dy) +
                     ",\"color\":" + std::to_string(c) + "}";
  call.ReturnJson(json);
}

void Tv_setShadowLayer(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "setShadowLayer");
  if (!self) return;
  double r = 0, dx = 0, dy = 0;
  int64_t c = 0;
  if (!call.AsDouble(0, "radius", &r) || !call.AsDouble(1, "dx", &dx) ||
      !call.AsDouble(2, "dy", &dy) || !call.AsInt64(3, "color", &c)) return;
  if (!std::isfinite(r) || r < 0.0) {
    call.ThrowError("RangeError", "setShadowLayer: radius must be non-negative");
    return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kTvClass);
  static jmethodID mid = env->GetMethodID(cls, "setShadowLayer", "(FFFI)V");
  env->CallVoidMethod(self, mid, static_cast<jfloat>(r), static_cast<jfloat>(dx),
                      static_cast<jfloat>(dy), static_cast<jint>(c));
  NacreCheckJavaException(env, call);
}

void Tv_clearShadowLayer(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "clearShadowLayer");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kTvClass);
  static jmethodID mid = env->GetMethodID(cls, "setShadowLayer", "(FFFI)V");
  env->CallVoidMethod(self, mid, 0.0f, 0.0f, 0.0f, 0);
  NacreCheckJavaException(env, call);
}

void Tv_autoSize_Get(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "autoSize")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "textViewGetAutoSizeJson", "(J)Ljava/lang/String;");
  auto res = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr())));
  if (NacreCheckJavaException(env, call)) return;
  std::u16string json16 = res ? NacreFromCharSequence(env, res) : u"null";
  std::string json(json16.begin(), json16.end());
  call.ReturnJson(json);
}

void Tv_autoSize_SetRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "_setAutoSizeJson")) return;
  std::u16string json;
  if (!call.AsUtf16(0, &json)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "textViewSetAutoSizeJson", "(JLjava/lang/String;)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), NacreToJString(env, json));
  NacreCheckJavaException(env, call);
}

void Tv_enumGet(nacre::NativeCall& call, void* data) {
  const char* prop = static_cast<const char*>(data);
  if (!NacreRequireSelf(call, prop)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "textViewGetEnum", "(JLjava/lang/String;)Ljava/lang/String;");
  jstring jprop = env->NewStringUTF(prop);
  auto res = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), jprop));
  env->DeleteLocalRef(jprop);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnUtf16(res ? NacreFromCharSequence(env, res) : u"none");
}

void Tv_enumSet(nacre::NativeCall& call, void* data) {
  const char* prop = static_cast<const char*>(data);
  if (!NacreRequireSelf(call, prop)) return;
  std::u16string val;
  if (!call.AsUtf16(0, &val)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "textViewSetEnum", "(JLjava/lang/String;Ljava/lang/String;)V");
  jstring jprop = env->NewStringUTF(prop);
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), jprop, NacreToJString(env, val));
  env->DeleteLocalRef(jprop);
  NacreCheckJavaException(env, call);
}

void Tv_textLocales_Get(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "textLocales")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "textViewGetTextLocalesJson", "(J)Ljava/lang/String;");
  auto res = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr())));
  if (NacreCheckJavaException(env, call)) return;
  std::u16string j16 = res ? NacreFromCharSequence(env, res) : u"null";
  call.ReturnJson(std::string(j16.begin(), j16.end()));
}

void Tv_textLocales_SetRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "_setTextLocalesJson")) return;
  std::u16string json;
  if (!call.AsUtf16(0, &json)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "textViewSetTextLocalesJson", "(JLjava/lang/String;)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), NacreToJString(env, json));
  NacreCheckJavaException(env, call);
}

void Tv_textScaleX_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "textScaleX");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kTvClass);
  static jmethodID mid = env->GetMethodID(cls, "getTextScaleX", "()F");
  call.ReturnNumber(static_cast<double>(env->CallFloatMethod(self, mid)));
}

void Tv_textScaleX_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "textScaleX");
  if (!self) return;
  double v = 1.0;
  if (!call.AsDouble(0, "textScaleX", &v)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kTvClass);
  static jmethodID mid = env->GetMethodID(cls, "setTextScaleX", "(F)V");
  env->CallVoidMethod(self, mid, static_cast<jfloat>(v));
  NacreCheckJavaException(env, call);
}

void Tv_lineCount_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "lineCount");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kTvClass);
  static jmethodID mid = env->GetMethodID(cls, "getLineCount", "()I");
  call.ReturnInt(static_cast<int64_t>(env->CallIntMethod(self, mid)));
}

void Tv_baseline_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "baseline");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kTvClass);
  static jmethodID mid = env->GetMethodID(cls, "getBaseline", "()I");
  call.ReturnInt(static_cast<int64_t>(env->CallIntMethod(self, mid)));
}

void Tv_setSpannableText(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "setSpannableText")) return;
  void* ssb_ptr = nullptr;
  if (!call.AsNative(0, "SpannableStringBuilder", false, "text", &ssb_ptr)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "textViewSetSpannableText", "(JJ)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), ObjId(ssb_ptr));
  NacreCheckJavaException(env, call);
}

// ---- EditText extensions ----

void Et_maxLength_Get(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "maxLength")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "editTextReadMaxLength", "(J)I");
  jint res = env->CallIntMethod(NacreBridge(), mid, ObjId(call.SelfPtr()));
  if (NacreCheckJavaException(env, call)) return;
  if (res < 0) call.ReturnNull(); else call.ReturnInt(static_cast<int64_t>(res));
}

void Et_maxLength_Set(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "maxLength")) return;
  bool has_val = call.ArgCount() >= 1 && !call.IsNullOrUndefined(0);
  int64_t v = 0;
  if (has_val && !call.AsInt64(0, "maxLength", &v)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "editTextWriteMaxLength", "(JZI)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), has_val ? JNI_TRUE : JNI_FALSE, static_cast<jint>(v));
  NacreCheckJavaException(env, call);
}

void Et_selection_Get(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "selection")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "editTextGetSelectionJson", "(J)Ljava/lang/String;");
  auto res = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr())));
  if (NacreCheckJavaException(env, call)) return;
  std::u16string j16 = res ? NacreFromCharSequence(env, res) : u"{\"start\":0,\"end\":0}";
  call.ReturnJson(std::string(j16.begin(), j16.end()));
}

void Et_selection_SetRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "_setSelectionRange")) return;
  int64_t s = 0, e = 0;
  if (!call.AsInt64(0, "start", &s) || !call.AsInt64(1, "end", &e)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "editTextSetSelection", "(JII)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), static_cast<jint>(s), static_cast<jint>(e));
  NacreCheckJavaException(env, call);
}

void Et_imeHintLocales_Get(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "imeHintLocales")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "editTextGetImeHintLocalesJson", "(J)Ljava/lang/String;");
  auto res = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr())));
  if (NacreCheckJavaException(env, call)) return;
  std::u16string j16 = res ? NacreFromCharSequence(env, res) : u"null";
  call.ReturnJson(std::string(j16.begin(), j16.end()));
}

void Et_imeHintLocales_SetRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "_setImeHintLocalesJson")) return;
  std::u16string json;
  if (!call.AsUtf16(0, &json)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "editTextSetImeHintLocalesJson", "(JLjava/lang/String;)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), NacreToJString(env, json));
  NacreCheckJavaException(env, call);
}

// ---- 9 Span Classes ----

void ForegroundColorSpan_Ctor(nacre::NativeCall& call, void*) {
  int64_t color = 0;
  if (!call.AsInt64(0, "color", &color)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/text/style/ForegroundColorSpan");
  static jmethodID mid = env->GetMethodID(cls, "<init>", "(I)V");
  jobject obj = env->NewObject(cls, mid, static_cast<jint>(color));
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "ForegroundColorSpan"});
}

void ForegroundColorSpan_color_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "color");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/text/style/ForegroundColorSpan");
  static jmethodID mid = env->GetMethodID(cls, "getForegroundColor", "()I");
  call.ReturnInt(static_cast<int64_t>(env->CallIntMethod(self, mid)));
}

void BackgroundColorSpan_Ctor(nacre::NativeCall& call, void*) {
  int64_t color = 0;
  if (!call.AsInt64(0, "color", &color)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/text/style/BackgroundColorSpan");
  static jmethodID mid = env->GetMethodID(cls, "<init>", "(I)V");
  jobject obj = env->NewObject(cls, mid, static_cast<jint>(color));
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "BackgroundColorSpan"});
}

void BackgroundColorSpan_color_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "color");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/text/style/BackgroundColorSpan");
  static jmethodID mid = env->GetMethodID(cls, "getBackgroundColor", "()I");
  call.ReturnInt(static_cast<int64_t>(env->CallIntMethod(self, mid)));
}

void AbsoluteSizeSpan_Ctor(nacre::NativeCall& call, void*) {
  int64_t size = 0;
  if (!call.AsInt64(0, "size", &size)) return;
  if (size <= 0) {
    call.ThrowError("RangeError", "AbsoluteSizeSpan: size must be positive");
    return;
  }
  bool dip = false;
  if (call.ArgCount() >= 2 && !call.IsNullOrUndefined(1)) {
    if (!call.AsBool(1, &dip)) return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/text/style/AbsoluteSizeSpan");
  static jmethodID mid = env->GetMethodID(cls, "<init>", "(IZ)V");
  jobject obj = env->NewObject(cls, mid, static_cast<jint>(size), dip ? JNI_TRUE : JNI_FALSE);
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "AbsoluteSizeSpan"});
}

void AbsoluteSizeSpan_size_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "size");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/text/style/AbsoluteSizeSpan");
  static jmethodID mid = env->GetMethodID(cls, "getSize", "()I");
  call.ReturnInt(static_cast<int64_t>(env->CallIntMethod(self, mid)));
}

void AbsoluteSizeSpan_dip_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "dip");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/text/style/AbsoluteSizeSpan");
  static jmethodID mid = env->GetMethodID(cls, "getDip", "()Z");
  call.ReturnBool(env->CallBooleanMethod(self, mid) == JNI_TRUE);
}

void RelativeSizeSpan_Ctor(nacre::NativeCall& call, void*) {
  double prop = 1.0;
  if (!call.AsDouble(0, "proportion", &prop)) return;
  if (!std::isfinite(prop) || prop <= 0.0) {
    call.ThrowError("RangeError", "RelativeSizeSpan: proportion must be positive");
    return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/text/style/RelativeSizeSpan");
  static jmethodID mid = env->GetMethodID(cls, "<init>", "(F)V");
  jobject obj = env->NewObject(cls, mid, static_cast<jfloat>(prop));
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "RelativeSizeSpan"});
}

void RelativeSizeSpan_proportion_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "proportion");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/text/style/RelativeSizeSpan");
  static jmethodID mid = env->GetMethodID(cls, "getSizeChange", "()F");
  call.ReturnNumber(static_cast<double>(env->CallFloatMethod(self, mid)));
}

void StyleSpan_Ctor(nacre::NativeCall& call, void*) {
  std::string style;
  if (!call.AsString(0, &style)) return;
  jint code = 0;
  if (style == "normal") code = 0;
  else if (style == "bold") code = 1;
  else if (style == "italic") code = 2;
  else if (style == "boldItalic") code = 3;
  else {
    call.ThrowTypeError("StyleSpan has no value \"" + style + "\"; expected one of: normal / bold / italic / boldItalic");
    return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/text/style/StyleSpan");
  static jmethodID mid = env->GetMethodID(cls, "<init>", "(I)V");
  jobject obj = env->NewObject(cls, mid, code);
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "StyleSpan"});
}

void StyleSpan_style_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "style");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/text/style/StyleSpan");
  static jmethodID mid = env->GetMethodID(cls, "getStyle", "()I");
  jint code = env->CallIntMethod(self, mid);
  switch (code) {
    case 1: call.ReturnString("bold"); break;
    case 2: call.ReturnString("italic"); break;
    case 3: call.ReturnString("boldItalic"); break;
    default: call.ReturnString("normal"); break;
  }
}

void UnderlineSpan_Ctor(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/text/style/UnderlineSpan");
  static jmethodID mid = env->GetMethodID(cls, "<init>", "()V");
  jobject obj = env->NewObject(cls, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "UnderlineSpan"});
}

void StrikethroughSpan_Ctor(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/text/style/StrikethroughSpan");
  static jmethodID mid = env->GetMethodID(cls, "<init>", "()V");
  jobject obj = env->NewObject(cls, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "StrikethroughSpan"});
}

void TypefaceSpan_Ctor(nacre::NativeCall& call, void*) {
  void* tf_ptr = nullptr;
  if (!call.AsNative(0, "Typeface", false, "typeface", &tf_ptr)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/text/style/TypefaceSpan");
  static jmethodID mid = env->GetMethodID(cls, "<init>", "(Landroid/graphics/Typeface;)V");
  jobject obj = env->NewObject(cls, mid, NacreObject(env, tf_ptr));
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "TypefaceSpan"});
  call.Own("typeface", call.Arg(0));
}

void TypefaceSpan_typeface_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "typeface");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/text/style/TypefaceSpan");
  static jmethodID mid = env->GetMethodID(cls, "getTypeface", "()Landroid/graphics/Typeface;");
  jobject res = env->CallObjectMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  if (!res) { call.ReturnNull(); return; }
  call.ReturnNative({NacreIntern(env, res), "Typeface"});
}

void ClickableSpan_Ctor(nacre::NativeCall& call, void*) {
  bool has_color = false;
  int64_t color = 0;
  bool underline = true;
  if (call.ArgCount() >= 1 && !call.IsNullOrUndefined(0)) {
    if (!call.IsObjectValue(call.Arg(0))) {
      call.ThrowTypeError("ClickableSpan: options must be an object");
      return;
    }
    if (call.HasField(0, "color")) {
      double c = 0.0;
      if (!call.ReadDoubleField(call.Arg(0), "color", "color", &c)) return;
      has_color = true;
      color = static_cast<int64_t>(c);
    }
    if (call.HasField(0, "isUnderlineText")) {
      if (!call.ReadBoolField(call.Arg(0), "isUnderlineText", true, &underline)) return;
    }
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "clickableSpanCreate", "(ZIZ)Lnacre/runtime/NacreClickableSpan;");
  jobject obj = env->CallObjectMethod(
      NacreBridge(), mid, has_color ? JNI_TRUE : JNI_FALSE,
      static_cast<jint>(color), underline ? JNI_TRUE : JNI_FALSE);
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "ClickableSpan"});
}

void ClickableSpan_color_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "color");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NacreClickableSpan");
  static jmethodID mid = env->GetMethodID(cls, "getCustomColor", "()Ljava/lang/Integer;");
  jobject res = env->CallObjectMethod(self, mid);
  if (!res) { call.ReturnNull(); return; }
  static jclass int_cls = NacreFindGlobalClass(env, "java/lang/Integer");
  static jmethodID int_val = env->GetMethodID(int_cls, "intValue", "()I");
  call.ReturnInt(static_cast<int64_t>(env->CallIntMethod(res, int_val)));
}

void ClickableSpan_isUnderlineText_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "isUnderlineText");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NacreClickableSpan");
  static jmethodID mid = env->GetMethodID(cls, "isUnderlineText", "()Z");
  call.ReturnBool(env->CallBooleanMethod(self, mid) == JNI_TRUE);
}

// ---- SpannableStringBuilder ----

constexpr const char* kSsbClass = "android/text/SpannableStringBuilder";

void Ssb_Ctor(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  jstring init_text = nullptr;
  if (call.ArgCount() >= 1 && !call.IsNullOrUndefined(0)) {
    std::u16string s;
    if (!call.AsUtf16(0, &s)) return;
    init_text = NacreToJString(env, s);
  }
  static jclass cls = NacreFindGlobalClass(env, kSsbClass);
  jobject obj = nullptr;
  if (init_text) {
    static jmethodID mid = env->GetMethodID(cls, "<init>", "(Ljava/lang/CharSequence;)V");
    obj = env->NewObject(cls, mid, init_text);
  } else {
    static jmethodID mid = env->GetMethodID(cls, "<init>", "()V");
    obj = env->NewObject(cls, mid);
  }
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "SpannableStringBuilder"});
}

void Ssb_length_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "length");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kSsbClass);
  static jmethodID mid = env->GetMethodID(cls, "length", "()I");
  call.ReturnInt(static_cast<int64_t>(env->CallIntMethod(self, mid)));
}

void Ssb_toString(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "toString");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kSsbClass);
  static jmethodID mid = env->GetMethodID(cls, "toString", "()Ljava/lang/String;");
  auto s = static_cast<jstring>(env->CallObjectMethod(self, mid));
  call.ReturnUtf16(s ? NacreFromCharSequence(env, s) : u"");
}

void Ssb_appendRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "_appendRaw")) return;
  std::u16string text;
  if (!call.AsUtf16(0, &text)) return;
  std::vector<void*> span_ptrs;
  if (call.ArgCount() >= 2 && !call.IsNullOrUndefined(1)) {
    std::vector<nacre::JsValue> elems;
    bool is_null = false;
    if (!call.AsJsArray(1, "spans", true, &is_null, &elems)) return;
    span_ptrs.reserve(elems.size());
    for (const auto& el : elems) {
      void* p = call.RawNativePtr(el);
      if (!p) {
        call.ThrowTypeError("append: invalid TextSpan element");
        return;
      }
      span_ptrs.push_back(p);
    }
  }
  std::u16string flag = u"exclusiveExclusive";
  if (call.ArgCount() >= 3 && !call.IsNullOrUndefined(2)) {
    if (!call.AsUtf16(2, &flag)) return;
  }
  JNIEnv* env = NacreCurrentEnv();
  jlongArray ids = env->NewLongArray(static_cast<jsize>(span_ptrs.size()));
  if (!span_ptrs.empty()) {
    std::vector<jlong> raw_ids;
    raw_ids.reserve(span_ptrs.size());
    for (void* p : span_ptrs) raw_ids.push_back(ObjId(p));
    env->SetLongArrayRegion(ids, 0, static_cast<jsize>(raw_ids.size()), raw_ids.data());
  }
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(
      cls, "spannableAppend", "(JLjava/lang/String;[JLjava/lang/String;)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), NacreToJString(env, text),
                      ids, NacreToJString(env, flag));
  env->DeleteLocalRef(ids);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnValue(call.Self());
}

void Ssb_insert(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "insert")) return;
  int64_t where = 0;
  std::u16string text;
  if (!call.AsInt64(0, "where", &where) || !call.AsUtf16(1, &text)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "spannableInsert", "(JILjava/lang/String;)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), static_cast<jint>(where),
                      NacreToJString(env, text));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnValue(call.Self());
}

void Ssb_delete(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "delete")) return;
  int64_t start = 0, end = 0;
  if (!call.AsInt64(0, "start", &start) || !call.AsInt64(1, "end", &end)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "spannableDelete", "(JII)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()),
                      static_cast<jint>(start), static_cast<jint>(end));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnValue(call.Self());
}

void Ssb_replace(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "replace")) return;
  int64_t start = 0, end = 0;
  std::u16string text;
  if (!call.AsInt64(0, "start", &start) || !call.AsInt64(1, "end", &end) ||
      !call.AsUtf16(2, &text)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "spannableReplace", "(JIILjava/lang/String;)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()),
                      static_cast<jint>(start), static_cast<jint>(end), NacreToJString(env, text));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnValue(call.Self());
}

void* RequireSpanArg(nacre::NativeCall& call, int index, const char* method) {
  void* span_ptr = call.RawNativePtr(call.Arg(index));
  if (!span_ptr) {
    call.ThrowTypeError(std::string(method) + ": invalid TextSpan");
    return nullptr;
  }
  return span_ptr;
}

void Ssb_setSpan(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "setSpan")) return;
  if (call.ArgCount() < 3) {
    call.ThrowTypeError("setSpan: expected (span, start, end, flags?)");
    return;
  }
  void* span_ptr = RequireSpanArg(call, 0, "setSpan");
  if (!span_ptr) return;
  int64_t start = 0, end = 0;
  if (!call.AsInt64(1, "start", &start) || !call.AsInt64(2, "end", &end)) return;
  std::u16string flag = u"exclusiveExclusive";
  if (call.ArgCount() >= 4 && !call.IsNullOrUndefined(3)) {
    if (!call.AsUtf16(3, &flag)) return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "spannableSetSpan", "(JJIILjava/lang/String;)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), ObjId(span_ptr),
                      static_cast<jint>(start), static_cast<jint>(end), NacreToJString(env, flag));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnValue(call.Self());
}

void Ssb_removeSpan(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "removeSpan")) return;
  if (call.ArgCount() < 1) {
    call.ThrowTypeError("removeSpan: 1 argument required");
    return;
  }
  void* span_ptr = RequireSpanArg(call, 0, "removeSpan");
  if (!span_ptr) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "spannableRemoveSpan", "(JJ)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), ObjId(span_ptr));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnValue(call.Self());
}

void Ssb_clearSpans(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "clearSpans");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kSsbClass);
  static jmethodID mid = env->GetMethodID(cls, "clearSpans", "()V");
  env->CallVoidMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnValue(call.Self());
}

void Ssb_clear(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "clear");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kSsbClass);
  static jmethodID mid = env->GetMethodID(cls, "clear", "()V");
  env->CallVoidMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnValue(call.Self());
}

void Ssb_getSpansRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "_getSpansRaw")) return;
  int64_t start = 0, end = 0;
  if (!call.AsInt64(0, "start", &start) || !call.AsInt64(1, "end", &end)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "spannableGetSpans", "(JII)[Ljava/lang/Object;");
  auto arr = static_cast<jobjectArray>(env->CallObjectMethod(
      NacreBridge(), mid, ObjId(call.SelfPtr()), static_cast<jint>(start), static_cast<jint>(end)));
  if (NacreCheckJavaException(env, call)) return;
  std::vector<nacre::NativeObjectRef> refs;
  if (arr) {
    jsize len = env->GetArrayLength(arr);
    refs.reserve(static_cast<size_t>(len));
    for (jsize i = 0; i < len; ++i) {
      jobject item = env->GetObjectArrayElement(arr, i);
      if (item) {
        void* ptr = NacreIntern(env, item);
        refs.push_back({ptr, ResolveWrapClass(env, ptr, "Object")});
      }
    }
    env->DeleteLocalRef(arr);
  }
  call.ReturnNativeArray(refs);
}

void Ssb_spanBoundary(nacre::NativeCall& call, void* data) {
  const char* method = static_cast<const char*>(data);
  if (!NacreRequireSelf(call, method)) return;
  if (call.ArgCount() < 1) {
    call.ThrowTypeError(std::string(method) + ": 1 argument required");
    return;
  }
  void* span_ptr = RequireSpanArg(call, 0, method);
  if (!span_ptr) return;
  bool is_end = std::string(method) == "getSpanEnd";
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "spannableSpanBoundary", "(JJZ)I");
  jint pos = env->CallIntMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), ObjId(span_ptr),
                                is_end ? JNI_TRUE : JNI_FALSE);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnInt(static_cast<int64_t>(pos));
}

void Ssb_getSpanFlags(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "getSpanFlags")) return;
  if (call.ArgCount() < 1) {
    call.ThrowTypeError("getSpanFlags: 1 argument required");
    return;
  }
  void* span_ptr = RequireSpanArg(call, 0, "getSpanFlags");
  if (!span_ptr) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "spannableGetSpanFlags", "(JJ)Ljava/lang/String;");
  auto res = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), ObjId(span_ptr)));
  if (NacreCheckJavaException(env, call)) return;
  if (!res) { call.ReturnNull(); return; }
  call.ReturnUtf16(NacreFromCharSequence(env, res));
}

}  // namespace

void RegisterTextHelpers(nacre::Engine* engine, int sdk_int) {
  // Typeface
  nacre::NativeClassDef tf;
  tf.name = "Typeface";
  tf.super_name = nullptr;
  tf.constructable = false;
  tf.unconstructable_hint = "Typeface cannot be constructed directly; use Typeface.create()";
  tf.properties = {
      {"weight", Typeface_weight_Get, nullptr, nullptr},
      {"isItalic", Typeface_isItalic_Get, nullptr, nullptr},
  };
  tf.static_properties = {
      {"DEFAULT", Typeface_static_const, nullptr, const_cast<char*>("DEFAULT")},
      {"SANS_SERIF", Typeface_static_const, nullptr, const_cast<char*>("SANS_SERIF")},
      {"SERIF", Typeface_static_const, nullptr, const_cast<char*>("SERIF")},
      {"MONOSPACE", Typeface_static_const, nullptr, const_cast<char*>("MONOSPACE")},
  };
  tf.static_methods = {
      {"create", Typeface_create, nullptr},
      {"createFromAsset", Typeface_fromAsset, nullptr},
      {"createFromFile", Typeface_fromFile, nullptr},
  };
  engine->RegisterClass(std::move(tf));

  // View.textAlignment
  engine->ExtendClass("View", {
      {"textAlignment", View_textAlignment_Get, View_textAlignment_Set, nullptr},
  }, {});

  // TextView extensions
  std::vector<nacre::NativePropertyDef> tv_props = {
      {"typeface", Tv_typeface_Get, Tv_typeface_Set, nullptr},
      {"fontVariationSettings", Tv_fontSettings_Get, Tv_fontVariationSettings_Set, const_cast<char*>("getFontVariationSettings")},
      {"fontFeatureSettings", Tv_fontSettings_Get, Tv_fontFeatureSettings_Set, const_cast<char*>("getFontFeatureSettings")},
      {"textSize", Tv_textSize_Get, Tv_textSize_Set, nullptr},
      {"letterSpacing", Tv_letterSpacing_Get, Tv_letterSpacing_Set, nullptr},
      {"lineHeight", Tv_lineHeight_Get, Tv_lineHeight_Set, nullptr},
      {"textColor", Tv_textColor_Get, Tv_textColor_Set, nullptr},
      {"hintTextColor", Tv_hintTextColor_Get, Tv_hintTextColor_Set, nullptr},
      {"linkTextColor", Tv_linkTextColor_Get, Tv_linkTextColor_Set, nullptr},
      {"textShadow", Tv_textShadow_Get, nullptr, nullptr},
      {"autoSize", Tv_autoSize_Get, nullptr, nullptr},
      {"breakStrategy", Tv_enumGet, Tv_enumSet, const_cast<char*>("breakStrategy")},
      {"hyphenationFrequency", Tv_enumGet, Tv_enumSet, const_cast<char*>("hyphenationFrequency")},
      {"justificationMode", Tv_enumGet, Tv_enumSet, const_cast<char*>("justificationMode")},
      {"textLocales", Tv_textLocales_Get, nullptr, nullptr},
      {"textScaleX", Tv_textScaleX_Get, Tv_textScaleX_Set, nullptr},
      {"selectAllOnFocus", Tv_selectAllOnFocus_Get, Tv_selectAllOnFocus_Set, nullptr},
      {"lineCount", Tv_lineCount_Get, nullptr, nullptr},
      {"baseline", Tv_baseline_Get, nullptr, nullptr},
  };
  if (sdk_int >= 33) {
    tv_props.push_back({"lineBreakStyle", Tv_enumGet, Tv_enumSet, const_cast<char*>("lineBreakStyle")});
    tv_props.push_back({"lineBreakWordStyle", Tv_enumGet, Tv_enumSet, const_cast<char*>("lineBreakWordStyle")});
  }
  for (const auto& s : kTvIntProps) {
    tv_props.push_back({s.prop, TvIntGet, TvIntSet, const_cast<PropSpec*>(&s)});
  }
  for (const auto& s : kTvBoolProps) {
    tv_props.push_back({s.prop, TvBoolGet, TvBoolSet, const_cast<PropSpec*>(&s)});
  }
  for (const auto& s : kTvDrawableProps) {
    tv_props.push_back({s.prop, TvDrawableGet, TvDrawableSet, const_cast<PropSpec*>(&s)});
  }
  engine->ExtendClass("TextView", std::move(tv_props), {
      {"setLineSpacing", Tv_setLineSpacing, nullptr},
      {"setEms", Tv_setEms, nullptr},
      {"setHintTextColor", Tv_hintTextColor_Set, nullptr},
      {"setLinkTextColor", Tv_linkTextColor_Set, nullptr},
      {"setShadowLayer", Tv_setShadowLayer, nullptr},
      {"clearShadowLayer", Tv_clearShadowLayer, nullptr},
      {"setSpannableText", Tv_setSpannableText, nullptr},
      {"_setAutoSizeJson", Tv_autoSize_SetRaw, nullptr},
      {"_setTextLocalesJson", Tv_textLocales_SetRaw, nullptr},
  });

  // EditText extensions
  engine->ExtendClass("EditText", {
      {"maxLength", Et_maxLength_Get, Et_maxLength_Set, nullptr},
      {"selection", Et_selection_Get, nullptr, nullptr},
      {"imeHintLocales", Et_imeHintLocales_Get, nullptr, nullptr},
  }, {
      {"_setSelectionRange", Et_selection_SetRaw, nullptr},
      {"_setImeHintLocalesJson", Et_imeHintLocales_SetRaw, nullptr},
  });

  // 9 Span classes
  auto reg = [engine](nacre::NativeClassDef def) {
    engine->RegisterClass(std::move(def));
  };

  {
    nacre::NativeClassDef d;
    d.name = "ForegroundColorSpan";
    d.ctor = ForegroundColorSpan_Ctor;
    d.properties = {{"color", ForegroundColorSpan_color_Get, nullptr, nullptr}};
    reg(std::move(d));
  }
  {
    nacre::NativeClassDef d;
    d.name = "BackgroundColorSpan";
    d.ctor = BackgroundColorSpan_Ctor;
    d.properties = {{"color", BackgroundColorSpan_color_Get, nullptr, nullptr}};
    reg(std::move(d));
  }
  {
    nacre::NativeClassDef d;
    d.name = "AbsoluteSizeSpan";
    d.ctor = AbsoluteSizeSpan_Ctor;
    d.properties = {
        {"size", AbsoluteSizeSpan_size_Get, nullptr, nullptr},
        {"dip", AbsoluteSizeSpan_dip_Get, nullptr, nullptr},
    };
    reg(std::move(d));
  }
  {
    nacre::NativeClassDef d;
    d.name = "RelativeSizeSpan";
    d.ctor = RelativeSizeSpan_Ctor;
    d.properties = {{"proportion", RelativeSizeSpan_proportion_Get, nullptr, nullptr}};
    reg(std::move(d));
  }
  {
    nacre::NativeClassDef d;
    d.name = "StyleSpan";
    d.ctor = StyleSpan_Ctor;
    d.properties = {{"style", StyleSpan_style_Get, nullptr, nullptr}};
    reg(std::move(d));
  }
  {
    nacre::NativeClassDef d;
    d.name = "UnderlineSpan";
    d.ctor = UnderlineSpan_Ctor;
    reg(std::move(d));
  }
  {
    nacre::NativeClassDef d;
    d.name = "StrikethroughSpan";
    d.ctor = StrikethroughSpan_Ctor;
    reg(std::move(d));
  }
  {
    nacre::NativeClassDef d;
    d.name = "TypefaceSpan";
    d.ctor = TypefaceSpan_Ctor;
    d.properties = {{"typeface", TypefaceSpan_typeface_Get, nullptr, nullptr}};
    reg(std::move(d));
  }
  {
    nacre::NativeClassDef d;
    d.name = "ClickableSpan";
    d.super_name = "EventTarget";
    d.ctor = ClickableSpan_Ctor;
    d.properties = {
        {"color", ClickableSpan_color_Get, nullptr, nullptr},
        {"isUnderlineText", ClickableSpan_isUnderlineText_Get, nullptr, nullptr},
    };
    reg(std::move(d));
  }

  // SpannableStringBuilder
  nacre::NativeClassDef ssb;
  ssb.name = "SpannableStringBuilder";
  ssb.ctor = Ssb_Ctor;
  ssb.properties = {{"length", Ssb_length_Get, nullptr, nullptr}};
  ssb.methods = {
      {"toString", Ssb_toString, nullptr},
      {"_appendRaw", Ssb_appendRaw, nullptr},
      {"insert", Ssb_insert, nullptr},
      {"delete", Ssb_delete, nullptr},
      {"replace", Ssb_replace, nullptr},
      {"setSpan", Ssb_setSpan, nullptr},
      {"removeSpan", Ssb_removeSpan, nullptr},
      {"clearSpans", Ssb_clearSpans, nullptr},
      {"clear", Ssb_clear, nullptr},
      {"_getSpansRaw", Ssb_getSpansRaw, nullptr},
      {"getSpanStart", Ssb_spanBoundary, const_cast<char*>("getSpanStart")},
      {"getSpanEnd", Ssb_spanBoundary, const_cast<char*>("getSpanEnd")},
      {"getSpanFlags", Ssb_getSpanFlags, nullptr},
  };
  engine->RegisterClass(std::move(ssb));
}
