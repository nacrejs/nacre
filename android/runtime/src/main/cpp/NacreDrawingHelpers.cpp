// Handwritten C++ JNI constructors, array/field conversions, Bitmap compress/decode, and View
// appearance extensions for the Android drawing domain.
#include "NacreDrawingHelpers.h"

#include <cmath>
#include <cstring>

namespace {

struct EnumEntry {
  const char* js_name;
  const char* java_field;
  int min_sdk;
};

jobject LookupEnum(JNIEnv* env, nacre::NativeCall& call, const char* class_name,
                   const char* sig, const EnumEntry* entries, size_t count,
                   const std::string& js_name, const char* what, int sdk_int) {
  std::string expected;
  const char* field_name = nullptr;
  for (size_t i = 0; i < count; i++) {
    if (entries[i].min_sdk > sdk_int) continue;
    if (!expected.empty()) expected += " / ";
    expected += entries[i].js_name;
    if (js_name == entries[i].js_name) field_name = entries[i].java_field;
  }
  if (!field_name) {
    call.ThrowTypeError(std::string(what) + " has no value \"" + js_name +
                        "\"; expected one of: " + expected);
    return nullptr;
  }
  jclass cls = NacreFindGlobalClass(env, class_name);
  jfieldID fid = env->GetStaticFieldID(cls, field_name, sig);
  return env->GetStaticObjectField(cls, fid);
}

constexpr EnumEntry kTileModeEntries[] = {
    {"clamp", "CLAMP", 1},
    {"decal", "DECAL", 31},
    {"mirror", "MIRROR", 1},
    {"repeat", "REPEAT", 1},
};

constexpr EnumEntry kOrientationEntries[] = {
    {"topBottom", "TOP_BOTTOM", 1},
    {"trBl", "TR_BL", 1},
    {"rightLeft", "RIGHT_LEFT", 1},
    {"brTl", "BR_TL", 1},
    {"bottomTop", "BOTTOM_TOP", 1},
    {"blTr", "BL_TR", 1},
    {"leftRight", "LEFT_RIGHT", 1},
    {"tlBr", "TL_BR", 1},
};

constexpr EnumEntry kBlurEntries[] = {
    {"normal", "NORMAL", 1},
    {"solid", "SOLID", 1},
    {"outer", "OUTER", 1},
    {"inner", "INNER", 1},
};

constexpr EnumEntry kCompressFormatEntries[] = {
    {"jpeg", "JPEG", 1},
    {"png", "PNG", 1},
    {"webpLossy", "WEBP_LOSSY", 30},
    {"webpLossless", "WEBP_LOSSLESS", 30},
};

jobject LookupPorterDuff(JNIEnv* env, nacre::NativeCall& call, const std::string& js_name,
                         const char* what) {
  static constexpr EnumEntry kModes[] = {
      {"add", "ADD", 1},         {"clear", "CLEAR", 1},     {"darken", "DARKEN", 1},
      {"dst", "DST", 1},         {"dstAtop", "DST_ATOP", 1}, {"dstIn", "DST_IN", 1},
      {"dstOut", "DST_OUT", 1},  {"dstOver", "DST_OVER", 1}, {"lighten", "LIGHTEN", 1},
      {"multiply", "MULTIPLY", 1}, {"overlay", "OVERLAY", 1}, {"screen", "SCREEN", 1},
      {"src", "SRC", 1},         {"srcAtop", "SRC_ATOP", 1}, {"srcIn", "SRC_IN", 1},
      {"srcOut", "SRC_OUT", 1},  {"srcOver", "SRC_OVER", 1}, {"xor", "XOR", 1},
  };
  return LookupEnum(env, call, "android/graphics/PorterDuff$Mode",
                    "Landroid/graphics/PorterDuff$Mode;", kModes,
                    sizeof(kModes) / sizeof(kModes[0]), js_name, what, 30);
}

int g_sdk_int = 30;

jintArray ToJIntArray(JNIEnv* env, const std::vector<double>& values) {
  jintArray arr = env->NewIntArray(static_cast<jsize>(values.size()));
  if (!arr || values.empty()) return arr;
  std::vector<jint> tmp(values.size());
  for (size_t i = 0; i < values.size(); i++) tmp[i] = static_cast<jint>(values[i]);
  env->SetIntArrayRegion(arr, 0, static_cast<jsize>(tmp.size()), tmp.data());
  return arr;
}

jfloatArray ToJFloatArray(JNIEnv* env, const std::vector<double>& values) {
  jfloatArray arr = env->NewFloatArray(static_cast<jsize>(values.size()));
  if (!arr || values.empty()) return arr;
  std::vector<jfloat> tmp(values.size());
  for (size_t i = 0; i < values.size(); i++) tmp[i] = static_cast<jfloat>(values[i]);
  env->SetFloatArrayRegion(arr, 0, static_cast<jsize>(tmp.size()), tmp.data());
  return arr;
}

std::vector<double> FromJIntArray(JNIEnv* env, jintArray arr) {
  if (!arr) return {};
  jsize len = env->GetArrayLength(arr);
  std::vector<jint> tmp(static_cast<size_t>(len));
  if (len > 0) env->GetIntArrayRegion(arr, 0, len, tmp.data());
  std::vector<double> out(static_cast<size_t>(len));
  for (jsize i = 0; i < len; i++) out[i] = static_cast<double>(tmp[i]);
  return out;
}

std::vector<double> FromJFloatArray(JNIEnv* env, jfloatArray arr) {
  if (!arr) return {};
  jsize len = env->GetArrayLength(arr);
  std::vector<jfloat> tmp(static_cast<size_t>(len));
  if (len > 0) env->GetFloatArrayRegion(arr, 0, len, tmp.data());
  std::vector<double> out(static_cast<size_t>(len));
  for (jsize i = 0; i < len; i++) out[i] = static_cast<double>(tmp[i]);
  return out;
}

bool TryNativePtr(nacre::NativeCall& call, int idx, const char* jni_cls_name, void** out_ptr) {
  if (idx >= call.ArgCount() || call.IsNullOrUndefined(idx)) return false;
  void* raw = call.RawNativePtr(call.Arg(idx));
  if (!raw) return false;
  JNIEnv* env = NacreCurrentEnv();
  jobject jobj = NacreObject(env, raw);
  if (!jobj) return false;
  jclass cls = NacreFindGlobalClass(env, jni_cls_name);
  if (!cls || !env->IsInstanceOf(jobj, cls)) return false;
  *out_ptr = raw;
  return true;
}

// ---- Rect & RectF fields / set ----

template <bool IsFloat>
void RectFieldGet(nacre::NativeCall& call, const char* field) {
  jobject self = NacreRequireSelf(call, field);
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(
      env, IsFloat ? "android/graphics/RectF" : "android/graphics/Rect");
  jfieldID fid = env->GetFieldID(cls, field, IsFloat ? "F" : "I");
  if (IsFloat) {
    call.ReturnNumber(static_cast<double>(env->GetFloatField(self, fid)));
  } else {
    call.ReturnInt(static_cast<int64_t>(env->GetIntField(self, fid)));
  }
}

template <bool IsFloat>
void RectFieldSet(nacre::NativeCall& call, const char* field) {
  jobject self = NacreRequireSelf(call, field);
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(
      env, IsFloat ? "android/graphics/RectF" : "android/graphics/Rect");
  jfieldID fid = env->GetFieldID(cls, field, IsFloat ? "F" : "I");
  if (IsFloat) {
    double v = 0;
    if (!call.AsDouble(0, field, &v)) return;
    env->SetFloatField(self, fid, static_cast<jfloat>(v));
  } else {
    int64_t v = 0;
    if (!call.AsInt64(0, field, &v)) return;
    env->SetIntField(self, fid, static_cast<jint>(v));
  }
}

void Rect_left_Get(nacre::NativeCall& c, void*) { RectFieldGet<false>(c, "left"); }
void Rect_left_Set(nacre::NativeCall& c, void*) { RectFieldSet<false>(c, "left"); }
void Rect_top_Get(nacre::NativeCall& c, void*) { RectFieldGet<false>(c, "top"); }
void Rect_top_Set(nacre::NativeCall& c, void*) { RectFieldSet<false>(c, "top"); }
void Rect_right_Get(nacre::NativeCall& c, void*) { RectFieldGet<false>(c, "right"); }
void Rect_right_Set(nacre::NativeCall& c, void*) { RectFieldSet<false>(c, "right"); }
void Rect_bottom_Get(nacre::NativeCall& c, void*) { RectFieldGet<false>(c, "bottom"); }
void Rect_bottom_Set(nacre::NativeCall& c, void*) { RectFieldSet<false>(c, "bottom"); }

void RectF_left_Get(nacre::NativeCall& c, void*) { RectFieldGet<true>(c, "left"); }
void RectF_left_Set(nacre::NativeCall& c, void*) { RectFieldSet<true>(c, "left"); }
void RectF_top_Get(nacre::NativeCall& c, void*) { RectFieldGet<true>(c, "top"); }
void RectF_top_Set(nacre::NativeCall& c, void*) { RectFieldSet<true>(c, "top"); }
void RectF_right_Get(nacre::NativeCall& c, void*) { RectFieldGet<true>(c, "right"); }
void RectF_right_Set(nacre::NativeCall& c, void*) { RectFieldSet<true>(c, "right"); }
void RectF_bottom_Get(nacre::NativeCall& c, void*) { RectFieldGet<true>(c, "bottom"); }
void RectF_bottom_Set(nacre::NativeCall& c, void*) { RectFieldSet<true>(c, "bottom"); }

void Rect_set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "set");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/Rect");
  if (call.ArgCount() >= 4) {
    int64_t l = 0, t = 0, r = 0, b = 0;
    if (!call.AsInt64(0, "left", &l) || !call.AsInt64(1, "top", &t) ||
        !call.AsInt64(2, "right", &r) || !call.AsInt64(3, "bottom", &b)) return;
    static jmethodID mid = env->GetMethodID(cls, "set", "(IIII)V");
    env->CallVoidMethod(self, mid, static_cast<jint>(l), static_cast<jint>(t),
                        static_cast<jint>(r), static_cast<jint>(b));
  } else {
    void* src = nullptr;
    if (!call.AsNative(0, "Rect", false, "src", &src)) return;
    static jmethodID mid = env->GetMethodID(cls, "set", "(Landroid/graphics/Rect;)V");
    env->CallVoidMethod(self, mid, NacreObject(env, src));
  }
  NacreCheckJavaException(env, call);
}

void RectF_set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "set");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/RectF");
  if (call.ArgCount() >= 4) {
    double l = 0, t = 0, r = 0, b = 0;
    if (!call.AsDouble(0, "left", &l) || !call.AsDouble(1, "top", &t) ||
        !call.AsDouble(2, "right", &r) || !call.AsDouble(3, "bottom", &b)) return;
    static jmethodID mid = env->GetMethodID(cls, "set", "(FFFF)V");
    env->CallVoidMethod(self, mid, static_cast<jfloat>(l), static_cast<jfloat>(t),
                        static_cast<jfloat>(r), static_cast<jfloat>(b));
  } else {
    void* src_f = nullptr;
    void* src_i = nullptr;
    if (TryNativePtr(call, 0, "android/graphics/RectF", &src_f)) {
      static jmethodID mid = env->GetMethodID(cls, "set", "(Landroid/graphics/RectF;)V");
      env->CallVoidMethod(self, mid, NacreObject(env, src_f));
    } else if (TryNativePtr(call, 0, "android/graphics/Rect", &src_i)) {
      static jmethodID mid = env->GetMethodID(cls, "set", "(Landroid/graphics/Rect;)V");
      env->CallVoidMethod(self, mid, NacreObject(env, src_i));
    } else {
      call.ThrowTypeError("RectF.set: expected RectF, Rect, or 4 numbers");
      return;
    }
  }
  NacreCheckJavaException(env, call);
}

// ---- Matrix & ColorMatrix ----

void Matrix_getValues(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "getValues");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/Matrix");
  static jmethodID mid = env->GetMethodID(cls, "getValues", "([F)V");
  jfloatArray arr = env->NewFloatArray(9);
  env->CallVoidMethod(self, mid, arr);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnDoubleArray(FromJFloatArray(env, arr));
}

void Matrix_setValues(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "setValues");
  if (!self) return;
  std::vector<double> values;
  bool is_null = false;
  if (!call.AsDoubleArray(0, "values", false, &is_null, &values)) return;
  if (values.size() != 9) {
    call.ThrowTypeError("Matrix.setValues: expected 9 numbers, got " +
                        std::to_string(values.size()));
    return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/Matrix");
  static jmethodID mid = env->GetMethodID(cls, "setValues", "([F)V");
  env->CallVoidMethod(self, mid, ToJFloatArray(env, values));
  NacreCheckJavaException(env, call);
}

void ColorMatrix_getArray(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "getArray");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/ColorMatrix");
  static jmethodID mid = env->GetMethodID(cls, "getArray", "()[F");
  auto arr = static_cast<jfloatArray>(env->CallObjectMethod(self, mid));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnDoubleArray(FromJFloatArray(env, arr));
}

void ColorMatrix_setValues(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "setValues");
  if (!self) return;
  std::vector<double> values;
  bool is_null = false;
  if (!call.AsDoubleArray(0, "array", false, &is_null, &values)) return;
  if (values.size() != 20) {
    call.ThrowTypeError("ColorMatrix.setValues: expected 20 numbers, got " +
                        std::to_string(values.size()));
    return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/ColorMatrix");
  static jmethodID mid = env->GetMethodID(cls, "set", "([F)V");
  env->CallVoidMethod(self, mid, ToJFloatArray(env, values));
  NacreCheckJavaException(env, call);
}

// ---- Paint owned slots & setters ----

void Paint_shader_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "shader");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/Paint");
  static jmethodID mid = env->GetMethodID(cls, "getShader", "()Landroid/graphics/Shader;");
  jobject res = env->CallObjectMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  if (!res) { call.ReturnNull(); return; }
  call.ReturnNative({NacreIntern(env, res), "Shader"});
}

void Paint_shader_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "shader");
  if (!self) return;
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "Shader", true, "shader", &ptr)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/Paint");
  static jmethodID mid =
      env->GetMethodID(cls, "setShader", "(Landroid/graphics/Shader;)Landroid/graphics/Shader;");
  jobject res = env->CallObjectMethod(self, mid, ptr ? NacreObject(env, ptr) : nullptr);
  if (NacreCheckJavaException(env, call)) return;
  call.Own("shader", call.Arg(0));
  if (!res) { call.ReturnNull(); return; }
  call.ReturnNative({NacreIntern(env, res), "Shader"});
}

void Paint_colorFilter_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "colorFilter");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/Paint");
  static jmethodID mid =
      env->GetMethodID(cls, "getColorFilter", "()Landroid/graphics/ColorFilter;");
  jobject res = env->CallObjectMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  if (!res) { call.ReturnNull(); return; }
  call.ReturnNative({NacreIntern(env, res), "ColorFilter"});
}

void Paint_colorFilter_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "colorFilter");
  if (!self) return;
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "ColorFilter", true, "colorFilter", &ptr)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/Paint");
  static jmethodID mid = env->GetMethodID(
      cls, "setColorFilter", "(Landroid/graphics/ColorFilter;)Landroid/graphics/ColorFilter;");
  jobject res = env->CallObjectMethod(self, mid, ptr ? NacreObject(env, ptr) : nullptr);
  if (NacreCheckJavaException(env, call)) return;
  call.Own("colorFilter", call.Arg(0));
  if (!res) { call.ReturnNull(); return; }
  call.ReturnNative({NacreIntern(env, res), "ColorFilter"});
}

void Paint_maskFilter_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "maskFilter");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/Paint");
  static jmethodID mid = env->GetMethodID(cls, "getMaskFilter", "()Landroid/graphics/MaskFilter;");
  jobject res = env->CallObjectMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  if (!res) { call.ReturnNull(); return; }
  call.ReturnNative({NacreIntern(env, res), "MaskFilter"});
}

void Paint_maskFilter_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "maskFilter");
  if (!self) return;
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "MaskFilter", true, "maskFilter", &ptr)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/Paint");
  static jmethodID mid = env->GetMethodID(
      cls, "setMaskFilter", "(Landroid/graphics/MaskFilter;)Landroid/graphics/MaskFilter;");
  jobject res = env->CallObjectMethod(self, mid, ptr ? NacreObject(env, ptr) : nullptr);
  if (NacreCheckJavaException(env, call)) return;
  call.Own("maskFilter", call.Arg(0));
  if (!res) { call.ReturnNull(); return; }
  call.ReturnNative({NacreIntern(env, res), "MaskFilter"});
}

// ---- Bitmap.compress & BitmapFactory.decodeBlob ----

void Bitmap_compress(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "compress");
  if (!self) return;
  std::string format_name;
  if (!call.AsString(0, &format_name)) return;
  int64_t quality = 92;
  if (call.ArgCount() >= 2 && !call.IsNullOrUndefined(1)) {
    double q = 0;
    if (!call.AsDouble(1, "quality", &q)) return;
    quality = static_cast<int64_t>(std::trunc(q));
    if (quality < 0 || quality > 100) {
      call.ThrowError("RangeError", "quality must be between 0 and 100");
      return;
    }
  }
  JNIEnv* env = NacreCurrentEnv();
  jobject fmt = LookupEnum(env, call, "android/graphics/Bitmap$CompressFormat",
                           "Landroid/graphics/Bitmap$CompressFormat;", kCompressFormatEntries,
                           sizeof(kCompressFormatEntries) / sizeof(kCompressFormatEntries[0]),
                           format_name, "compress", g_sdk_int);
  if (!fmt) return;
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/DrawingHelper");
  static jmethodID mid = env->GetStaticMethodID(
      cls, "compressBitmap",
      "(Landroid/graphics/Bitmap;Landroid/graphics/Bitmap$CompressFormat;I)Lnacre/runtime/NacreBlob;");
  jobject blob = env->CallStaticObjectMethod(cls, mid, self, fmt, static_cast<jint>(quality));
  if (NacreCheckJavaException(env, call)) return;
  if (!blob) { call.ReturnNull(); return; }
  call.ReturnNative({NacreIntern(env, blob), "Blob"});
}

void BitmapFactory_static_decodeBlob(nacre::NativeCall& call, void*) {
  void* ptr = nullptr;
  if (!call.AsNative(0, "Blob", false, "blob", &ptr)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/DrawingHelper");
  static jmethodID mid =
      env->GetStaticMethodID(cls, "decodeBlob", "(Lnacre/runtime/NacreBlob;)Landroid/graphics/Bitmap;");
  jobject bmp = env->CallStaticObjectMethod(cls, mid, NacreObject(env, ptr));
  if (NacreCheckJavaException(env, call)) return;
  if (!bmp) { call.ReturnNull(); return; }
  call.ReturnNative({NacreIntern(env, bmp), "Bitmap"});
}

// ---- Canvas polymorphic overloads ----

void Canvas_setBitmap(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "setBitmap");
  if (!self) return;
  void* ptr = nullptr;
  if (!call.AsNative(0, "Bitmap", true, "bitmap", &ptr)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/Canvas");
  static jmethodID mid = env->GetMethodID(cls, "setBitmap", "(Landroid/graphics/Bitmap;)V");
  env->CallVoidMethod(self, mid, ptr ? NacreObject(env, ptr) : nullptr);
  if (NacreCheckJavaException(env, call)) return;
  call.Own("bitmap", call.Arg(0));
}

void Canvas_setMatrix(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "setMatrix");
  if (!self) return;
  void* ptr = nullptr;
  if (!call.AsNative(0, "Matrix", true, "matrix", &ptr)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/Canvas");
  static jmethodID mid = env->GetMethodID(cls, "setMatrix", "(Landroid/graphics/Matrix;)V");
  env->CallVoidMethod(self, mid, ptr ? NacreObject(env, ptr) : nullptr);
  NacreCheckJavaException(env, call);
}

template <bool Out>
void Canvas_clipRectImpl(nacre::NativeCall& call) {
  const char* name = Out ? "clipOutRect" : "clipRect";
  jobject self = NacreRequireSelf(call, name);
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/Canvas");
  jboolean res = JNI_FALSE;
  if (call.ArgCount() >= 4) {
    double l = 0, t = 0, r = 0, b = 0;
    if (!call.AsDouble(0, "left", &l) || !call.AsDouble(1, "top", &t) ||
        !call.AsDouble(2, "right", &r) || !call.AsDouble(3, "bottom", &b)) return;
    jmethodID mid = env->GetMethodID(cls, name, "(FFFF)Z");
    res = env->CallBooleanMethod(self, mid, static_cast<jfloat>(l), static_cast<jfloat>(t),
                                 static_cast<jfloat>(r), static_cast<jfloat>(b));
  } else {
    void* rf = nullptr;
    void* ri = nullptr;
    if (TryNativePtr(call, 0, "android/graphics/RectF", &rf)) {
      jmethodID mid = env->GetMethodID(cls, name, "(Landroid/graphics/RectF;)Z");
      res = env->CallBooleanMethod(self, mid, NacreObject(env, rf));
    } else if (call.AsNative(0, "Rect", false, "rect", &ri)) {
      jmethodID mid = env->GetMethodID(cls, name, "(Landroid/graphics/Rect;)Z");
      res = env->CallBooleanMethod(self, mid, NacreObject(env, ri));
    } else {
      return;
    }
  }
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void Canvas_clipRect(nacre::NativeCall& call, void*) { Canvas_clipRectImpl<false>(call); }
void Canvas_clipOutRect(nacre::NativeCall& call, void*) { Canvas_clipRectImpl<true>(call); }

void Canvas_drawRect(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "drawRect");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/Canvas");
  if (call.ArgCount() >= 5) {
    double l = 0, t = 0, r = 0, b = 0;
    void* paint = nullptr;
    if (!call.AsDouble(0, "left", &l) || !call.AsDouble(1, "top", &t) ||
        !call.AsDouble(2, "right", &r) || !call.AsDouble(3, "bottom", &b) ||
        !call.AsNative(4, "Paint", false, "paint", &paint)) return;
    static jmethodID mid = env->GetMethodID(cls, "drawRect", "(FFFFLandroid/graphics/Paint;)V");
    env->CallVoidMethod(self, mid, static_cast<jfloat>(l), static_cast<jfloat>(t),
                        static_cast<jfloat>(r), static_cast<jfloat>(b), NacreObject(env, paint));
  } else {
    void* rf = nullptr;
    void* ri = nullptr;
    void* paint = nullptr;
    if (!call.AsNative(1, "Paint", false, "paint", &paint)) return;
    if (TryNativePtr(call, 0, "android/graphics/RectF", &rf)) {
      static jmethodID mid =
          env->GetMethodID(cls, "drawRect", "(Landroid/graphics/RectF;Landroid/graphics/Paint;)V");
      env->CallVoidMethod(self, mid, NacreObject(env, rf), NacreObject(env, paint));
    } else if (call.AsNative(0, "Rect", false, "rect", &ri)) {
      static jmethodID mid =
          env->GetMethodID(cls, "drawRect", "(Landroid/graphics/Rect;Landroid/graphics/Paint;)V");
      env->CallVoidMethod(self, mid, NacreObject(env, ri), NacreObject(env, paint));
    } else {
      return;
    }
  }
  NacreCheckJavaException(env, call);
}

void Canvas_drawBitmap(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "drawBitmap");
  if (!self) return;
  void* bmp = nullptr;
  if (!call.AsNative(0, "Bitmap", false, "bitmap", &bmp)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/Canvas");

  void* mat = nullptr;
  if (TryNativePtr(call, 1, "android/graphics/Matrix", &mat)) {
    void* paint = nullptr;
    if (call.ArgCount() >= 3 && !call.IsNullOrUndefined(2)) {
      if (!call.AsNative(2, "Paint", true, "paint", &paint)) return;
    }
    static jmethodID mid = env->GetMethodID(
        cls, "drawBitmap",
        "(Landroid/graphics/Bitmap;Landroid/graphics/Matrix;Landroid/graphics/Paint;)V");
    env->CallVoidMethod(self, mid, NacreObject(env, bmp), NacreObject(env, mat),
                        paint ? NacreObject(env, paint) : nullptr);
    NacreCheckJavaException(env, call);
    return;
  }

  void* src = nullptr;
  bool is_src_dst = (call.ArgCount() >= 3 && call.IsNullOrUndefined(1)) || TryNativePtr(call, 1, "android/graphics/Rect", &src);
  if (is_src_dst) {
    void* dst_rf = nullptr;
    void* dst_ri = nullptr;
    void* paint = nullptr;
    if (call.ArgCount() >= 4 && !call.IsNullOrUndefined(3)) {
      if (!call.AsNative(3, "Paint", true, "paint", &paint)) return;
    }
    if (TryNativePtr(call, 2, "android/graphics/RectF", &dst_rf)) {
      static jmethodID mid = env->GetMethodID(
          cls, "drawBitmap",
          "(Landroid/graphics/Bitmap;Landroid/graphics/Rect;Landroid/graphics/RectF;Landroid/graphics/Paint;)V");
      env->CallVoidMethod(self, mid, NacreObject(env, bmp), src ? NacreObject(env, src) : nullptr,
                          NacreObject(env, dst_rf), paint ? NacreObject(env, paint) : nullptr);
    } else if (call.AsNative(2, "Rect", false, "dst", &dst_ri)) {
      static jmethodID mid = env->GetMethodID(
          cls, "drawBitmap",
          "(Landroid/graphics/Bitmap;Landroid/graphics/Rect;Landroid/graphics/Rect;Landroid/graphics/Paint;)V");
      env->CallVoidMethod(self, mid, NacreObject(env, bmp), src ? NacreObject(env, src) : nullptr,
                          NacreObject(env, dst_ri), paint ? NacreObject(env, paint) : nullptr);
    }
    NacreCheckJavaException(env, call);
    return;
  }

  double x = 0, y = 0;
  if (!call.AsDouble(1, "left", &x) || !call.AsDouble(2, "top", &y)) return;
  void* paint = nullptr;
  if (call.ArgCount() >= 4 && !call.IsNullOrUndefined(3)) {
    if (!call.AsNative(3, "Paint", true, "paint", &paint)) return;
  }
  static jmethodID mid =
      env->GetMethodID(cls, "drawBitmap", "(Landroid/graphics/Bitmap;FFLandroid/graphics/Paint;)V");
  env->CallVoidMethod(self, mid, NacreObject(env, bmp), static_cast<jfloat>(x),
                      static_cast<jfloat>(y), paint ? NacreObject(env, paint) : nullptr);
  NacreCheckJavaException(env, call);
}

// ---- Drawable & GradientDrawable & View Appearance ----

void Drawable_colorFilter_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "colorFilter");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/drawable/Drawable");
  static jmethodID mid =
      env->GetMethodID(cls, "getColorFilter", "()Landroid/graphics/ColorFilter;");
  jobject res = env->CallObjectMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  if (!res) { call.ReturnNull(); return; }
  call.ReturnNative({NacreIntern(env, res), "ColorFilter"});
}

void Drawable_colorFilter_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "colorFilter");
  if (!self) return;
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "ColorFilter", true, "colorFilter", &ptr)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/drawable/Drawable");
  static jmethodID mid =
      env->GetMethodID(cls, "setColorFilter", "(Landroid/graphics/ColorFilter;)V");
  env->CallVoidMethod(self, mid, ptr ? NacreObject(env, ptr) : nullptr);
  if (NacreCheckJavaException(env, call)) return;
  call.Own("colorFilter", call.Arg(0));
}

void GradientDrawable_setColors(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "setColors");
  if (!self) return;
  std::vector<double> colors;
  bool colors_null = false;
  if (!call.AsDoubleArray(0, "colors", true, &colors_null, &colors)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/drawable/GradientDrawable");
  jintArray jcolors = colors_null ? nullptr : ToJIntArray(env, colors);
  if (call.ArgCount() >= 2 && !call.IsNullOrUndefined(1)) {
    std::vector<double> offsets;
    bool offsets_null = false;
    if (!call.AsDoubleArray(1, "offsets", true, &offsets_null, &offsets)) return;
    static jmethodID mid = env->GetMethodID(cls, "setColors", "([I[F)V");
    env->CallVoidMethod(self, mid, jcolors, offsets_null ? nullptr : ToJFloatArray(env, offsets));
  } else {
    static jmethodID mid = env->GetMethodID(cls, "setColors", "([I)V");
    env->CallVoidMethod(self, mid, jcolors);
  }
  NacreCheckJavaException(env, call);
}

void GradientDrawable_getColors(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "getColors");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/drawable/GradientDrawable");
  static jmethodID mid = env->GetMethodID(cls, "getColors", "()[I");
  auto arr = static_cast<jintArray>(env->CallObjectMethod(self, mid));
  if (NacreCheckJavaException(env, call)) return;
  if (!arr) { call.ReturnNull(); return; }
  call.ReturnDoubleArray(FromJIntArray(env, arr));
}

void GradientDrawable_setCornerRadii(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "setCornerRadii");
  if (!self) return;
  std::vector<double> radii;
  bool is_null = false;
  if (!call.AsDoubleArray(0, "radii", true, &is_null, &radii)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/drawable/GradientDrawable");
  static jmethodID mid = env->GetMethodID(cls, "setCornerRadii", "([F)V");
  env->CallVoidMethod(self, mid, is_null ? nullptr : ToJFloatArray(env, radii));
  NacreCheckJavaException(env, call);
}

void GradientDrawable_getCornerRadii(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "getCornerRadii");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/drawable/GradientDrawable");
  static jmethodID mid = env->GetMethodID(cls, "getCornerRadii", "()[F");
  auto arr = static_cast<jfloatArray>(env->CallObjectMethod(self, mid));
  if (NacreCheckJavaException(env, call)) return;
  if (!arr) { call.ReturnNull(); return; }
  call.ReturnDoubleArray(FromJFloatArray(env, arr));
}

void GradientDrawable_setColorList(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "setColorList");
  if (!self) return;
  void* ptr = nullptr;
  if (!call.AsNative(0, "ColorStateList", true, "colorStateList", &ptr)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/drawable/GradientDrawable");
  static jmethodID mid = env->GetMethodID(cls, "setColor", "(Landroid/content/res/ColorStateList;)V");
  env->CallVoidMethod(self, mid, ptr ? NacreObject(env, ptr) : nullptr);
  NacreCheckJavaException(env, call);
}

void View_background_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "background");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/View");
  static jmethodID mid = env->GetMethodID(cls, "getBackground", "()Landroid/graphics/drawable/Drawable;");
  jobject res = env->CallObjectMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  if (!res) { call.ReturnNull(); return; }
  call.ReturnNative({NacreIntern(env, res), "Drawable"});
}

void View_background_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "background");
  if (!self) return;
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "Drawable", true, "background", &ptr)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/View");
  static jmethodID mid = env->GetMethodID(cls, "setBackground", "(Landroid/graphics/drawable/Drawable;)V");
  env->CallVoidMethod(self, mid, ptr ? NacreObject(env, ptr) : nullptr);
  if (NacreCheckJavaException(env, call)) return;
  call.Own("background", call.Arg(0));
}

void View_foreground_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "foreground");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/View");
  static jmethodID mid = env->GetMethodID(cls, "getForeground", "()Landroid/graphics/drawable/Drawable;");
  jobject res = env->CallObjectMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  if (!res) { call.ReturnNull(); return; }
  call.ReturnNative({NacreIntern(env, res), "Drawable"});
}

void View_foreground_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "foreground");
  if (!self) return;
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "Drawable", true, "foreground", &ptr)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/View");
  static jmethodID mid = env->GetMethodID(cls, "setForeground", "(Landroid/graphics/drawable/Drawable;)V");
  env->CallVoidMethod(self, mid, ptr ? NacreObject(env, ptr) : nullptr);
  if (NacreCheckJavaException(env, call)) return;
  call.Own("foreground", call.Arg(0));
}

void View_backgroundTintList_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "backgroundTintList");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/View");
  static jmethodID mid = env->GetMethodID(cls, "getBackgroundTintList", "()Landroid/content/res/ColorStateList;");
  jobject res = env->CallObjectMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  if (!res) { call.ReturnNull(); return; }
  call.ReturnNative({NacreIntern(env, res), "ColorStateList"});
}

void View_backgroundTintList_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "backgroundTintList");
  if (!self) return;
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "ColorStateList", true, "backgroundTintList", &ptr)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/View");
  static jmethodID mid = env->GetMethodID(cls, "setBackgroundTintList", "(Landroid/content/res/ColorStateList;)V");
  env->CallVoidMethod(self, mid, ptr ? NacreObject(env, ptr) : nullptr);
  if (NacreCheckJavaException(env, call)) return;
  call.Own("backgroundTintList", call.Arg(0));
}

void View_foregroundTintList_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "foregroundTintList");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/View");
  static jmethodID mid = env->GetMethodID(cls, "getForegroundTintList", "()Landroid/content/res/ColorStateList;");
  jobject res = env->CallObjectMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  if (!res) { call.ReturnNull(); return; }
  call.ReturnNative({NacreIntern(env, res), "ColorStateList"});
}

void View_foregroundTintList_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "foregroundTintList");
  if (!self) return;
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "ColorStateList", true, "foregroundTintList", &ptr)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/View");
  static jmethodID mid = env->GetMethodID(cls, "setForegroundTintList", "(Landroid/content/res/ColorStateList;)V");
  env->CallVoidMethod(self, mid, ptr ? NacreObject(env, ptr) : nullptr);
  if (NacreCheckJavaException(env, call)) return;
  call.Own("foregroundTintList", call.Arg(0));
}

}  // namespace

// ---- Constructors ----

extern "C" void Drawing_Rect_Ctor(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/Rect");
  jobject obj = nullptr;
  if (call.ArgCount() == 0) {
    static jmethodID mid = env->GetMethodID(cls, "<init>", "()V");
    obj = env->NewObject(cls, mid);
  } else if (call.ArgCount() == 1) {
    void* src = nullptr;
    if (!call.AsNative(0, "Rect", false, "src", &src)) return;
    static jmethodID mid = env->GetMethodID(cls, "<init>", "(Landroid/graphics/Rect;)V");
    obj = env->NewObject(cls, mid, NacreObject(env, src));
  } else {
    int64_t l = 0, t = 0, r = 0, b = 0;
    if (!call.AsInt64(0, "left", &l) || !call.AsInt64(1, "top", &t) ||
        !call.AsInt64(2, "right", &r) || !call.AsInt64(3, "bottom", &b)) return;
    static jmethodID mid = env->GetMethodID(cls, "<init>", "(IIII)V");
    obj = env->NewObject(cls, mid, static_cast<jint>(l), static_cast<jint>(t),
                         static_cast<jint>(r), static_cast<jint>(b));
  }
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "Rect"});
}

extern "C" void Drawing_RectF_Ctor(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/RectF");
  jobject obj = nullptr;
  if (call.ArgCount() == 0) {
    static jmethodID mid = env->GetMethodID(cls, "<init>", "()V");
    obj = env->NewObject(cls, mid);
  } else if (call.ArgCount() == 1) {
    void* rf = nullptr;
    void* ri = nullptr;
    if (TryNativePtr(call, 0, "android/graphics/RectF", &rf)) {
      static jmethodID mid = env->GetMethodID(cls, "<init>", "(Landroid/graphics/RectF;)V");
      obj = env->NewObject(cls, mid, NacreObject(env, rf));
    } else if (call.AsNative(0, "Rect", false, "src", &ri)) {
      static jmethodID mid = env->GetMethodID(cls, "<init>", "(Landroid/graphics/Rect;)V");
      obj = env->NewObject(cls, mid, NacreObject(env, ri));
    } else {
      return;
    }
  } else {
    double l = 0, t = 0, r = 0, b = 0;
    if (!call.AsDouble(0, "left", &l) || !call.AsDouble(1, "top", &t) ||
        !call.AsDouble(2, "right", &r) || !call.AsDouble(3, "bottom", &b)) return;
    static jmethodID mid = env->GetMethodID(cls, "<init>", "(FFFF)V");
    obj = env->NewObject(cls, mid, static_cast<jfloat>(l), static_cast<jfloat>(t),
                         static_cast<jfloat>(r), static_cast<jfloat>(b));
  }
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "RectF"});
}

extern "C" void Drawing_Matrix_Ctor(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/Matrix");
  jobject obj = nullptr;
  if (call.ArgCount() >= 1 && !call.IsNullOrUndefined(0)) {
    void* src = nullptr;
    if (!call.AsNative(0, "Matrix", false, "src", &src)) return;
    static jmethodID mid = env->GetMethodID(cls, "<init>", "(Landroid/graphics/Matrix;)V");
    obj = env->NewObject(cls, mid, NacreObject(env, src));
  } else {
    static jmethodID mid = env->GetMethodID(cls, "<init>", "()V");
    obj = env->NewObject(cls, mid);
  }
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "Matrix"});
}

extern "C" void Drawing_LinearGradient_Ctor(nacre::NativeCall& call, void*) {
  double x0 = 0, y0 = 0, x1 = 0, y1 = 0;
  if (!call.AsDouble(0, "x0", &x0) || !call.AsDouble(1, "y0", &y0) ||
      !call.AsDouble(2, "x1", &x1) || !call.AsDouble(3, "y1", &y1)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/LinearGradient");
  jobject obj = nullptr;
  if (call.ArgCount() >= 7 && call.IsNumberValue(call.Arg(4))) {
    int64_t c0 = 0, c1 = 0;
    std::string tile;
    if (!call.AsInt64(4, "color0", &c0) || !call.AsInt64(5, "color1", &c1) ||
        !call.AsString(6, &tile)) return;
    jobject jtile = LookupEnum(env, call, "android/graphics/Shader$TileMode",
                               "Landroid/graphics/Shader$TileMode;", kTileModeEntries,
                               sizeof(kTileModeEntries) / sizeof(kTileModeEntries[0]),
                               tile, "tile", g_sdk_int);
    if (!jtile) return;
    static jmethodID mid = env->GetMethodID(cls, "<init>", "(FFFFIILandroid/graphics/Shader$TileMode;)V");
    obj = env->NewObject(cls, mid, static_cast<jfloat>(x0), static_cast<jfloat>(y0),
                         static_cast<jfloat>(x1), static_cast<jfloat>(y1),
                         static_cast<jint>(c0), static_cast<jint>(c1), jtile);
  } else {
    std::vector<double> colors, positions;
    bool c_null = false, p_null = false;
    std::string tile;
    if (!call.AsDoubleArray(4, "colors", false, &c_null, &colors) ||
        !call.AsDoubleArray(5, "positions", true, &p_null, &positions) ||
        !call.AsString(6, &tile)) return;
    jobject jtile = LookupEnum(env, call, "android/graphics/Shader$TileMode",
                               "Landroid/graphics/Shader$TileMode;", kTileModeEntries,
                               sizeof(kTileModeEntries) / sizeof(kTileModeEntries[0]),
                               tile, "tile", g_sdk_int);
    if (!jtile) return;
    static jmethodID mid = env->GetMethodID(cls, "<init>", "(FFFF[I[FLandroid/graphics/Shader$TileMode;)V");
    obj = env->NewObject(cls, mid, static_cast<jfloat>(x0), static_cast<jfloat>(y0),
                         static_cast<jfloat>(x1), static_cast<jfloat>(y1),
                         ToJIntArray(env, colors), p_null ? nullptr : ToJFloatArray(env, positions),
                         jtile);
  }
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "LinearGradient"});
}

extern "C" void Drawing_RadialGradient_Ctor(nacre::NativeCall& call, void*) {
  double cx = 0, cy = 0, radius = 0;
  if (!call.AsDouble(0, "centerX", &cx) || !call.AsDouble(1, "centerY", &cy) ||
      !call.AsDouble(2, "radius", &radius)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/RadialGradient");
  jobject obj = nullptr;
  if (call.ArgCount() >= 6 && call.IsNumberValue(call.Arg(3))) {
    int64_t c0 = 0, c1 = 0;
    std::string tile;
    if (!call.AsInt64(3, "centerColor", &c0) || !call.AsInt64(4, "edgeColor", &c1) ||
        !call.AsString(5, &tile)) return;
    jobject jtile = LookupEnum(env, call, "android/graphics/Shader$TileMode",
                               "Landroid/graphics/Shader$TileMode;", kTileModeEntries,
                               sizeof(kTileModeEntries) / sizeof(kTileModeEntries[0]),
                               tile, "tile", g_sdk_int);
    if (!jtile) return;
    static jmethodID mid = env->GetMethodID(cls, "<init>", "(FFFIILandroid/graphics/Shader$TileMode;)V");
    obj = env->NewObject(cls, mid, static_cast<jfloat>(cx), static_cast<jfloat>(cy),
                         static_cast<jfloat>(radius), static_cast<jint>(c0), static_cast<jint>(c1),
                         jtile);
  } else {
    std::vector<double> colors, stops;
    bool c_null = false, s_null = false;
    std::string tile;
    if (!call.AsDoubleArray(3, "colors", false, &c_null, &colors) ||
        !call.AsDoubleArray(4, "stops", true, &s_null, &stops) ||
        !call.AsString(5, &tile)) return;
    jobject jtile = LookupEnum(env, call, "android/graphics/Shader$TileMode",
                               "Landroid/graphics/Shader$TileMode;", kTileModeEntries,
                               sizeof(kTileModeEntries) / sizeof(kTileModeEntries[0]),
                               tile, "tile", g_sdk_int);
    if (!jtile) return;
    static jmethodID mid = env->GetMethodID(cls, "<init>", "(FFF[I[FLandroid/graphics/Shader$TileMode;)V");
    obj = env->NewObject(cls, mid, static_cast<jfloat>(cx), static_cast<jfloat>(cy),
                         static_cast<jfloat>(radius), ToJIntArray(env, colors),
                         s_null ? nullptr : ToJFloatArray(env, stops), jtile);
  }
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "RadialGradient"});
}

extern "C" void Drawing_SweepGradient_Ctor(nacre::NativeCall& call, void*) {
  double cx = 0, cy = 0;
  if (!call.AsDouble(0, "cx", &cx) || !call.AsDouble(1, "cy", &cy)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/SweepGradient");
  jobject obj = nullptr;
  if (call.ArgCount() >= 4 && call.IsNumberValue(call.Arg(2))) {
    int64_t c0 = 0, c1 = 0;
    if (!call.AsInt64(2, "color0", &c0) || !call.AsInt64(3, "color1", &c1)) return;
    static jmethodID mid = env->GetMethodID(cls, "<init>", "(FFII)V");
    obj = env->NewObject(cls, mid, static_cast<jfloat>(cx), static_cast<jfloat>(cy),
                         static_cast<jint>(c0), static_cast<jint>(c1));
  } else {
    std::vector<double> colors, positions;
    bool c_null = false, p_null = false;
    if (!call.AsDoubleArray(2, "colors", false, &c_null, &colors) ||
        !call.AsDoubleArray(3, "positions", true, &p_null, &positions)) return;
    static jmethodID mid = env->GetMethodID(cls, "<init>", "(FF[I[F)V");
    obj = env->NewObject(cls, mid, static_cast<jfloat>(cx), static_cast<jfloat>(cy),
                         ToJIntArray(env, colors), p_null ? nullptr : ToJFloatArray(env, positions));
  }
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "SweepGradient"});
}

extern "C" void Drawing_BitmapShader_Ctor(nacre::NativeCall& call, void*) {
  void* bmp = nullptr;
  std::string tx, ty;
  if (!call.AsNative(0, "Bitmap", false, "bitmap", &bmp) ||
      !call.AsString(1, &tx) || !call.AsString(2, &ty)) return;
  JNIEnv* env = NacreCurrentEnv();
  jobject jtx = LookupEnum(env, call, "android/graphics/Shader$TileMode",
                           "Landroid/graphics/Shader$TileMode;", kTileModeEntries,
                           sizeof(kTileModeEntries) / sizeof(kTileModeEntries[0]),
                           tx, "tileX", g_sdk_int);
  if (!jtx) return;
  jobject jty = LookupEnum(env, call, "android/graphics/Shader$TileMode",
                           "Landroid/graphics/Shader$TileMode;", kTileModeEntries,
                           sizeof(kTileModeEntries) / sizeof(kTileModeEntries[0]),
                           ty, "tileY", g_sdk_int);
  if (!jty) return;
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/BitmapShader");
  static jmethodID mid = env->GetMethodID(
      cls, "<init>", "(Landroid/graphics/Bitmap;Landroid/graphics/Shader$TileMode;Landroid/graphics/Shader$TileMode;)V");
  jobject obj = env->NewObject(cls, mid, NacreObject(env, bmp), jtx, jty);
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "BitmapShader"});
  call.Own("bitmap", call.Arg(0));
}

extern "C" void Drawing_ComposeShader_Ctor(nacre::NativeCall& call, void*) {
  void* s0 = nullptr;
  void* s1 = nullptr;
  std::string mode;
  if (!call.AsNative(0, "Shader", false, "shaderA", &s0) ||
      !call.AsNative(1, "Shader", false, "shaderB", &s1) ||
      !call.AsString(2, &mode)) return;
  JNIEnv* env = NacreCurrentEnv();
  jobject jmode = LookupPorterDuff(env, call, mode, "mode");
  if (!jmode) return;
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/ComposeShader");
  static jmethodID mid = env->GetMethodID(
      cls, "<init>", "(Landroid/graphics/Shader;Landroid/graphics/Shader;Landroid/graphics/PorterDuff$Mode;)V");
  jobject obj = env->NewObject(cls, mid, NacreObject(env, s0), NacreObject(env, s1), jmode);
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "ComposeShader"});
  call.Own("shaderA", call.Arg(0));
  call.Own("shaderB", call.Arg(1));
}

extern "C" void Drawing_PorterDuffColorFilter_Ctor(nacre::NativeCall& call, void*) {
  int64_t color = 0;
  std::string mode;
  if (!call.AsInt64(0, "color", &color) || !call.AsString(1, &mode)) return;
  JNIEnv* env = NacreCurrentEnv();
  jobject jmode = LookupPorterDuff(env, call, mode, "mode");
  if (!jmode) return;
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/PorterDuffColorFilter");
  static jmethodID mid = env->GetMethodID(cls, "<init>", "(ILandroid/graphics/PorterDuff$Mode;)V");
  jobject obj = env->NewObject(cls, mid, static_cast<jint>(color), jmode);
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "PorterDuffColorFilter"});
}

extern "C" void Drawing_ColorMatrix_Ctor(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/ColorMatrix");
  jobject obj = nullptr;
  if (call.ArgCount() == 0 || call.IsNullOrUndefined(0)) {
    static jmethodID mid = env->GetMethodID(cls, "<init>", "()V");
    obj = env->NewObject(cls, mid);
  } else {
    void* src = nullptr;
    if (TryNativePtr(call, 0, "android/graphics/ColorMatrix", &src)) {
      static jmethodID mid = env->GetMethodID(cls, "<init>", "(Landroid/graphics/ColorMatrix;)V");
      obj = env->NewObject(cls, mid, NacreObject(env, src));
    } else {
      std::vector<double> values;
      bool is_null = false;
      if (!call.AsDoubleArray(0, "array", false, &is_null, &values)) return;
      if (values.size() != 20) {
        call.ThrowTypeError("ColorMatrix: expected 20 numbers, got " +
                            std::to_string(values.size()));
        return;
      }
      static jmethodID mid = env->GetMethodID(cls, "<init>", "([F)V");
      obj = env->NewObject(cls, mid, ToJFloatArray(env, values));
    }
  }
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "ColorMatrix"});
}

extern "C" void Drawing_ColorMatrixColorFilter_Ctor(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/ColorMatrixColorFilter");
  jobject obj = nullptr;
  void* cm = nullptr;
  if (TryNativePtr(call, 0, "android/graphics/ColorMatrix", &cm)) {
    static jmethodID mid = env->GetMethodID(cls, "<init>", "(Landroid/graphics/ColorMatrix;)V");
    obj = env->NewObject(cls, mid, NacreObject(env, cm));
  } else {
    std::vector<double> values;
    bool is_null = false;
    if (!call.AsDoubleArray(0, "matrix", false, &is_null, &values)) return;
    if (values.size() != 20) {
      call.ThrowTypeError("ColorMatrixColorFilter: expected 20 numbers, got " +
                          std::to_string(values.size()));
      return;
    }
    static jmethodID mid = env->GetMethodID(cls, "<init>", "([F)V");
    obj = env->NewObject(cls, mid, ToJFloatArray(env, values));
  }
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "ColorMatrixColorFilter"});
}

extern "C" void Drawing_BlurMaskFilter_Ctor(nacre::NativeCall& call, void*) {
  double radius = 0;
  std::string style;
  if (!call.AsDouble(0, "radius", &radius) || !call.AsString(1, &style)) return;
  JNIEnv* env = NacreCurrentEnv();
  jobject jstyle = LookupEnum(env, call, "android/graphics/BlurMaskFilter$Blur",
                              "Landroid/graphics/BlurMaskFilter$Blur;", kBlurEntries,
                              sizeof(kBlurEntries) / sizeof(kBlurEntries[0]),
                              style, "style", g_sdk_int);
  if (!jstyle) return;
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/BlurMaskFilter");
  static jmethodID mid = env->GetMethodID(cls, "<init>", "(FLandroid/graphics/BlurMaskFilter$Blur;)V");
  jobject obj = env->NewObject(cls, mid, static_cast<jfloat>(radius), jstyle);
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "BlurMaskFilter"});
}

extern "C" void Drawing_Paint_Ctor(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/Paint");
  jobject obj = nullptr;
  if (call.ArgCount() == 0 || call.IsNullOrUndefined(0)) {
    static jmethodID mid = env->GetMethodID(cls, "<init>", "()V");
    obj = env->NewObject(cls, mid);
  } else {
    void* src = nullptr;
    if (TryNativePtr(call, 0, "android/graphics/Paint", &src)) {
      static jmethodID mid = env->GetMethodID(cls, "<init>", "(Landroid/graphics/Paint;)V");
      obj = env->NewObject(cls, mid, NacreObject(env, src));
    } else {
      int64_t flags = 0;
      if (!call.AsInt64(0, "flags", &flags)) return;
      static jmethodID mid = env->GetMethodID(cls, "<init>", "(I)V");
      obj = env->NewObject(cls, mid, static_cast<jint>(flags));
    }
  }
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "Paint"});
}

extern "C" void Drawing_Path_Ctor(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/Path");
  jobject obj = nullptr;
  if (call.ArgCount() >= 1 && !call.IsNullOrUndefined(0)) {
    void* src = nullptr;
    if (!call.AsNative(0, "Path", false, "src", &src)) return;
    static jmethodID mid = env->GetMethodID(cls, "<init>", "(Landroid/graphics/Path;)V");
    obj = env->NewObject(cls, mid, NacreObject(env, src));
  } else {
    static jmethodID mid = env->GetMethodID(cls, "<init>", "()V");
    obj = env->NewObject(cls, mid);
  }
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "Path"});
}

extern "C" void Drawing_Canvas_Ctor(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/Canvas");
  jobject obj = nullptr;
  void* bmp = nullptr;
  if (call.ArgCount() >= 1 && !call.IsNullOrUndefined(0)) {
    if (!call.AsNative(0, "Bitmap", false, "bitmap", &bmp)) return;
    static jmethodID mid = env->GetMethodID(cls, "<init>", "(Landroid/graphics/Bitmap;)V");
    obj = env->NewObject(cls, mid, NacreObject(env, bmp));
  } else {
    static jmethodID mid = env->GetMethodID(cls, "<init>", "()V");
    obj = env->NewObject(cls, mid);
  }
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "Canvas"});
  if (bmp) call.Own("bitmap", call.Arg(0));
}

extern "C" void Drawing_ColorDrawable_Ctor(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/drawable/ColorDrawable");
  jobject obj = nullptr;
  if (call.ArgCount() >= 1 && !call.IsNullOrUndefined(0)) {
    int64_t color = 0;
    if (!call.AsInt64(0, "color", &color)) return;
    static jmethodID mid = env->GetMethodID(cls, "<init>", "(I)V");
    obj = env->NewObject(cls, mid, static_cast<jint>(color));
  } else {
    static jmethodID mid = env->GetMethodID(cls, "<init>", "()V");
    obj = env->NewObject(cls, mid);
  }
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "ColorDrawable"});
}

extern "C" void Drawing_GradientDrawable_Ctor(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/drawable/GradientDrawable");
  jobject obj = nullptr;
  if (call.ArgCount() >= 2) {
    std::string orientation;
    std::vector<double> colors;
    bool c_null = false;
    if (!call.AsString(0, &orientation) ||
        !call.AsDoubleArray(1, "colors", false, &c_null, &colors)) return;
    jobject jorient = LookupEnum(env, call, "android/graphics/drawable/GradientDrawable$Orientation",
                                 "Landroid/graphics/drawable/GradientDrawable$Orientation;",
                                 kOrientationEntries,
                                 sizeof(kOrientationEntries) / sizeof(kOrientationEntries[0]),
                                 orientation, "orientation", g_sdk_int);
    if (!jorient) return;
    static jmethodID mid = env->GetMethodID(
        cls, "<init>", "(Landroid/graphics/drawable/GradientDrawable$Orientation;[I)V");
    obj = env->NewObject(cls, mid, jorient, ToJIntArray(env, colors));
  } else {
    static jmethodID mid = env->GetMethodID(cls, "<init>", "()V");
    obj = env->NewObject(cls, mid);
  }
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "GradientDrawable"});
}

extern "C" void Drawing_BitmapDrawable_Ctor(nacre::NativeCall& call, void*) {
  void* act_ptr = nullptr;
  void* bmp_ptr = nullptr;
  if (!call.AsNative(0, "Activity", false, "activity", &act_ptr) ||
      !call.AsNative(1, "Bitmap", false, "bitmap", &bmp_ptr)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass act_cls = NacreFindGlobalClass(env, "android/app/Activity");
  static jmethodID get_res = env->GetMethodID(act_cls, "getResources", "()Landroid/content/res/Resources;");
  jobject res = env->CallObjectMethod(NacreObject(env, act_ptr), get_res);
  if (NacreCheckJavaException(env, call)) return;
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/drawable/BitmapDrawable");
  static jmethodID mid = env->GetMethodID(
      cls, "<init>", "(Landroid/content/res/Resources;Landroid/graphics/Bitmap;)V");
  jobject obj = env->NewObject(cls, mid, res, NacreObject(env, bmp_ptr));
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "BitmapDrawable"});
  call.Own("bitmap", call.Arg(1));
}

extern "C" void Drawing_RippleDrawable_Ctor(nacre::NativeCall& call, void*) {
  void* color_ptr = nullptr;
  void* content_ptr = nullptr;
  void* mask_ptr = nullptr;
  if (!call.AsNative(0, "ColorStateList", false, "color", &color_ptr) ||
      !call.AsNative(1, "Drawable", true, "content", &content_ptr) ||
      !call.AsNative(2, "Drawable", true, "mask", &mask_ptr)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/drawable/RippleDrawable");
  static jmethodID mid = env->GetMethodID(
      cls, "<init>",
      "(Landroid/content/res/ColorStateList;Landroid/graphics/drawable/Drawable;Landroid/graphics/drawable/Drawable;)V");
  jobject obj = env->NewObject(
      cls, mid,
      NacreObject(env, color_ptr),
      content_ptr ? NacreObject(env, content_ptr) : nullptr,
      mask_ptr ? NacreObject(env, mask_ptr) : nullptr);
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "RippleDrawable"});
  call.Own("content", call.Arg(1));
  call.Own("mask", call.Arg(2));
}

namespace {

void RippleDrawable_RADIUS_AUTO_Get(nacre::NativeCall& call, void*) {
  call.ReturnInt(-1);
}

void RippleDrawable_radius_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "radius");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/drawable/RippleDrawable");
  static jmethodID mid = env->GetMethodID(cls, "getRadius", "()I");
  jint res = env->CallIntMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnInt(static_cast<int64_t>(res));
}

void RippleDrawable_radius_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "radius");
  if (!self) return;
  int64_t r = 0;
  if (!call.AsInt64(0, "radius", &r)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/drawable/RippleDrawable");
  static jmethodID mid = env->GetMethodID(cls, "setRadius", "(I)V");
  env->CallVoidMethod(self, mid, static_cast<jint>(r));
  NacreCheckJavaException(env, call);
}

void RippleDrawable_setColor(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "setColor");
  if (!self) return;
  void* color_ptr = nullptr;
  if (!call.AsNative(0, "ColorStateList", false, "color", &color_ptr)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/drawable/RippleDrawable");
  static jmethodID mid = env->GetMethodID(cls, "setColor", "(Landroid/content/res/ColorStateList;)V");
  env->CallVoidMethod(self, mid, NacreObject(env, color_ptr));
  NacreCheckJavaException(env, call);
}

}  // namespace

void RegisterDrawingHelpers(nacre::Engine* engine, int sdk_int) {
  g_sdk_int = sdk_int;
  engine->ExtendClass(
      "Rect",
      {
          {"left", Rect_left_Get, Rect_left_Set, nullptr},
          {"top", Rect_top_Get, Rect_top_Set, nullptr},
          {"right", Rect_right_Get, Rect_right_Set, nullptr},
          {"bottom", Rect_bottom_Get, Rect_bottom_Set, nullptr},
      },
      {{"set", Rect_set, nullptr}});
  engine->ExtendClass(
      "RectF",
      {
          {"left", RectF_left_Get, RectF_left_Set, nullptr},
          {"top", RectF_top_Get, RectF_top_Set, nullptr},
          {"right", RectF_right_Get, RectF_right_Set, nullptr},
          {"bottom", RectF_bottom_Get, RectF_bottom_Set, nullptr},
      },
      {{"set", RectF_set, nullptr}});
  engine->ExtendClass(
      "Matrix",
      {},
      {{"getValues", Matrix_getValues, nullptr}, {"setValues", Matrix_setValues, nullptr}});
  engine->ExtendClass(
      "ColorMatrix",
      {},
      {{"getArray", ColorMatrix_getArray, nullptr}, {"setValues", ColorMatrix_setValues, nullptr}});
  engine->ExtendClass(
      "Paint",
      {
          {"shader", Paint_shader_Get, Paint_shader_Set, nullptr},
          {"colorFilter", Paint_colorFilter_Get, Paint_colorFilter_Set, nullptr},
          {"maskFilter", Paint_maskFilter_Get, Paint_maskFilter_Set, nullptr},
      },
      {
          {"setShader", Paint_shader_Set, nullptr},
          {"setColorFilter", Paint_colorFilter_Set, nullptr},
          {"setMaskFilter", Paint_maskFilter_Set, nullptr},
      });
  engine->ExtendClass(
      "Bitmap",
      {},
      {{"compress", Bitmap_compress, nullptr}});
  engine->ExtendClass(
      "BitmapFactory",
      {},
      {},
      {},
      {{"decodeBlob", BitmapFactory_static_decodeBlob, nullptr}});
  engine->ExtendClass(
      "Canvas",
      {},
      {
          {"setBitmap", Canvas_setBitmap, nullptr},
          {"setMatrix", Canvas_setMatrix, nullptr},
          {"clipRect", Canvas_clipRect, nullptr},
          {"clipOutRect", Canvas_clipOutRect, nullptr},
          {"drawRect", Canvas_drawRect, nullptr},
          {"drawBitmap", Canvas_drawBitmap, nullptr},
      });
  engine->ExtendClass(
      "Drawable",
      {{"colorFilter", Drawable_colorFilter_Get, Drawable_colorFilter_Set, nullptr}},
      {{"setColorFilter", Drawable_colorFilter_Set, nullptr}});
  engine->ExtendClass(
      "GradientDrawable",
      {},
      {
          {"setColors", GradientDrawable_setColors, nullptr},
          {"getColors", GradientDrawable_getColors, nullptr},
          {"setCornerRadii", GradientDrawable_setCornerRadii, nullptr},
          {"getCornerRadii", GradientDrawable_getCornerRadii, nullptr},
          {"setColorList", GradientDrawable_setColorList, nullptr},
      });
  engine->ExtendClass(
      "View",
      {
          {"background", View_background_Get, View_background_Set, nullptr},
          {"foreground", View_foreground_Get, View_foreground_Set, nullptr},
          {"backgroundTintList", View_backgroundTintList_Get, View_backgroundTintList_Set, nullptr},
          {"foregroundTintList", View_foregroundTintList_Get, View_foregroundTintList_Set, nullptr},
      },
      {});

  nacre::NativeClassDef ripple;
  ripple.name = "RippleDrawable";
  ripple.super_name = "Drawable";
  ripple.constructable = true;
  ripple.ctor = Drawing_RippleDrawable_Ctor;
  ripple.static_properties = {
      {"RADIUS_AUTO", RippleDrawable_RADIUS_AUTO_Get, nullptr, nullptr},
  };
  ripple.properties = {
      {"radius", RippleDrawable_radius_Get, RippleDrawable_radius_Set, nullptr},
  };
  ripple.methods = {
      {"setColor", RippleDrawable_setColor, nullptr},
  };
  engine->RegisterClass(std::move(ripple));
}
