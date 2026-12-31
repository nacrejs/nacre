// C++ V8 bindings for View.generateViewId, ConstraintLayout / ConstraintLayoutParams,
// LinearLayoutManager, GridLayoutManager, StaggeredGridLayoutManager, RecyclerAdapter, and RecyclerView.
#include "NacreListsLayoutHelpers.h"

namespace {

int OrientationFromArg(nacre::NativeCall& call, int idx, const char* what, int fallback, bool* ok) {
  *ok = true;
  if (idx >= call.ArgCount() || call.IsNullOrUndefined(idx)) return fallback;
  std::string s;
  if (!call.AsString(idx, &s)) { *ok = false; return fallback; }
  if (s == "horizontal") return 0;
  if (s == "vertical") return 1;
  call.ThrowTypeError(std::string(what) + " has no value \"" + s + "\"; expected one of: horizontal / vertical");
  *ok = false;
  return fallback;
}

const char* OrientationToName(jint v) { return v == 0 ? "horizontal" : "vertical"; }

// ---- View.generateViewId() ----

void View_static_generateViewId(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/View");
  static jmethodID mid = env->GetStaticMethodID(cls, "generateViewId", "()I");
  jint res = env->CallStaticIntMethod(cls, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnInt(static_cast<int64_t>(res));
}

// ---- ConstraintLayoutParams (table-driven fields) ----

constexpr const char* kClpClass = "androidx/constraintlayout/widget/ConstraintLayout$LayoutParams";

void ClpIntGet(nacre::NativeCall& call, void* data) {
  const char* field = static_cast<const char*>(data);
  jobject self = NacreRequireSelf(call, field);
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kClpClass);
  jfieldID fid = env->GetFieldID(cls, field, "I");
  call.ReturnInt(static_cast<int64_t>(env->GetIntField(self, fid)));
}

void ClpIntSet(nacre::NativeCall& call, void* data) {
  const char* field = static_cast<const char*>(data);
  jobject self = NacreRequireSelf(call, field);
  if (!self) return;
  int64_t v = 0;
  if (!call.AsInt64(0, field, &v)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kClpClass);
  jfieldID fid = env->GetFieldID(cls, field, "I");
  env->SetIntField(self, fid, static_cast<jint>(v));
}

void ClpFloatGet(nacre::NativeCall& call, void* data) {
  const char* field = static_cast<const char*>(data);
  jobject self = NacreRequireSelf(call, field);
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kClpClass);
  jfieldID fid = env->GetFieldID(cls, field, "F");
  call.ReturnNumber(static_cast<double>(env->GetFloatField(self, fid)));
}

void ClpFloatSet(nacre::NativeCall& call, void* data) {
  const char* field = static_cast<const char*>(data);
  jobject self = NacreRequireSelf(call, field);
  if (!self) return;
  double v = 0;
  if (!call.AsDouble(0, field, &v)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kClpClass);
  jfieldID fid = env->GetFieldID(cls, field, "F");
  env->SetFloatField(self, fid, static_cast<jfloat>(v));
}

void ClpBoolGet(nacre::NativeCall& call, void* data) {
  const char* field = static_cast<const char*>(data);
  jobject self = NacreRequireSelf(call, field);
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kClpClass);
  jfieldID fid = env->GetFieldID(cls, field, "Z");
  call.ReturnBool(env->GetBooleanField(self, fid) == JNI_TRUE);
}

void ClpBoolSet(nacre::NativeCall& call, void* data) {
  const char* field = static_cast<const char*>(data);
  jobject self = NacreRequireSelf(call, field);
  if (!self) return;
  bool v = false;
  if (!call.AsBool(0, &v)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kClpClass);
  jfieldID fid = env->GetFieldID(cls, field, "Z");
  env->SetBooleanField(self, fid, v ? JNI_TRUE : JNI_FALSE);
}

void ClpStringGet(nacre::NativeCall& call, void* data) {
  const char* field = static_cast<const char*>(data);
  jobject self = NacreRequireSelf(call, field);
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kClpClass);
  jfieldID fid = env->GetFieldID(cls, field, "Ljava/lang/String;");
  jobject res = env->GetObjectField(self, fid);
  if (!res) { call.ReturnNull(); return; }
  call.ReturnUtf16(NacreFromCharSequence(env, res));
}

void ClpStringSet(nacre::NativeCall& call, void* data) {
  const char* field = static_cast<const char*>(data);
  jobject self = NacreRequireSelf(call, field);
  if (!self) return;
  bool is_null = false;
  std::u16string v;
  if (!call.AsUtf16OrNull(0, &is_null, &v)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kClpClass);
  jfieldID fid = env->GetFieldID(cls, field, "Ljava/lang/String;");
  env->SetObjectField(self, fid, is_null ? nullptr : NacreToJString(env, v));
}

void ClpConstGet(nacre::NativeCall& call, void* data) {
  const char* field = static_cast<const char*>(data);
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kClpClass);
  jfieldID fid = env->GetStaticFieldID(cls, field, "I");
  call.ReturnInt(static_cast<int64_t>(env->GetStaticIntField(cls, fid)));
}

void Clp_validate(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "validate");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kClpClass);
  static jmethodID mid = env->GetMethodID(cls, "validate", "()V");
  env->CallVoidMethod(self, mid);
  NacreCheckJavaException(env, call);
}

void Clp_Ctor(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kClpClass);
  jobject obj = nullptr;
  if (call.ArgCount() == 1) {
    void* src = nullptr;
    if (!call.AsNative(0, "LayoutParams", false, "source", &src)) return;
    static jmethodID mid = env->GetMethodID(cls, "<init>", "(Landroid/view/ViewGroup$LayoutParams;)V");
    obj = env->NewObject(cls, mid, NacreObject(env, src));
  } else {
    int64_t w = 0, h = 0;
    if (!call.AsInt64(0, "width", &w) || !call.AsInt64(1, "height", &h)) return;
    static jmethodID mid = env->GetMethodID(cls, "<init>", "(II)V");
    obj = env->NewObject(cls, mid, static_cast<jint>(w), static_cast<jint>(h));
  }
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "ConstraintLayoutParams"});
}

// ---- ConstraintLayout ----

constexpr const char* kClClass = "androidx/constraintlayout/widget/ConstraintLayout";
constexpr const char* kClHostClass = "nacre/runtime/NacreConstraintLayout";

void ConstraintLayout_Ctor(nacre::NativeCall& call, void*) {
  void* act = nullptr;
  if (!call.AsNative(0, "Activity", false, "activity", &act)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kClHostClass);
  static jmethodID mid = env->GetMethodID(cls, "<init>", "(Landroid/content/Context;)V");
  jobject obj = env->NewObject(cls, mid, NacreObject(env, act));
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreInternOwned(env, obj, act), "ConstraintLayout"});
}

void ClIntPropGet(nacre::NativeCall& call, const char* getter) {
  jobject self = NacreRequireSelf(call, getter);
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kClClass);
  jmethodID mid = env->GetMethodID(cls, getter, "()I");
  jint res = env->CallIntMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnInt(static_cast<int64_t>(res));
}

void ClIntPropSet(nacre::NativeCall& call, const char* setter) {
  jobject self = NacreRequireSelf(call, setter);
  if (!self) return;
  int64_t v = 0;
  if (!call.AsInt64(0, setter, &v)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kClClass);
  jmethodID mid = env->GetMethodID(cls, setter, "(I)V");
  env->CallVoidMethod(self, mid, static_cast<jint>(v));
  NacreCheckJavaException(env, call);
}

void Cl_minWidth_Get(nacre::NativeCall& c, void*) { ClIntPropGet(c, "getMinWidth"); }
void Cl_minWidth_Set(nacre::NativeCall& c, void*) { ClIntPropSet(c, "setMinWidth"); }
void Cl_minHeight_Get(nacre::NativeCall& c, void*) { ClIntPropGet(c, "getMinHeight"); }
void Cl_minHeight_Set(nacre::NativeCall& c, void*) { ClIntPropSet(c, "setMinHeight"); }
void Cl_maxWidth_Get(nacre::NativeCall& c, void*) { ClIntPropGet(c, "getMaxWidth"); }
void Cl_maxWidth_Set(nacre::NativeCall& c, void*) { ClIntPropSet(c, "setMaxWidth"); }
void Cl_maxHeight_Get(nacre::NativeCall& c, void*) { ClIntPropGet(c, "getMaxHeight"); }
void Cl_maxHeight_Set(nacre::NativeCall& c, void*) { ClIntPropSet(c, "setMaxHeight"); }
void Cl_opt_Get(nacre::NativeCall& c, void*) { ClIntPropGet(c, "getOptimizationLevel"); }
void Cl_opt_Set(nacre::NativeCall& c, void*) { ClIntPropSet(c, "setOptimizationLevel"); }

void Cl_getViewById(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "getViewById");
  if (!self) return;
  int64_t id = 0;
  if (!call.AsInt64(0, "id", &id)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kClClass);
  static jmethodID mid = env->GetMethodID(cls, "getViewById", "(I)Landroid/view/View;");
  jobject res = env->CallObjectMethod(self, mid, static_cast<jint>(id));
  if (NacreCheckJavaException(env, call)) return;
  if (!res) { call.ReturnNull(); return; }
  void* ptr = NacreIntern(env, res);
  std::string cname = NacreClassName(env, ptr);
  call.ReturnNative({ptr, cname.empty() ? "View" : cname});
}

// ---- LayoutManagers ----

constexpr const char* kLlmClass = "androidx/recyclerview/widget/LinearLayoutManager";
constexpr const char* kGlmClass = "androidx/recyclerview/widget/GridLayoutManager";
constexpr const char* kSglmClass = "androidx/recyclerview/widget/StaggeredGridLayoutManager";

void Llm_Ctor(nacre::NativeCall& call, void*) {
  void* act = nullptr;
  if (!call.AsNative(0, "Activity", false, "activity", &act)) return;
  bool ok = true;
  int orientation = OrientationFromArg(call, 1, "orientation", 1, &ok);
  if (!ok) return;
  bool reverse = false;
  if (call.ArgCount() >= 3 && !call.IsNullOrUndefined(2)) {
    if (!call.AsBool(2, &reverse)) return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kLlmClass);
  static jmethodID mid = env->GetMethodID(cls, "<init>", "(Landroid/content/Context;IZ)V");
  jobject obj = env->NewObject(cls, mid, NacreObject(env, act),
                               static_cast<jint>(orientation), reverse ? JNI_TRUE : JNI_FALSE);
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "LinearLayoutManager"});
}

void Llm_orientation_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "orientation");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kLlmClass);
  static jmethodID mid = env->GetMethodID(cls, "getOrientation", "()I");
  jint res = env->CallIntMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnString(OrientationToName(res));
}

void Llm_orientation_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "orientation");
  if (!self) return;
  bool ok = true;
  int v = OrientationFromArg(call, 0, "orientation", 1, &ok);
  if (!ok) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kLlmClass);
  static jmethodID mid = env->GetMethodID(cls, "setOrientation", "(I)V");
  env->CallVoidMethod(self, mid, static_cast<jint>(v));
  NacreCheckJavaException(env, call);
}

void Llm_reverseLayout_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "reverseLayout");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kLlmClass);
  static jmethodID mid = env->GetMethodID(cls, "getReverseLayout", "()Z");
  call.ReturnBool(env->CallBooleanMethod(self, mid) == JNI_TRUE);
}

void Llm_reverseLayout_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "reverseLayout");
  if (!self) return;
  bool v = false;
  if (!call.AsBool(0, &v)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kLlmClass);
  static jmethodID mid = env->GetMethodID(cls, "setReverseLayout", "(Z)V");
  env->CallVoidMethod(self, mid, v ? JNI_TRUE : JNI_FALSE);
}

void Llm_stackFromEnd_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "stackFromEnd");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kLlmClass);
  static jmethodID mid = env->GetMethodID(cls, "getStackFromEnd", "()Z");
  call.ReturnBool(env->CallBooleanMethod(self, mid) == JNI_TRUE);
}

void Llm_stackFromEnd_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "stackFromEnd");
  if (!self) return;
  bool v = false;
  if (!call.AsBool(0, &v)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kLlmClass);
  static jmethodID mid = env->GetMethodID(cls, "setStackFromEnd", "(Z)V");
  env->CallVoidMethod(self, mid, v ? JNI_TRUE : JNI_FALSE);
}

void LlmIntPosCall(nacre::NativeCall& call, void* data) {
  const char* name = static_cast<const char*>(data);
  jobject self = NacreRequireSelf(call, name);
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kLlmClass);
  jmethodID mid = env->GetMethodID(cls, name, "()I");
  jint res = env->CallIntMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnInt(static_cast<int64_t>(res));
}

void Llm_scrollToPositionWithOffset(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "scrollToPositionWithOffset");
  if (!self) return;
  int64_t pos = 0, off = 0;
  if (!call.AsInt64(0, "position", &pos) || !call.AsInt64(1, "offset", &off)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kLlmClass);
  static jmethodID mid = env->GetMethodID(cls, "scrollToPositionWithOffset", "(II)V");
  env->CallVoidMethod(self, mid, static_cast<jint>(pos), static_cast<jint>(off));
  NacreCheckJavaException(env, call);
}

void Glm_Ctor(nacre::NativeCall& call, void*) {
  void* act = nullptr;
  int64_t span = 0;
  if (!call.AsNative(0, "Activity", false, "activity", &act) ||
      !call.AsInt64(1, "spanCount", &span)) return;
  bool ok = true;
  int orientation = OrientationFromArg(call, 2, "orientation", 1, &ok);
  if (!ok) return;
  bool reverse = false;
  if (call.ArgCount() >= 4 && !call.IsNullOrUndefined(3)) {
    if (!call.AsBool(3, &reverse)) return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kGlmClass);
  static jmethodID mid = env->GetMethodID(cls, "<init>", "(Landroid/content/Context;IIZ)V");
  jobject obj = env->NewObject(cls, mid, NacreObject(env, act), static_cast<jint>(span),
                               static_cast<jint>(orientation), reverse ? JNI_TRUE : JNI_FALSE);
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "GridLayoutManager"});
}

void Glm_spanCount_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "spanCount");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kGlmClass);
  static jmethodID mid = env->GetMethodID(cls, "getSpanCount", "()I");
  call.ReturnInt(static_cast<int64_t>(env->CallIntMethod(self, mid)));
}

void Glm_spanCount_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "spanCount");
  if (!self) return;
  int64_t v = 0;
  if (!call.AsInt64(0, "spanCount", &v)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kGlmClass);
  static jmethodID mid = env->GetMethodID(cls, "setSpanCount", "(I)V");
  env->CallVoidMethod(self, mid, static_cast<jint>(v));
  NacreCheckJavaException(env, call);
}

void Sglm_Ctor(nacre::NativeCall& call, void*) {
  int64_t span = 0;
  if (!call.AsInt64(0, "spanCount", &span)) return;
  bool ok = true;
  int orientation = OrientationFromArg(call, 1, "orientation", 1, &ok);
  if (!ok) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kSglmClass);
  static jmethodID mid = env->GetMethodID(cls, "<init>", "(II)V");
  jobject obj = env->NewObject(cls, mid, static_cast<jint>(span), static_cast<jint>(orientation));
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "StaggeredGridLayoutManager"});
}

void Sglm_spanCount_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "spanCount");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kSglmClass);
  static jmethodID mid = env->GetMethodID(cls, "getSpanCount", "()I");
  call.ReturnInt(static_cast<int64_t>(env->CallIntMethod(self, mid)));
}

void Sglm_spanCount_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "spanCount");
  if (!self) return;
  int64_t v = 0;
  if (!call.AsInt64(0, "spanCount", &v)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kSglmClass);
  static jmethodID mid = env->GetMethodID(cls, "setSpanCount", "(I)V");
  env->CallVoidMethod(self, mid, static_cast<jint>(v));
  NacreCheckJavaException(env, call);
}

void Sglm_orientation_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "orientation");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kSglmClass);
  static jmethodID mid = env->GetMethodID(cls, "getOrientation", "()I");
  call.ReturnString(OrientationToName(env->CallIntMethod(self, mid)));
}

void Sglm_orientation_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "orientation");
  if (!self) return;
  bool ok = true;
  int v = OrientationFromArg(call, 0, "orientation", 1, &ok);
  if (!ok) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kSglmClass);
  static jmethodID mid = env->GetMethodID(cls, "setOrientation", "(I)V");
  env->CallVoidMethod(self, mid, static_cast<jint>(v));
  NacreCheckJavaException(env, call);
}

void Sglm_reverseLayout_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "reverseLayout");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kSglmClass);
  static jmethodID mid = env->GetMethodID(cls, "getReverseLayout", "()Z");
  call.ReturnBool(env->CallBooleanMethod(self, mid) == JNI_TRUE);
}

void Sglm_reverseLayout_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "reverseLayout");
  if (!self) return;
  bool v = false;
  if (!call.AsBool(0, &v)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kSglmClass);
  static jmethodID mid = env->GetMethodID(cls, "setReverseLayout", "(Z)V");
  env->CallVoidMethod(self, mid, v ? JNI_TRUE : JNI_FALSE);
}

void Sglm_scrollToPositionWithOffset(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "scrollToPositionWithOffset");
  if (!self) return;
  int64_t pos = 0, off = 0;
  if (!call.AsInt64(0, "position", &pos) || !call.AsInt64(1, "offset", &off)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kSglmClass);
  static jmethodID mid = env->GetMethodID(cls, "scrollToPositionWithOffset", "(II)V");
  env->CallVoidMethod(self, mid, static_cast<jint>(pos), static_cast<jint>(off));
  NacreCheckJavaException(env, call);
}

// ---- RecyclerAdapter ----

void RecyclerAdapter_Ctor(nacre::NativeCall& call, void*) {
  int64_t count = 0;
  int create_cb = 0, bind_cb = 0, recycle_cb = 0, view_type_cb = 0, item_id_cb = 0;
  bool has_stable_ids = false;
  if (!call.AsInt64(0, "itemCount", &count) ||
      !call.AsCallback(1, false, &create_cb) ||
      !call.AsCallback(2, false, &bind_cb)) return;
  if (call.ArgCount() >= 4 && !call.IsNullOrUndefined(3)) {
    if (!call.AsCallback(3, false, &recycle_cb)) return;
  }
  if (call.ArgCount() >= 5 && !call.IsNullOrUndefined(4)) {
    if (!call.AsCallback(4, false, &view_type_cb)) return;
  }
  if (call.ArgCount() >= 6 && !call.IsNullOrUndefined(5)) {
    if (!call.AsBool(5, &has_stable_ids)) return;
  }
  if (call.ArgCount() >= 7 && !call.IsNullOrUndefined(6)) {
    if (!call.AsCallback(6, false, &item_id_cb)) return;
  }
  jobject bridge = NacreBridge();
  if (!bridge) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(
      cls, "createRecyclerAdapter", "(IIIIIZI)Lnacre/runtime/NacreRecyclerAdapter;");
  jobject obj = env->CallObjectMethod(
      bridge, mid, static_cast<jint>(create_cb), static_cast<jint>(bind_cb),
      static_cast<jint>(recycle_cb), static_cast<jint>(view_type_cb),
      static_cast<jint>(item_id_cb), has_stable_ids ? JNI_TRUE : JNI_FALSE,
      static_cast<jint>(count));
  if (NacreCheckJavaException(env, call) || !obj) {
    NacreReleaseCallback(create_cb);
    NacreReleaseCallback(bind_cb);
    if (recycle_cb > 0) NacreReleaseCallback(recycle_cb);
    if (view_type_cb > 0) NacreReleaseCallback(view_type_cb);
    if (item_id_cb > 0) NacreReleaseCallback(item_id_cb);
    return;
  }
  call.BindSelf({NacreIntern(env, obj), "RecyclerAdapter"});
}

void RecyclerAdapter_deliverCreatedView(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "_deliverCreatedView");
  jobject bridge = NacreBridge();
  if (!self || !bridge) return;
  int64_t slot_id = 0, view_key = 0;
  void* view_ptr = nullptr;
  if (!call.AsInt64(0, "slotId", &slot_id) ||
      !call.AsNative(1, "View", false, "view", &view_ptr) ||
      !call.AsInt64(2, "viewKey", &view_key)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "recyclerDeliverCreatedView", "(JIJI)V");
  jlong adapter_id = reinterpret_cast<jlong>(reinterpret_cast<intptr_t>(call.SelfPtr()));
  jlong view_id = reinterpret_cast<jlong>(reinterpret_cast<intptr_t>(view_ptr));
  env->CallVoidMethod(bridge, mid, adapter_id, static_cast<jint>(slot_id), view_id,
                      static_cast<jint>(view_key));
  NacreCheckJavaException(env, call);
}

void RecyclerAdapter_setViewTypeResult(nacre::NativeCall& call, void*) {
  jobject bridge = NacreBridge();
  if (!bridge) return;
  int64_t vt = 0;
  if (!call.AsInt64(0, "viewType", &vt)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "recyclerSetPendingViewType", "(I)V");
  env->CallVoidMethod(bridge, mid, static_cast<jint>(vt));
  NacreCheckJavaException(env, call);
}

void RecyclerAdapter_setItemIdResult(nacre::NativeCall& call, void*) {
  jobject bridge = NacreBridge();
  if (!bridge) return;
  int64_t item_id = -1;
  if (!call.AsInt64(0, "itemId", &item_id)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "recyclerSetPendingItemId", "(J)V");
  env->CallVoidMethod(bridge, mid, static_cast<jlong>(item_id));
  NacreCheckJavaException(env, call);
}

void RecyclerAdapter_hasStableIds_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "hasStableIds");
  jobject bridge = NacreBridge();
  if (!self || !bridge) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "recyclerHasStableIds", "(J)Z");
  jlong id = reinterpret_cast<jlong>(reinterpret_cast<intptr_t>(call.SelfPtr()));
  call.ReturnBool(env->CallBooleanMethod(bridge, mid, id) == JNI_TRUE);
}

void RecyclerAdapter_hasStableIds_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "hasStableIds");
  jobject bridge = NacreBridge();
  if (!self || !bridge) return;
  bool has = false;
  if (!call.AsBool(0, &has)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "recyclerSetHasStableIds", "(JZ)V");
  jlong id = reinterpret_cast<jlong>(reinterpret_cast<intptr_t>(call.SelfPtr()));
  env->CallVoidMethod(bridge, mid, id, has ? JNI_TRUE : JNI_FALSE);
  NacreCheckJavaException(env, call);
}

void RecyclerAdapter_getItemId(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "getItemId");
  jobject bridge = NacreBridge();
  if (!self || !bridge) return;
  int64_t pos = 0;
  if (!call.AsInt64(0, "position", &pos)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "recyclerGetItemId", "(JI)J");
  jlong id = reinterpret_cast<jlong>(reinterpret_cast<intptr_t>(call.SelfPtr()));
  jlong res = env->CallLongMethod(bridge, mid, id, static_cast<jint>(pos));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnNumber(static_cast<double>(res));
}

void RecyclerAdapter_itemCount_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "itemCount");
  jobject bridge = NacreBridge();
  if (!self || !bridge) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "recyclerItemCount", "(J)I");
  jlong id = reinterpret_cast<jlong>(reinterpret_cast<intptr_t>(call.SelfPtr()));
  call.ReturnInt(static_cast<int64_t>(env->CallIntMethod(bridge, mid, id)));
}

void RecyclerAdapter_itemCount_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "itemCount");
  jobject bridge = NacreBridge();
  if (!self || !bridge) return;
  int64_t count = 0;
  if (!call.AsInt64(0, "itemCount", &count)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "recyclerUpdateItemCount", "(JI)V");
  jlong id = reinterpret_cast<jlong>(reinterpret_cast<intptr_t>(call.SelfPtr()));
  env->CallVoidMethod(bridge, mid, id, static_cast<jint>(count));
  NacreCheckJavaException(env, call);
}

void RecyclerAdapter_Notify(nacre::NativeCall& call, void* data) {
  const char* op = static_cast<const char*>(data);
  jobject self = NacreRequireSelf(call, op);
  jobject bridge = NacreBridge();
  if (!self || !bridge) return;
  int64_t a0 = 0, a1 = 0;
  if (strcmp(op, "dataSetChanged") != 0 && strcmp(op, "dispose") != 0) {
    if (!call.AsInt64(0, "position", &a0)) return;
    if (strcmp(op, "itemMoved") == 0 || strcmp(op, "itemRangeChanged") == 0 ||
        strcmp(op, "itemRangeInserted") == 0 || strcmp(op, "itemRangeRemoved") == 0) {
      if (!call.AsInt64(1, "count", &a1)) return;
    }
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "recyclerNotify", "(JLjava/lang/String;II)V");
  jlong id = reinterpret_cast<jlong>(reinterpret_cast<intptr_t>(call.SelfPtr()));
  jstring jop = env->NewStringUTF(op);
  env->CallVoidMethod(bridge, mid, id, jop, static_cast<jint>(a0), static_cast<jint>(a1));
  NacreCheckJavaException(env, call);
}

// ---- RecyclerView ----

constexpr const char* kRvClass = "androidx/recyclerview/widget/RecyclerView";
constexpr const char* kRvHostClass = "nacre/runtime/NacreRecyclerView";

void RecyclerView_Ctor(nacre::NativeCall& call, void*) {
  void* act = nullptr;
  if (!call.AsNative(0, "Activity", false, "activity", &act)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kRvHostClass);
  static jmethodID mid = env->GetMethodID(cls, "<init>", "(Landroid/content/Context;)V");
  jobject obj = env->NewObject(cls, mid, NacreObject(env, act));
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreInternOwned(env, obj, act), "RecyclerView"});
}

void Rv_adapter_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "adapter");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kRvClass);
  static jmethodID mid =
      env->GetMethodID(cls, "getAdapter", "()Landroidx/recyclerview/widget/RecyclerView$Adapter;");
  jobject res = env->CallObjectMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  if (!res) { call.ReturnNull(); return; }
  call.ReturnNative({NacreIntern(env, res), "RecyclerAdapter"});
}

void Rv_adapter_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "adapter");
  if (!self) return;
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "RecyclerAdapter", true, "adapter", &ptr)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kRvClass);
  static jmethodID mid =
      env->GetMethodID(cls, "setAdapter", "(Landroidx/recyclerview/widget/RecyclerView$Adapter;)V");
  env->CallVoidMethod(self, mid, ptr ? NacreObject(env, ptr) : nullptr);
  if (NacreCheckJavaException(env, call)) return;
  call.Own("adapter", call.Arg(0));
}

void Rv_layoutManager_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "layoutManager");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kRvClass);
  static jmethodID mid = env->GetMethodID(
      cls, "getLayoutManager", "()Landroidx/recyclerview/widget/RecyclerView$LayoutManager;");
  jobject res = env->CallObjectMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  if (!res) { call.ReturnNull(); return; }
  void* ptr = NacreIntern(env, res);
  std::string cname = NacreClassName(env, ptr);
  call.ReturnNative({ptr, cname.empty() ? "RecyclerLayoutManager" : cname});
}

void Rv_layoutManager_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "layoutManager");
  if (!self) return;
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "RecyclerLayoutManager", true, "layoutManager", &ptr)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kRvClass);
  static jmethodID mid = env->GetMethodID(
      cls, "setLayoutManager", "(Landroidx/recyclerview/widget/RecyclerView$LayoutManager;)V");
  env->CallVoidMethod(self, mid, ptr ? NacreObject(env, ptr) : nullptr);
  if (NacreCheckJavaException(env, call)) return;
  call.Own("layoutManager", call.Arg(0));
}

void Rv_hasFixedSize_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "hasFixedSize");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kRvClass);
  static jmethodID mid = env->GetMethodID(cls, "hasFixedSize", "()Z");
  call.ReturnBool(env->CallBooleanMethod(self, mid) == JNI_TRUE);
}

void Rv_hasFixedSize_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "hasFixedSize");
  if (!self) return;
  bool v = false;
  if (!call.AsBool(0, &v)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kRvClass);
  static jmethodID mid = env->GetMethodID(cls, "setHasFixedSize", "(Z)V");
  env->CallVoidMethod(self, mid, v ? JNI_TRUE : JNI_FALSE);
}

void Rv_scrollState_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "scrollState");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kRvClass);
  static jmethodID mid = env->GetMethodID(cls, "getScrollState", "()I");
  jint st = env->CallIntMethod(self, mid);
  call.ReturnString(st == 1 ? "dragging" : (st == 2 ? "settling" : "idle"));
}

void RvIntArgCall(nacre::NativeCall& call, void* data) {
  const char* name = static_cast<const char*>(data);
  jobject self = NacreRequireSelf(call, name);
  if (!self) return;
  int64_t v = 0;
  if (!call.AsInt64(0, name, &v)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kRvClass);
  jmethodID mid = env->GetMethodID(cls, name, "(I)V");
  env->CallVoidMethod(self, mid, static_cast<jint>(v));
  NacreCheckJavaException(env, call);
}

void RvTwoIntArgCall(nacre::NativeCall& call, void* data) {
  const char* name = static_cast<const char*>(data);
  jobject self = NacreRequireSelf(call, name);
  if (!self) return;
  int64_t x = 0, y = 0;
  if (!call.AsInt64(0, "dx", &x) || !call.AsInt64(1, "dy", &y)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kRvClass);
  jmethodID mid = env->GetMethodID(cls, name, "(II)V");
  env->CallVoidMethod(self, mid, static_cast<jint>(x), static_cast<jint>(y));
  NacreCheckJavaException(env, call);
}

void RvIntRetCall(nacre::NativeCall& call, void* data) {
  const char* name = static_cast<const char*>(data);
  jobject self = NacreRequireSelf(call, name);
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kRvClass);
  jmethodID mid = env->GetMethodID(cls, name, "()I");
  call.ReturnInt(static_cast<int64_t>(env->CallIntMethod(self, mid)));
}

void Rv_stopScroll(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "stopScroll");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kRvClass);
  static jmethodID mid = env->GetMethodID(cls, "stopScroll", "()V");
  env->CallVoidMethod(self, mid);
}

}  // namespace

void RegisterListsLayoutHelpers(nacre::Engine* engine, int) {
  engine->ExtendClass("View", {}, {}, {}, {{"generateViewId", View_static_generateViewId, nullptr}});

  // ConstraintLayoutParams
  nacre::NativeClassDef clp;
  clp.name = "ConstraintLayoutParams";
  clp.super_name = "MarginLayoutParams";
  clp.constructable = true;
  clp.ctor = Clp_Ctor;
  for (const char* c : {"UNSET", "PARENT_ID", "MATCH_CONSTRAINT", "MATCH_CONSTRAINT_SPREAD",
                        "MATCH_CONSTRAINT_WRAP", "MATCH_CONSTRAINT_PERCENT", "CHAIN_SPREAD",
                        "CHAIN_SPREAD_INSIDE", "CHAIN_PACKED", "HORIZONTAL", "VERTICAL"}) {
    clp.static_properties.push_back({c, ClpConstGet, nullptr, const_cast<char*>(c)});
  }
  for (const char* f : {"leftToLeft", "leftToRight", "rightToLeft", "rightToRight",
                        "topToTop", "topToBottom", "bottomToTop", "bottomToBottom",
                        "startToStart", "startToEnd", "endToStart", "endToEnd",
                        "baselineToBaseline", "circleConstraint", "circleRadius",
                        "horizontalChainStyle", "verticalChainStyle",
                        "matchConstraintDefaultWidth", "matchConstraintDefaultHeight",
                        "matchConstraintMinWidth", "matchConstraintMaxWidth",
                        "matchConstraintMinHeight", "matchConstraintMaxHeight",
                        "goneLeftMargin", "goneTopMargin", "goneRightMargin", "goneBottomMargin",
                        "goneStartMargin", "goneEndMargin", "orientation", "guideBegin", "guideEnd"}) {
    clp.properties.push_back({f, ClpIntGet, ClpIntSet, const_cast<char*>(f)});
  }
  for (const char* f : {"horizontalBias", "verticalBias", "horizontalWeight", "verticalWeight",
                        "circleAngle", "matchConstraintPercentWidth", "matchConstraintPercentHeight",
                        "guidePercent"}) {
    clp.properties.push_back({f, ClpFloatGet, ClpFloatSet, const_cast<char*>(f)});
  }
  for (const char* f : {"constrainedWidth", "constrainedHeight"}) {
    clp.properties.push_back({f, ClpBoolGet, ClpBoolSet, const_cast<char*>(f)});
  }
  clp.properties.push_back({"dimensionRatio", ClpStringGet, ClpStringSet, const_cast<char*>("dimensionRatio")});
  clp.methods.push_back({"validate", Clp_validate, nullptr});
  engine->RegisterClass(std::move(clp));

  // ConstraintLayout
  nacre::NativeClassDef cl;
  cl.name = "ConstraintLayout";
  cl.super_name = "ViewGroup";
  cl.constructable = true;
  cl.ctor = ConstraintLayout_Ctor;
  cl.properties = {
      {"minWidth", Cl_minWidth_Get, Cl_minWidth_Set, nullptr},
      {"minHeight", Cl_minHeight_Get, Cl_minHeight_Set, nullptr},
      {"maxWidth", Cl_maxWidth_Get, Cl_maxWidth_Set, nullptr},
      {"maxHeight", Cl_maxHeight_Get, Cl_maxHeight_Set, nullptr},
      {"optimizationLevel", Cl_opt_Get, Cl_opt_Set, nullptr},
  };
  cl.methods = {{"getViewById", Cl_getViewById, nullptr}};
  engine->RegisterClass(std::move(cl));

  // RecyclerLayoutManager (abstract base)
  nacre::NativeClassDef lm;
  lm.name = "RecyclerLayoutManager";
  lm.super_name = nullptr;
  lm.constructable = false;
  lm.unconstructable_hint = "Illegal constructor: RecyclerLayoutManager is abstract";
  engine->RegisterClass(std::move(lm));

  // LinearLayoutManager
  nacre::NativeClassDef llm;
  llm.name = "LinearLayoutManager";
  llm.super_name = "RecyclerLayoutManager";
  llm.constructable = true;
  llm.ctor = Llm_Ctor;
  llm.properties = {
      {"orientation", Llm_orientation_Get, Llm_orientation_Set, nullptr},
      {"reverseLayout", Llm_reverseLayout_Get, Llm_reverseLayout_Set, nullptr},
      {"stackFromEnd", Llm_stackFromEnd_Get, Llm_stackFromEnd_Set, nullptr},
  };
  for (const char* m : {"findFirstVisibleItemPosition", "findFirstCompletelyVisibleItemPosition",
                        "findLastVisibleItemPosition", "findLastCompletelyVisibleItemPosition"}) {
    llm.methods.push_back({m, LlmIntPosCall, const_cast<char*>(m)});
  }
  llm.methods.push_back({"scrollToPositionWithOffset", Llm_scrollToPositionWithOffset, nullptr});
  engine->RegisterClass(std::move(llm));

  // GridLayoutManager
  nacre::NativeClassDef glm;
  glm.name = "GridLayoutManager";
  glm.super_name = "LinearLayoutManager";
  glm.constructable = true;
  glm.ctor = Glm_Ctor;
  glm.properties = {{"spanCount", Glm_spanCount_Get, Glm_spanCount_Set, nullptr}};
  engine->RegisterClass(std::move(glm));

  // StaggeredGridLayoutManager
  nacre::NativeClassDef sglm;
  sglm.name = "StaggeredGridLayoutManager";
  sglm.super_name = "RecyclerLayoutManager";
  sglm.constructable = true;
  sglm.ctor = Sglm_Ctor;
  sglm.properties = {
      {"spanCount", Sglm_spanCount_Get, Sglm_spanCount_Set, nullptr},
      {"orientation", Sglm_orientation_Get, Sglm_orientation_Set, nullptr},
      {"reverseLayout", Sglm_reverseLayout_Get, Sglm_reverseLayout_Set, nullptr},
  };
  sglm.methods = {{"scrollToPositionWithOffset", Sglm_scrollToPositionWithOffset, nullptr}};
  engine->RegisterClass(std::move(sglm));

  // RecyclerAdapter
  nacre::NativeClassDef ad;
  ad.name = "RecyclerAdapter";
  ad.super_name = nullptr;
  ad.constructable = true;
  ad.ctor = RecyclerAdapter_Ctor;
  ad.properties = {
      {"itemCount", RecyclerAdapter_itemCount_Get, RecyclerAdapter_itemCount_Set, nullptr},
      {"hasStableIds", RecyclerAdapter_hasStableIds_Get, RecyclerAdapter_hasStableIds_Set, nullptr},
  };
  ad.methods = {
      {"_deliverCreatedView", RecyclerAdapter_deliverCreatedView, nullptr},
      {"getItemId", RecyclerAdapter_getItemId, nullptr},
      {"notifyDataSetChanged", RecyclerAdapter_Notify, const_cast<char*>("dataSetChanged")},
      {"notifyItemChanged", RecyclerAdapter_Notify, const_cast<char*>("itemChanged")},
      {"notifyItemInserted", RecyclerAdapter_Notify, const_cast<char*>("itemInserted")},
      {"notifyItemRemoved", RecyclerAdapter_Notify, const_cast<char*>("itemRemoved")},
      {"notifyItemMoved", RecyclerAdapter_Notify, const_cast<char*>("itemMoved")},
      {"notifyItemRangeChanged", RecyclerAdapter_Notify, const_cast<char*>("itemRangeChanged")},
      {"notifyItemRangeInserted", RecyclerAdapter_Notify, const_cast<char*>("itemRangeInserted")},
      {"notifyItemRangeRemoved", RecyclerAdapter_Notify, const_cast<char*>("itemRangeRemoved")},
      {"_disposeNative", RecyclerAdapter_Notify, const_cast<char*>("dispose")},
  };
  ad.static_methods = {
      {"_setViewTypeResult", RecyclerAdapter_setViewTypeResult, nullptr},
      {"_setItemIdResult", RecyclerAdapter_setItemIdResult, nullptr},
  };
  engine->RegisterClass(std::move(ad));

  // RecyclerView
  nacre::NativeClassDef rv;
  rv.name = "RecyclerView";
  rv.super_name = "ViewGroup";
  rv.constructable = true;
  rv.ctor = RecyclerView_Ctor;
  rv.properties = {
      {"adapter", Rv_adapter_Get, Rv_adapter_Set, nullptr},
      {"layoutManager", Rv_layoutManager_Get, Rv_layoutManager_Set, nullptr},
      {"hasFixedSize", Rv_hasFixedSize_Get, Rv_hasFixedSize_Set, nullptr},
      {"scrollState", Rv_scrollState_Get, nullptr, nullptr},
  };
  rv.methods = {
      {"setItemViewCacheSize", RvIntArgCall, const_cast<char*>("setItemViewCacheSize")},
      {"scrollToPosition", RvIntArgCall, const_cast<char*>("scrollToPosition")},
      {"smoothScrollToPosition", RvIntArgCall, const_cast<char*>("smoothScrollToPosition")},
      {"smoothScrollBy", RvTwoIntArgCall, const_cast<char*>("smoothScrollBy")},
      {"stopScroll", Rv_stopScroll, nullptr},
      {"computeHorizontalScrollOffset", RvIntRetCall, const_cast<char*>("computeHorizontalScrollOffset")},
      {"computeVerticalScrollOffset", RvIntRetCall, const_cast<char*>("computeVerticalScrollOffset")},
      {"computeHorizontalScrollRange", RvIntRetCall, const_cast<char*>("computeHorizontalScrollRange")},
      {"computeVerticalScrollRange", RvIntRetCall, const_cast<char*>("computeVerticalScrollRange")},
  };
  engine->RegisterClass(std::move(rv));
}
