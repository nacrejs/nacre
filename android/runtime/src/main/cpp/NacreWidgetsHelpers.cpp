// Handwritten C++ JNI constructors and ExtendClass helpers for LayoutParams, ImageView,
// ScrollView/HorizontalScrollView, EditText, Activity soft input, and concrete class resolution.
#include "NacreWidgetsHelpers.h"

namespace {

template <typename ReadFn>
void ReadIntField(nacre::NativeCall& call, const char* cls_name, const char* field, ReadFn fn) {
  jobject self = NacreRequireSelf(call, field);
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  jclass cls = NacreFindGlobalClass(env, cls_name);
  jfieldID fid = env->GetFieldID(cls, field, "I");
  fn(env, self, fid);
}

void LpIntGet(nacre::NativeCall& call, const char* cls_name, const char* field) {
  ReadIntField(call, cls_name, field, [&](JNIEnv* env, jobject self, jfieldID fid) {
    call.ReturnInt(static_cast<int64_t>(env->GetIntField(self, fid)));
  });
}

void LpIntSet(nacre::NativeCall& call, const char* cls_name, const char* field) {
  int64_t v = 0;
  if (!call.AsInt64(0, field, &v)) return;
  ReadIntField(call, cls_name, field, [&](JNIEnv* env, jobject self, jfieldID fid) {
    env->SetIntField(self, fid, static_cast<jint>(v));
  });
}

const char* ResolveWrapClass(JNIEnv* env, void* ptr, const char* fallback) {
  static thread_local std::string buf;
  buf = NacreClassName(env, ptr);
  return buf.empty() ? fallback : buf.c_str();
}

// ---- LayoutParams fields ----
void LayoutParams_width_Get(nacre::NativeCall& c, void*) { LpIntGet(c, "android/view/ViewGroup$LayoutParams", "width"); }
void LayoutParams_width_Set(nacre::NativeCall& c, void*) { LpIntSet(c, "android/view/ViewGroup$LayoutParams", "width"); }
void LayoutParams_height_Get(nacre::NativeCall& c, void*) { LpIntGet(c, "android/view/ViewGroup$LayoutParams", "height"); }
void LayoutParams_height_Set(nacre::NativeCall& c, void*) { LpIntSet(c, "android/view/ViewGroup$LayoutParams", "height"); }

void MarginLayoutParams_left_Get(nacre::NativeCall& c, void*) { LpIntGet(c, "android/view/ViewGroup$MarginLayoutParams", "leftMargin"); }
void MarginLayoutParams_left_Set(nacre::NativeCall& c, void*) { LpIntSet(c, "android/view/ViewGroup$MarginLayoutParams", "leftMargin"); }
void MarginLayoutParams_top_Get(nacre::NativeCall& c, void*) { LpIntGet(c, "android/view/ViewGroup$MarginLayoutParams", "topMargin"); }
void MarginLayoutParams_top_Set(nacre::NativeCall& c, void*) { LpIntSet(c, "android/view/ViewGroup$MarginLayoutParams", "topMargin"); }
void MarginLayoutParams_right_Get(nacre::NativeCall& c, void*) { LpIntGet(c, "android/view/ViewGroup$MarginLayoutParams", "rightMargin"); }
void MarginLayoutParams_right_Set(nacre::NativeCall& c, void*) { LpIntSet(c, "android/view/ViewGroup$MarginLayoutParams", "rightMargin"); }
void MarginLayoutParams_bottom_Get(nacre::NativeCall& c, void*) { LpIntGet(c, "android/view/ViewGroup$MarginLayoutParams", "bottomMargin"); }
void MarginLayoutParams_bottom_Set(nacre::NativeCall& c, void*) { LpIntSet(c, "android/view/ViewGroup$MarginLayoutParams", "bottomMargin"); }

void LinearLayoutParams_gravity_Get(nacre::NativeCall& c, void*) { LpIntGet(c, "android/widget/LinearLayout$LayoutParams", "gravity"); }
void LinearLayoutParams_gravity_Set(nacre::NativeCall& c, void*) { LpIntSet(c, "android/widget/LinearLayout$LayoutParams", "gravity"); }

void LinearLayoutParams_weight_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "weight");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/widget/LinearLayout$LayoutParams");
  static jfieldID fid = env->GetFieldID(cls, "weight", "F");
  call.ReturnNumber(static_cast<double>(env->GetFloatField(self, fid)));
}

void LinearLayoutParams_weight_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "weight");
  if (!self) return;
  double v = 0;
  if (!call.AsDouble(0, "weight", &v)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/widget/LinearLayout$LayoutParams");
  static jfieldID fid = env->GetFieldID(cls, "weight", "F");
  env->SetFloatField(self, fid, static_cast<jfloat>(v));
}

void FrameLayoutParams_gravity_Get(nacre::NativeCall& c, void*) { LpIntGet(c, "android/widget/FrameLayout$LayoutParams", "gravity"); }
void FrameLayoutParams_gravity_Set(nacre::NativeCall& c, void*) { LpIntSet(c, "android/widget/FrameLayout$LayoutParams", "gravity"); }

// ---- Activity currentFocus (exact subclass) & soft input ----

void Activity_currentFocus_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "currentFocus");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/app/Activity");
  static jmethodID mid = env->GetMethodID(cls, "getCurrentFocus", "()Landroid/view/View;");
  jobject res = env->CallObjectMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  if (!res) { call.ReturnNull(); return; }
  void* ptr = NacreIntern(env, res);
  call.ReturnNative({ptr, ResolveWrapClass(env, ptr, "View")});
}

jobject GetInputMethodManager(JNIEnv* env, jobject activity) {
  static jclass ctx_cls = NacreFindGlobalClass(env, "android/content/Context");
  static jfieldID imm_service_fid =
      env->GetStaticFieldID(ctx_cls, "INPUT_METHOD_SERVICE", "Ljava/lang/String;");
  static jmethodID get_sys_service = env->GetMethodID(
      ctx_cls, "getSystemService", "(Ljava/lang/String;)Ljava/lang/Object;");
  jobject key = env->GetStaticObjectField(ctx_cls, imm_service_fid);
  return env->CallObjectMethod(activity, get_sys_service, key);
}

void Activity_hideSoftInput(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "hideSoftInput");
  if (!self) return;
  void* view_ptr = nullptr;
  if (call.ArgCount() >= 1 && !call.IsNullOrUndefined(0)) {
    if (!call.AsNative(0, "View", true, "view", &view_ptr)) return;
  }
  JNIEnv* env = NacreCurrentEnv();
  jobject imm = GetInputMethodManager(env, self);
  if (NacreCheckJavaException(env, call) || !imm) {
    call.ReturnBool(false);
    return;
  }

  jobject target_view = view_ptr ? NacreObject(env, view_ptr) : nullptr;
  if (!target_view) {
    static jclass act_cls = NacreFindGlobalClass(env, "android/app/Activity");
    static jmethodID cur_focus = env->GetMethodID(act_cls, "getCurrentFocus", "()Landroid/view/View;");
    target_view = env->CallObjectMethod(self, cur_focus);
    if (!target_view) {
      static jmethodID get_win = env->GetMethodID(act_cls, "getWindow", "()Landroid/view/Window;");
      jobject win = env->CallObjectMethod(self, get_win);
      if (win) {
        static jclass win_cls = NacreFindGlobalClass(env, "android/view/Window");
        static jmethodID get_decor = env->GetMethodID(win_cls, "getDecorView", "()Landroid/view/View;");
        target_view = env->CallObjectMethod(win, get_decor);
      }
    }
  }
  if (!target_view) {
    call.ReturnBool(false);
    return;
  }
  static jclass view_cls = NacreFindGlobalClass(env, "android/view/View");
  static jmethodID get_token = env->GetMethodID(view_cls, "getWindowToken", "()Landroid/os/IBinder;");
  jobject token = env->CallObjectMethod(target_view, get_token);
  if (!token) {
    call.ReturnBool(false);
    return;
  }
  static jclass imm_cls = NacreFindGlobalClass(env, "android/view/inputmethod/InputMethodManager");
  static jmethodID hide_mid =
      env->GetMethodID(imm_cls, "hideSoftInputFromWindow", "(Landroid/os/IBinder;I)Z");
  jboolean res = env->CallBooleanMethod(imm, hide_mid, token, 0);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void Activity_showSoftInput(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "showSoftInput");
  if (!self) return;
  void* view_ptr = nullptr;
  if (!call.AsNative(0, "View", false, "view", &view_ptr)) return;
  JNIEnv* env = NacreCurrentEnv();
  jobject imm = GetInputMethodManager(env, self);
  if (NacreCheckJavaException(env, call) || !imm) {
    call.ReturnBool(false);
    return;
  }
  static jclass imm_cls = NacreFindGlobalClass(env, "android/view/inputmethod/InputMethodManager");
  static jmethodID show_mid =
      env->GetMethodID(imm_cls, "showSoftInput", "(Landroid/view/View;I)Z");
  jboolean res = env->CallBooleanMethod(imm, show_mid, NacreObject(env, view_ptr), 0);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

// ---- View.layoutParams / View.findFocus / ViewGroup.addView ----

void View_findFocus(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "findFocus");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/View");
  static jmethodID mid = env->GetMethodID(cls, "findFocus", "()Landroid/view/View;");
  jobject res = env->CallObjectMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  if (!res) { call.ReturnNull(); return; }
  void* ptr = NacreIntern(env, res);
  call.ReturnNative({ptr, ResolveWrapClass(env, ptr, "View")});
}

void View_parent_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "parent");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass view_cls = NacreFindGlobalClass(env, "android/view/View");
  static jmethodID mid = env->GetMethodID(view_cls, "getParent", "()Landroid/view/ViewParent;");
  jobject res = env->CallObjectMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  if (!res || !env->IsInstanceOf(res, view_cls)) {
    if (res) env->DeleteLocalRef(res);
    call.ReturnNull();
    return;
  }
  void* ptr = NacreIntern(env, res);
  call.ReturnNative({ptr, ResolveWrapClass(env, ptr, "View")});
}

void View_getLocationInWindow(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "getLocationInWindow");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/View");
  static jmethodID mid = env->GetMethodID(cls, "getLocationInWindow", "([I)V");
  jintArray coords = env->NewIntArray(2);
  if (!coords) return;
  env->CallVoidMethod(self, mid, coords);
  if (NacreCheckJavaException(env, call)) {
    env->DeleteLocalRef(coords);
    return;
  }
  jint buf[2] = {0, 0};
  env->GetIntArrayRegion(coords, 0, 2, buf);
  env->DeleteLocalRef(coords);
  call.ReturnDoubleArray({static_cast<double>(buf[0]), static_cast<double>(buf[1])});
}

void View_layoutParams_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "layoutParams");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/View");
  static jmethodID mid =
      env->GetMethodID(cls, "getLayoutParams", "()Landroid/view/ViewGroup$LayoutParams;");
  jobject res = env->CallObjectMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  if (!res) { call.ReturnNull(); return; }
  void* ptr = NacreIntern(env, res);
  call.ReturnNative({ptr, ResolveWrapClass(env, ptr, "LayoutParams")});
}

void View_layoutParams_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "layoutParams");
  if (!self) return;
  void* lp = nullptr;
  if (!call.AsNativeSetter(0, "LayoutParams", true, "layoutParams", &lp)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/View");
  static jmethodID mid =
      env->GetMethodID(cls, "setLayoutParams", "(Landroid/view/ViewGroup$LayoutParams;)V");
  env->CallVoidMethod(self, mid, lp ? NacreObject(env, lp) : nullptr);
  if (NacreCheckJavaException(env, call)) return;
  call.Own("layoutParams", call.Arg(0));
}

void ViewGroup_addView(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "addView");
  if (!self) return;
  void* child = nullptr;
  if (!call.AsNative(0, "View", false, "child", &child)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/ViewGroup");
  if (call.ArgCount() >= 3) {
    int64_t idx = 0;
    void* lp = nullptr;
    if (!call.AsInt64(1, "index", &idx) || !call.AsNative(2, "LayoutParams", false, "params", &lp)) {
      return;
    }
    static jmethodID mid = env->GetMethodID(
        cls, "addView", "(Landroid/view/View;ILandroid/view/ViewGroup$LayoutParams;)V");
    env->CallVoidMethod(self, mid, NacreObject(env, child), static_cast<jint>(idx),
                        NacreObject(env, lp));
  } else if (call.ArgCount() == 2) {
    if (call.IsNumberValue(call.Arg(1))) {
      int64_t idx = 0;
      if (!call.AsInt64(1, "index", &idx)) return;
      static jmethodID mid = env->GetMethodID(cls, "addView", "(Landroid/view/View;I)V");
      env->CallVoidMethod(self, mid, NacreObject(env, child), static_cast<jint>(idx));
    } else {
      void* lp = nullptr;
      if (!call.AsNative(1, "LayoutParams", false, "params", &lp)) return;
      static jmethodID mid =
          env->GetMethodID(cls, "addView", "(Landroid/view/View;Landroid/view/ViewGroup$LayoutParams;)V");
      env->CallVoidMethod(self, mid, NacreObject(env, child), NacreObject(env, lp));
    }
  } else {
    static jmethodID mid = env->GetMethodID(cls, "addView", "(Landroid/view/View;)V");
    env->CallVoidMethod(self, mid, NacreObject(env, child));
  }
  if (NacreCheckJavaException(env, call)) return;
  call.OwnOne("children", call.Arg(0));
}

// ---- ImageView ----

void ImageView_drawable_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "drawable");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/widget/ImageView");
  static jmethodID mid =
      env->GetMethodID(cls, "getDrawable", "()Landroid/graphics/drawable/Drawable;");
  jobject res = env->CallObjectMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  if (!res) { call.ReturnNull(); return; }
  void* ptr = NacreIntern(env, res);
  call.ReturnNative({ptr, ResolveWrapClass(env, ptr, "Drawable")});
}

void ImageView_setImageBitmap(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "setImageBitmap");
  if (!self) return;
  void* bmp = nullptr;
  if (!call.AsNative(0, "Bitmap", true, "bitmap", &bmp)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/widget/ImageView");
  static jmethodID mid = env->GetMethodID(cls, "setImageBitmap", "(Landroid/graphics/Bitmap;)V");
  env->CallVoidMethod(self, mid, bmp ? NacreObject(env, bmp) : nullptr);
  if (NacreCheckJavaException(env, call)) return;
  call.Own("imageSource", call.Arg(0));
}

void SetImageDrawableCommon(nacre::NativeCall& call, bool is_setter) {
  jobject self = NacreRequireSelf(call, is_setter ? "drawable" : "setImageDrawable");
  if (!self) return;
  void* dr = nullptr;
  bool ok = is_setter
                ? call.AsNativeSetter(0, "Drawable", true, "drawable", &dr)
                : call.AsNative(0, "Drawable", true, "drawable", &dr);
  if (!ok) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/widget/ImageView");
  static jmethodID mid =
      env->GetMethodID(cls, "setImageDrawable", "(Landroid/graphics/drawable/Drawable;)V");
  env->CallVoidMethod(self, mid, dr ? NacreObject(env, dr) : nullptr);
  if (NacreCheckJavaException(env, call)) return;
  call.Own("imageSource", call.Arg(0));
}

void ImageView_drawable_Set(nacre::NativeCall& call, void*) {
  SetImageDrawableCommon(call, true);
}

void ImageView_setImageDrawable(nacre::NativeCall& call, void*) {
  SetImageDrawableCommon(call, false);
}

void TextView_inputType_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "inputType");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/widget/TextView");
  static jmethodID mid = env->GetMethodID(cls, "getInputType", "()I");
  jint res = env->CallIntMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnInt(static_cast<int64_t>(res));
}

void TextView_inputType_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "inputType");
  if (!self) return;
  int64_t raw0 = 0;
  if (!call.AsInt64(0, "inputType", &raw0)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass bridge_cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID suppress_mid = env->GetMethodID(bridge_cls, "setViewInputSuppressed", "(JZ)V");
  jlong self_id = static_cast<jlong>(reinterpret_cast<intptr_t>(call.SelfPtr()));
  env->CallVoidMethod(NacreBridge(), suppress_mid, self_id, JNI_TRUE);
  static jclass tv_cls = NacreFindGlobalClass(env, "android/widget/TextView");
  static jmethodID set_mid = env->GetMethodID(tv_cls, "setInputType", "(I)V");
  env->CallVoidMethod(self, set_mid, static_cast<jint>(raw0));
  jthrowable exc = env->ExceptionOccurred();
  if (exc) env->ExceptionClear();
  env->CallVoidMethod(NacreBridge(), suppress_mid, self_id, JNI_FALSE);
  if (exc) {
    env->Throw(exc);
    env->DeleteLocalRef(exc);
    NacreCheckJavaException(env, call);
    return;
  }
  NacreCheckJavaException(env, call);
}

}  // namespace

// ---- LayoutParams Constructors ----

extern "C" void Widgets_LayoutParams_Ctor(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/ViewGroup$LayoutParams");
  jobject obj = nullptr;
  if (call.ArgCount() == 1) {
    void* src = nullptr;
    if (!call.AsNative(0, "LayoutParams", false, "source", &src)) return;
    static jmethodID mid =
        env->GetMethodID(cls, "<init>", "(Landroid/view/ViewGroup$LayoutParams;)V");
    obj = env->NewObject(cls, mid, NacreObject(env, src));
  } else {
    int64_t w = 0, h = 0;
    if (!call.AsInt64(0, "width", &w) || !call.AsInt64(1, "height", &h)) return;
    static jmethodID mid = env->GetMethodID(cls, "<init>", "(II)V");
    obj = env->NewObject(cls, mid, static_cast<jint>(w), static_cast<jint>(h));
  }
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "LayoutParams"});
}

extern "C" void Widgets_MarginLayoutParams_Ctor(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/ViewGroup$MarginLayoutParams");
  jobject obj = nullptr;
  if (call.ArgCount() == 1) {
    void* src = nullptr;
    if (!call.AsNative(0, "LayoutParams", false, "source", &src)) return;
    static jmethodID mid =
        env->GetMethodID(cls, "<init>", "(Landroid/view/ViewGroup$LayoutParams;)V");
    obj = env->NewObject(cls, mid, NacreObject(env, src));
  } else {
    int64_t w = 0, h = 0;
    if (!call.AsInt64(0, "width", &w) || !call.AsInt64(1, "height", &h)) return;
    static jmethodID mid = env->GetMethodID(cls, "<init>", "(II)V");
    obj = env->NewObject(cls, mid, static_cast<jint>(w), static_cast<jint>(h));
  }
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "MarginLayoutParams"});
}

extern "C" void Widgets_LinearLayoutParams_Ctor(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/widget/LinearLayout$LayoutParams");
  jobject obj = nullptr;
  if (call.ArgCount() == 1) {
    void* src = nullptr;
    if (!call.AsNative(0, "LayoutParams", false, "source", &src)) return;
    static jmethodID mid =
        env->GetMethodID(cls, "<init>", "(Landroid/view/ViewGroup$LayoutParams;)V");
    obj = env->NewObject(cls, mid, NacreObject(env, src));
  } else if (call.ArgCount() >= 3) {
    int64_t w = 0, h = 0;
    double weight = 0;
    if (!call.AsInt64(0, "width", &w) || !call.AsInt64(1, "height", &h) ||
        !call.AsDouble(2, "weight", &weight)) return;
    static jmethodID mid = env->GetMethodID(cls, "<init>", "(IIF)V");
    obj = env->NewObject(cls, mid, static_cast<jint>(w), static_cast<jint>(h),
                         static_cast<jfloat>(weight));
  } else {
    int64_t w = 0, h = 0;
    if (!call.AsInt64(0, "width", &w) || !call.AsInt64(1, "height", &h)) return;
    static jmethodID mid = env->GetMethodID(cls, "<init>", "(II)V");
    obj = env->NewObject(cls, mid, static_cast<jint>(w), static_cast<jint>(h));
  }
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "LinearLayoutParams"});
}

extern "C" void Widgets_FrameLayoutParams_Ctor(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/widget/FrameLayout$LayoutParams");
  jobject obj = nullptr;
  if (call.ArgCount() == 1) {
    void* src = nullptr;
    if (!call.AsNative(0, "LayoutParams", false, "source", &src)) return;
    static jmethodID mid =
        env->GetMethodID(cls, "<init>", "(Landroid/view/ViewGroup$LayoutParams;)V");
    obj = env->NewObject(cls, mid, NacreObject(env, src));
  } else if (call.ArgCount() >= 3) {
    int64_t w = 0, h = 0, gravity = 0;
    if (!call.AsInt64(0, "width", &w) || !call.AsInt64(1, "height", &h) ||
        !call.AsInt64(2, "gravity", &gravity)) return;
    static jmethodID mid = env->GetMethodID(cls, "<init>", "(III)V");
    obj = env->NewObject(cls, mid, static_cast<jint>(w), static_cast<jint>(h),
                         static_cast<jint>(gravity));
  } else {
    int64_t w = 0, h = 0;
    if (!call.AsInt64(0, "width", &w) || !call.AsInt64(1, "height", &h)) return;
    static jmethodID mid = env->GetMethodID(cls, "<init>", "(II)V");
    obj = env->NewObject(cls, mid, static_cast<jint>(w), static_cast<jint>(h));
  }
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "FrameLayoutParams"});
}

void RegisterWidgetsHelpers(nacre::Engine* engine, int) {
  engine->ExtendClass(
      "LayoutParams",
      {
          {"width", LayoutParams_width_Get, LayoutParams_width_Set, nullptr},
          {"height", LayoutParams_height_Get, LayoutParams_height_Set, nullptr},
      },
      {});
  engine->ExtendClass(
      "MarginLayoutParams",
      {
          {"leftMargin", MarginLayoutParams_left_Get, MarginLayoutParams_left_Set, nullptr},
          {"topMargin", MarginLayoutParams_top_Get, MarginLayoutParams_top_Set, nullptr},
          {"rightMargin", MarginLayoutParams_right_Get, MarginLayoutParams_right_Set, nullptr},
          {"bottomMargin", MarginLayoutParams_bottom_Get, MarginLayoutParams_bottom_Set, nullptr},
      },
      {});
  engine->ExtendClass(
      "LinearLayoutParams",
      {
          {"weight", LinearLayoutParams_weight_Get, LinearLayoutParams_weight_Set, nullptr},
          {"gravity", LinearLayoutParams_gravity_Get, LinearLayoutParams_gravity_Set, nullptr},
      },
      {});
  engine->ExtendClass(
      "FrameLayoutParams",
      {
          {"gravity", FrameLayoutParams_gravity_Get, FrameLayoutParams_gravity_Set, nullptr},
      },
      {});
  engine->ExtendClass(
      "Activity",
      {
          {"currentFocus", Activity_currentFocus_Get, nullptr, nullptr},
      },
      {
          {"hideSoftInput", Activity_hideSoftInput, nullptr},
          {"showSoftInput", Activity_showSoftInput, nullptr},
      });
  engine->ExtendClass(
      "View",
      {
          {"layoutParams", View_layoutParams_Get, View_layoutParams_Set, nullptr},
          {"parent", View_parent_Get, nullptr, nullptr},
      },
      {
          {"findFocus", View_findFocus, nullptr},
          {"getLocationInWindow", View_getLocationInWindow, nullptr},
      });
  engine->ExtendClass(
      "ViewGroup",
      {},
      {
          {"addView", ViewGroup_addView, nullptr},
      });
  engine->ExtendClass(
      "TextView",
      {
          {"inputType", TextView_inputType_Get, TextView_inputType_Set, nullptr},
      },
      {});
  engine->ExtendClass(
      "ImageView",
      {
          {"drawable", ImageView_drawable_Get, ImageView_drawable_Set, nullptr},
      },
      {
          {"setImageBitmap", ImageView_setImageBitmap, nullptr},
          {"setImageDrawable", ImageView_setImageDrawable, nullptr},
      });
}
