// Native C++ V8 bindings for RecyclerView extras: ItemAnimator, SnapHelper, ItemDecoration,
// DividerItemDecoration, GridLayoutManager.SpanSizeLookup, StaggeredGridLayoutManager extras,
// ItemTouchHelper, and View overScrollMode / nestedScrollingEnabled.
#include "NacreListExtrasHelpers.h"

#include <cmath>
#include <cstdint>
#include <limits>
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

int ParseOrientation(nacre::NativeCall& call, int idx, const char* what, int fallback, bool* ok) {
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

// ---- View.overScrollMode & isNestedScrollingEnabled ----

void View_overScrollMode_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "overScrollMode");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/View");
  static jmethodID mid = env->GetMethodID(cls, "getOverScrollMode", "()I");
  jint code = env->CallIntMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  switch (code) {
    case 1: call.ReturnString("ifContentScrolls"); break;
    case 2: call.ReturnString("never"); break;
    default: call.ReturnString("always"); break;
  }
}

void View_overScrollMode_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "overScrollMode");
  if (!self) return;
  std::string mode;
  if (!call.AsString(0, &mode)) return;
  jint code = 0;
  if (mode == "always") code = 0;
  else if (mode == "ifContentScrolls") code = 1;
  else if (mode == "never") code = 2;
  else {
    call.ThrowTypeError("overScrollMode has no value \"" + mode + "\"; expected one of: always / ifContentScrolls / never");
    return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/View");
  static jmethodID mid = env->GetMethodID(cls, "setOverScrollMode", "(I)V");
  env->CallVoidMethod(self, mid, code);
  NacreCheckJavaException(env, call);
}

void View_isNestedScrollingEnabled_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "isNestedScrollingEnabled");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/View");
  static jmethodID mid = env->GetMethodID(cls, "isNestedScrollingEnabled", "()Z");
  jboolean res = env->CallBooleanMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void View_isNestedScrollingEnabled_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "isNestedScrollingEnabled");
  if (!self) return;
  bool val = false;
  if (!call.AsBool(0, &val)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/View");
  static jmethodID mid = env->GetMethodID(cls, "setNestedScrollingEnabled", "(Z)V");
  env->CallVoidMethod(self, mid, val ? JNI_TRUE : JNI_FALSE);
  NacreCheckJavaException(env, call);
}

// ---- RecyclerItemAnimator & DefaultItemAnimator ----

constexpr const char* kItemAnimatorCls = "androidx/recyclerview/widget/RecyclerView$ItemAnimator";

struct DurationField {
  const char* prop;
  const char* getter;
  const char* setter;
};

constexpr DurationField kAddDur{"addDuration", "getAddDuration", "setAddDuration"};
constexpr DurationField kRemDur{"removeDuration", "getRemoveDuration", "setRemoveDuration"};
constexpr DurationField kMovDur{"moveDuration", "getMoveDuration", "setMoveDuration"};
constexpr DurationField kChgDur{"changeDuration", "getChangeDuration", "setChangeDuration"};

void AnimatorDurGet(nacre::NativeCall& call, void* data) {
  auto* spec = static_cast<const DurationField*>(data);
  jobject self = NacreRequireSelf(call, spec->prop);
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  jclass cls = NacreFindGlobalClass(env, kItemAnimatorCls);
  jmethodID mid = env->GetMethodID(cls, spec->getter, "()J");
  jlong res = env->CallLongMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnNumber(static_cast<double>(res));
}

void AnimatorDurSet(nacre::NativeCall& call, void* data) {
  auto* spec = static_cast<const DurationField*>(data);
  jobject self = NacreRequireSelf(call, spec->prop);
  if (!self) return;
  double d = 0.0;
  if (!call.AsDouble(0, spec->prop, &d)) return;
  if (!std::isfinite(d) || std::floor(d) != d) {
    call.ThrowTypeError(std::string(spec->prop) + " must be a non-negative integer");
    return;
  }
  if (d < 0.0) {
    call.ThrowError("RangeError", std::string(spec->prop) + " must be non-negative");
    return;
  }
  JNIEnv* env = NacreCurrentEnv();
  jclass cls = NacreFindGlobalClass(env, kItemAnimatorCls);
  jmethodID mid = env->GetMethodID(cls, spec->setter, "(J)V");
  env->CallVoidMethod(self, mid, static_cast<jlong>(d));
  NacreCheckJavaException(env, call);
}

void Animator_isRunning_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "isRunning");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kItemAnimatorCls);
  static jmethodID mid = env->GetMethodID(cls, "isRunning", "()Z");
  jboolean res = env->CallBooleanMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void Animator_endAnimations(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "endAnimations");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kItemAnimatorCls);
  static jmethodID mid = env->GetMethodID(cls, "endAnimations", "()V");
  env->CallVoidMethod(self, mid);
  NacreCheckJavaException(env, call);
}

void DefaultItemAnimator_Ctor(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "androidx/recyclerview/widget/DefaultItemAnimator");
  static jmethodID mid = env->GetMethodID(cls, "<init>", "()V");
  jobject obj = env->NewObject(cls, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "DefaultItemAnimator"});
}

void DefaultItemAnimator_supportsChange_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "supportsChangeAnimations");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "androidx/recyclerview/widget/SimpleItemAnimator");
  static jmethodID mid = env->GetMethodID(cls, "getSupportsChangeAnimations", "()Z");
  jboolean res = env->CallBooleanMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void DefaultItemAnimator_supportsChange_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "supportsChangeAnimations");
  if (!self) return;
  bool val = false;
  if (!call.AsBool(0, &val)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "androidx/recyclerview/widget/SimpleItemAnimator");
  static jmethodID mid = env->GetMethodID(cls, "setSupportsChangeAnimations", "(Z)V");
  env->CallVoidMethod(self, mid, val ? JNI_TRUE : JNI_FALSE);
  NacreCheckJavaException(env, call);
}

// ---- SnapHelper / LinearSnapHelper / PagerSnapHelper ----

void SnapHelper_attachToRecyclerView(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "attachToRecyclerView");
  if (!self) return;
  void* rv_ptr = nullptr;
  if (call.ArgCount() >= 1 && !call.IsNullOrUndefined(0)) {
    if (!call.AsNative(0, "RecyclerView", false, "recyclerView", &rv_ptr)) return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "androidx/recyclerview/widget/SnapHelper");
  static jmethodID mid = env->GetMethodID(cls, "attachToRecyclerView", "(Landroidx/recyclerview/widget/RecyclerView;)V");
  env->CallVoidMethod(self, mid, rv_ptr ? NacreObject(env, rv_ptr) : nullptr);
  NacreCheckJavaException(env, call);
}

void SnapHelper_findSnapView(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "findSnapView");
  if (!self) return;
  void* lm_ptr = nullptr;
  if (!call.AsNative(0, "RecyclerLayoutManager", false, "layoutManager", &lm_ptr)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "androidx/recyclerview/widget/SnapHelper");
  static jmethodID mid = env->GetMethodID(
      cls, "findSnapView", "(Landroidx/recyclerview/widget/RecyclerView$LayoutManager;)Landroid/view/View;");
  jobject res = env->CallObjectMethod(self, mid, NacreObject(env, lm_ptr));
  if (NacreCheckJavaException(env, call)) return;
  if (!res) {
    call.ReturnNull();
    return;
  }
  void* ptr = NacreIntern(env, res);
  call.ReturnNative({ptr, ResolveWrapClass(env, ptr, "View")});
}

void LinearSnapHelper_Ctor(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "androidx/recyclerview/widget/LinearSnapHelper");
  static jmethodID mid = env->GetMethodID(cls, "<init>", "()V");
  jobject obj = env->NewObject(cls, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "LinearSnapHelper"});
}

void PagerSnapHelper_Ctor(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "androidx/recyclerview/widget/PagerSnapHelper");
  static jmethodID mid = env->GetMethodID(cls, "<init>", "()V");
  jobject obj = env->NewObject(cls, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "PagerSnapHelper"});
}

// ---- RecyclerItemDecoration & DividerItemDecoration ----

void RecyclerItemDecoration_Ctor(nacre::NativeCall& call, void*) {
  int64_t l = 0, t = 0, r = 0, b = 0;
  int cb_id = 0;
  if (call.ArgCount() >= 4 && !call.IsNullOrUndefined(0)) {
    if (!call.AsInt64(0, "left", &l) || !call.AsInt64(1, "top", &t) ||
        !call.AsInt64(2, "right", &r) || !call.AsInt64(3, "bottom", &b)) return;
  }
  if (call.ArgCount() >= 5 && !call.IsNullOrUndefined(4)) {
    if (!call.AsCallback(4, false, &cb_id)) return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(
      cls, "createItemDecoration", "(IIIII)Lnacre/runtime/NacreRecyclerItemDecoration;");
  jobject obj = env->CallObjectMethod(
      NacreBridge(), mid, static_cast<jint>(l), static_cast<jint>(t),
      static_cast<jint>(r), static_cast<jint>(b), static_cast<jint>(cb_id));
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "RecyclerItemDecoration"});
}

void RecyclerItemDecoration_setOffsetsRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "_setOffsetsRaw")) return;
  int64_t l = 0, t = 0, r = 0, b = 0;
  if (!call.AsInt64(0, "left", &l) || !call.AsInt64(1, "top", &t) ||
      !call.AsInt64(2, "right", &r) || !call.AsInt64(3, "bottom", &b)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "itemDecorationSetOffsets", "(JIIII)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()),
                      static_cast<jint>(l), static_cast<jint>(t),
                      static_cast<jint>(r), static_cast<jint>(b));
  NacreCheckJavaException(env, call);
}

void RecyclerItemDecoration_dispose(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "dispose")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "itemDecorationDispose", "(J)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()));
  NacreCheckJavaException(env, call);
}

void RecyclerItemDecoration_setPendingOffsets(nacre::NativeCall& call, void*) {
  int64_t l = 0, t = 0, r = 0, b = 0;
  if (!call.AsInt64(0, "left", &l) || !call.AsInt64(1, "top", &t) ||
      !call.AsInt64(2, "right", &r) || !call.AsInt64(3, "bottom", &b)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "listSetPendingOffsets", "(IIII)V");
  env->CallVoidMethod(NacreBridge(), mid, static_cast<jint>(l), static_cast<jint>(t),
                      static_cast<jint>(r), static_cast<jint>(b));
  NacreCheckJavaException(env, call);
}

void ListExtras_consumeCallbackView(nacre::NativeCall& call, void*) {
  int64_t slot = 0;
  if (!call.AsInt64(0, "slot", &slot)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "listConsumeCallbackView", "(I)Landroid/view/View;");
  jobject res = env->CallObjectMethod(NacreBridge(), mid, static_cast<jint>(slot));
  if (NacreCheckJavaException(env, call)) return;
  if (!res) {
    call.ReturnNull();
    return;
  }
  void* ptr = NacreIntern(env, res);
  call.ReturnNative({ptr, ResolveWrapClass(env, ptr, "View")});
}

void DividerItemDecoration_Ctor(nacre::NativeCall& call, void*) {
  void* act_ptr = nullptr;
  if (!call.AsNative(0, "Activity", false, "activity", &act_ptr)) return;
  bool ok = false;
  int orientation = ParseOrientation(call, 1, "orientation", 1, &ok);
  if (!ok) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "androidx/recyclerview/widget/DividerItemDecoration");
  static jmethodID mid = env->GetMethodID(cls, "<init>", "(Landroid/content/Context;I)V");
  jobject obj = env->NewObject(cls, mid, NacreObject(env, act_ptr), static_cast<jint>(orientation));
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreInternOwned(env, obj, act_ptr), "DividerItemDecoration"});
}

void DividerItemDecoration_setOrientation(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "setOrientation");
  if (!self) return;
  if (call.ArgCount() < 1) {
    call.ThrowTypeError("setOrientation: expected orientation ('horizontal' | 'vertical')");
    return;
  }
  bool ok = false;
  int orientation = ParseOrientation(call, 0, "orientation", 1, &ok);
  if (!ok) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "androidx/recyclerview/widget/DividerItemDecoration");
  static jmethodID mid = env->GetMethodID(cls, "setOrientation", "(I)V");
  env->CallVoidMethod(self, mid, static_cast<jint>(orientation));
  NacreCheckJavaException(env, call);
}

void DividerItemDecoration_drawable_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "drawable");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "androidx/recyclerview/widget/DividerItemDecoration");
  static jmethodID mid = env->GetMethodID(cls, "getDrawable", "()Landroid/graphics/drawable/Drawable;");
  jobject res = env->CallObjectMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  if (!res) {
    call.ReturnNull();
    return;
  }
  void* ptr = NacreIntern(env, res);
  call.ReturnNative({ptr, ResolveWrapClass(env, ptr, "Drawable")});
}

void DividerItemDecoration_drawable_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "drawable");
  if (!self) return;
  void* dr_ptr = nullptr;
  if (!call.AsNative(0, "Drawable", false, "drawable", &dr_ptr)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "androidx/recyclerview/widget/DividerItemDecoration");
  static jmethodID mid = env->GetMethodID(cls, "setDrawable", "(Landroid/graphics/drawable/Drawable;)V");
  env->CallVoidMethod(self, mid, NacreObject(env, dr_ptr));
  NacreCheckJavaException(env, call);
}

// ---- StaggeredGridLayoutManagerParams ----

constexpr const char* kSglpClass = "androidx/recyclerview/widget/StaggeredGridLayoutManager$LayoutParams";

void StaggeredGridLayoutManagerParams_Ctor(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kSglpClass);
  jobject obj = nullptr;
  if (call.ArgCount() == 1) {
    void* src_ptr = nullptr;
    if (!call.AsNative(0, "LayoutParams", false, "source", &src_ptr)) return;
    static jmethodID mid = env->GetMethodID(cls, "<init>", "(Landroid/view/ViewGroup$LayoutParams;)V");
    obj = env->NewObject(cls, mid, NacreObject(env, src_ptr));
  } else if (call.ArgCount() >= 2) {
    int64_t w = 0, h = 0;
    if (!call.AsInt64(0, "width", &w) || !call.AsInt64(1, "height", &h)) return;
    static jmethodID mid = env->GetMethodID(cls, "<init>", "(II)V");
    obj = env->NewObject(cls, mid, static_cast<jint>(w), static_cast<jint>(h));
  } else {
    call.ThrowTypeError("Failed to construct 'StaggeredGridLayoutManagerParams': expected (width, height) or (source)");
    return;
  }
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "StaggeredGridLayoutManagerParams"});
}

void StaggeredGridLayoutManagerParams_fullSpan_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "fullSpan");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kSglpClass);
  static jmethodID mid = env->GetMethodID(cls, "isFullSpan", "()Z");
  jboolean res = env->CallBooleanMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void StaggeredGridLayoutManagerParams_fullSpan_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "fullSpan");
  if (!self) return;
  bool val = false;
  if (!call.AsBool(0, &val)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kSglpClass);
  static jmethodID mid = env->GetMethodID(cls, "setFullSpan", "(Z)V");
  env->CallVoidMethod(self, mid, val ? JNI_TRUE : JNI_FALSE);
  NacreCheckJavaException(env, call);
}

// ---- GridLayoutManager.setSpanSizeLookup ----

void Glm_setSpanSizeLookupRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "setSpanSizeLookup")) return;
  int cb_id = 0;
  if (call.ArgCount() >= 1 && !call.IsNullOrUndefined(0)) {
    if (!call.AsCallback(0, false, &cb_id)) return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "gridSetSpanSizeLookup", "(JI)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), static_cast<jint>(cb_id));
  NacreCheckJavaException(env, call);
}

void Glm_setSpanSizeResult(nacre::NativeCall& call, void*) {
  int64_t size = 1;
  if (!call.AsInt64(0, "spanSize", &size)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "listSetPendingSpanSize", "(I)V");
  env->CallVoidMethod(NacreBridge(), mid, static_cast<jint>(size));
  NacreCheckJavaException(env, call);
}

// ---- StaggeredGridLayoutManager extensions ----

constexpr const char* kSglmClass = "androidx/recyclerview/widget/StaggeredGridLayoutManager";

void Sglm_gapStrategy_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "gapStrategy");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kSglmClass);
  static jmethodID mid = env->GetMethodID(cls, "getGapStrategy", "()I");
  jint code = env->CallIntMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnString(code == 0 ? "none" : "moveItemsBetweenSpans");
}

void Sglm_gapStrategy_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "gapStrategy");
  if (!self) return;
  std::string name;
  if (!call.AsString(0, &name)) return;
  jint code = 0;
  if (name == "none") code = 0;
  else if (name == "moveItemsBetweenSpans") code = 2;
  else {
    call.ThrowTypeError("gapStrategy has no value \"" + name + "\"; expected one of: none / moveItemsBetweenSpans");
    return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kSglmClass);
  static jmethodID mid = env->GetMethodID(cls, "setGapStrategy", "(I)V");
  env->CallVoidMethod(self, mid, code);
  NacreCheckJavaException(env, call);
}

void Sglm_invalidateSpanAssignments(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "invalidateSpanAssignments");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kSglmClass);
  static jmethodID mid = env->GetMethodID(cls, "invalidateSpanAssignments", "()V");
  env->CallVoidMethod(self, mid);
  NacreCheckJavaException(env, call);
}

void Sglm_findPositions(nacre::NativeCall& call, void* data) {
  const char* op = static_cast<const char*>(data);
  if (!NacreRequireSelf(call, op)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "staggeredLayoutPositions", "(JLjava/lang/String;)[I");
  jstring jop = env->NewStringUTF(op);
  auto arr = static_cast<jintArray>(env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), jop));
  env->DeleteLocalRef(jop);
  if (NacreCheckJavaException(env, call)) return;
  std::vector<double> out;
  if (arr) {
    jsize len = env->GetArrayLength(arr);
    if (len > 0) {
      std::vector<jint> ints(static_cast<size_t>(len));
      env->GetIntArrayRegion(arr, 0, len, ints.data());
      out.reserve(static_cast<size_t>(len));
      for (jint v : ints) out.push_back(static_cast<double>(v));
    }
    env->DeleteLocalRef(arr);
  }
  call.ReturnDoubleArray(out);
}

// ---- RecyclerView extensions ----

constexpr const char* kRvClass = "androidx/recyclerview/widget/RecyclerView";

void Rv_NO_POSITION_Get(nacre::NativeCall& call, void*) {
  call.ReturnInt(-1);
}

void Rv_itemAnimator_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "itemAnimator");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kRvClass);
  static jmethodID mid = env->GetMethodID(
      cls, "getItemAnimator", "()Landroidx/recyclerview/widget/RecyclerView$ItemAnimator;");
  jobject res = env->CallObjectMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  if (!res) {
    call.ReturnNull();
    return;
  }
  void* ptr = NacreIntern(env, res);
  call.ReturnNative({ptr, ResolveWrapClass(env, ptr, "RecyclerItemAnimator")});
}

void Rv_itemAnimator_Set(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "itemAnimator");
  if (!self) return;
  void* anim_ptr = nullptr;
  if (call.ArgCount() >= 1 && !call.IsNullOrUndefined(0)) {
    if (!call.AsNative(0, "RecyclerItemAnimator", false, "itemAnimator", &anim_ptr)) return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kRvClass);
  static jmethodID mid = env->GetMethodID(
      cls, "setItemAnimator", "(Landroidx/recyclerview/widget/RecyclerView$ItemAnimator;)V");
  env->CallVoidMethod(self, mid, anim_ptr ? NacreObject(env, anim_ptr) : nullptr);
  NacreCheckJavaException(env, call);
}

void Rv_isAnimating_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "isAnimating");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kRvClass);
  static jmethodID mid = env->GetMethodID(cls, "isAnimating", "()Z");
  jboolean res = env->CallBooleanMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void Rv_itemDecorationCount_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "itemDecorationCount");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kRvClass);
  static jmethodID mid = env->GetMethodID(cls, "getItemDecorationCount", "()I");
  jint res = env->CallIntMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnInt(static_cast<int64_t>(res));
}

void Rv_addItemDecoration(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "addItemDecoration")) return;
  void* deco_ptr = nullptr;
  if (!call.AsNative(0, "RecyclerItemDecoration", false, "decoration", &deco_ptr)) return;
  int64_t idx = -1;
  if (call.ArgCount() >= 2 && !call.IsNullOrUndefined(1)) {
    if (!call.AsInt64(1, "index", &idx)) return;
    if (idx < 0) {
      call.ThrowError("RangeError", "addItemDecoration: index must be non-negative");
      return;
    }
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "recyclerAddDecoration", "(JJI)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), ObjId(deco_ptr), static_cast<jint>(idx));
  NacreCheckJavaException(env, call);
}

void Rv_removeItemDecoration(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "removeItemDecoration");
  if (!self) return;
  void* deco_ptr = nullptr;
  if (!call.AsNative(0, "RecyclerItemDecoration", false, "decoration", &deco_ptr)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kRvClass);
  static jmethodID mid = env->GetMethodID(
      cls, "removeItemDecoration", "(Landroidx/recyclerview/widget/RecyclerView$ItemDecoration;)V");
  env->CallVoidMethod(self, mid, NacreObject(env, deco_ptr));
  NacreCheckJavaException(env, call);
}

void Rv_removeItemDecorationAt(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "removeItemDecorationAt")) return;
  int64_t idx = 0;
  if (!call.AsInt64(0, "index", &idx)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "recyclerRemoveDecorationAt", "(JI)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), static_cast<jint>(idx));
  NacreCheckJavaException(env, call);
}

void Rv_getItemDecorationAt(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "getItemDecorationAt")) return;
  int64_t idx = 0;
  if (!call.AsInt64(0, "index", &idx)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(
      cls, "recyclerGetDecorationAt", "(JI)Landroidx/recyclerview/widget/RecyclerView$ItemDecoration;");
  jobject res = env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), static_cast<jint>(idx));
  if (NacreCheckJavaException(env, call)) return;
  void* ptr = NacreIntern(env, res);
  call.ReturnNative({ptr, ResolveWrapClass(env, ptr, "RecyclerItemDecoration")});
}

void Rv_invalidateItemDecorations(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "invalidateItemDecorations");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kRvClass);
  static jmethodID mid = env->GetMethodID(cls, "invalidateItemDecorations", "()V");
  env->CallVoidMethod(self, mid);
  NacreCheckJavaException(env, call);
}

void Rv_getChildAdapterPosition(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "getChildAdapterPosition");
  if (!self) return;
  void* view_ptr = nullptr;
  if (!call.AsNative(0, "View", false, "view", &view_ptr)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kRvClass);
  static jmethodID mid = env->GetMethodID(cls, "getChildAdapterPosition", "(Landroid/view/View;)I");
  jint res = env->CallIntMethod(self, mid, NacreObject(env, view_ptr));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnInt(static_cast<int64_t>(res));
}

void Rv_findViewByAdapterPosition(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "findViewByAdapterPosition")) return;
  int64_t pos = 0;
  if (!call.AsInt64(0, "position", &pos)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "recyclerFindViewByAdapterPosition", "(JI)Landroid/view/View;");
  jobject res = env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), static_cast<jint>(pos));
  if (NacreCheckJavaException(env, call)) return;
  if (!res) {
    call.ReturnNull();
    return;
  }
  void* ptr = NacreIntern(env, res);
  call.ReturnNative({ptr, ResolveWrapClass(env, ptr, "View")});
}

void Rv_extentCall(nacre::NativeCall& call, void* data) {
  const char* method = static_cast<const char*>(data);
  jobject self = NacreRequireSelf(call, method);
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, kRvClass);
  jmethodID mid = env->GetMethodID(cls, method, "()I");
  jint res = env->CallIntMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnInt(static_cast<int64_t>(res));
}

// ---- ItemTouchHelper ----

void ItemTouchHelper_const(nacre::NativeCall& call, void* data) {
  call.ReturnInt(reinterpret_cast<intptr_t>(data));
}

void ItemTouchHelper_Ctor(nacre::NativeCall& call, void*) {
  int64_t static_drag = 0, static_swipe = 0;
  bool long_press = true, swipe_enabled = true;
  int mv_cb = 0, move_cb = 0, swipe_cb = 0, sel_cb = 0, clr_cb = 0;
  if (!call.AsInt64(0, "dragDirs", &static_drag) ||
      !call.AsInt64(1, "swipeDirs", &static_swipe) ||
      !call.AsBool(2, &long_press) ||
      !call.AsBool(3, &swipe_enabled)) return;
  auto opt_cb = [&](int idx, int* out) -> bool {
    if (idx < call.ArgCount() && !call.IsNullOrUndefined(idx)) {
      return call.AsCallback(idx, false, out);
    }
    return true;
  };
  if (!opt_cb(4, &mv_cb) || !opt_cb(5, &move_cb) || !opt_cb(6, &swipe_cb) ||
      !opt_cb(7, &sel_cb) || !opt_cb(8, &clr_cb)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(
      cls, "createItemTouchHelper", "(IIZZIIIII)Landroidx/recyclerview/widget/ItemTouchHelper;");
  jobject obj = env->CallObjectMethod(
      NacreBridge(), mid, static_cast<jint>(static_drag), static_cast<jint>(static_swipe),
      long_press ? JNI_TRUE : JNI_FALSE, swipe_enabled ? JNI_TRUE : JNI_FALSE,
      static_cast<jint>(mv_cb), static_cast<jint>(move_cb), static_cast<jint>(swipe_cb),
      static_cast<jint>(sel_cb), static_cast<jint>(clr_cb));
  if (NacreCheckJavaException(env, call)) return;
  call.BindSelf({NacreIntern(env, obj), "ItemTouchHelper"});
}

void ItemTouchHelper_attach(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "attachToRecyclerView")) return;
  void* rv_ptr = nullptr;
  if (call.ArgCount() >= 1 && !call.IsNullOrUndefined(0)) {
    if (!call.AsNative(0, "RecyclerView", false, "recyclerView", &rv_ptr)) return;
  }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "itemTouchHelperAttach", "(JJ)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), ObjId(rv_ptr));
  NacreCheckJavaException(env, call);
}

void ItemTouchHelper_startDrag(nacre::NativeCall& call, void* data) {
  bool is_drag = reinterpret_cast<intptr_t>(data) != 0;
  if (!NacreRequireSelf(call, is_drag ? "startDrag" : "startSwipe")) return;
  void* v_ptr = nullptr;
  if (!call.AsNative(0, "View", false, "view", &v_ptr)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "itemTouchHelperStart", "(JJZ)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), ObjId(v_ptr),
                      is_drag ? JNI_TRUE : JNI_FALSE);
  NacreCheckJavaException(env, call);
}

void ItemTouchHelper_dispose(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "dispose")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "itemTouchHelperDispose", "(J)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()));
  NacreCheckJavaException(env, call);
}

void ItemTouchHelper_setPendingMovementFlags(nacre::NativeCall& call, void*) {
  int64_t d = 0, s = 0;
  if (!call.AsInt64(0, "dragDirs", &d) || !call.AsInt64(1, "swipeDirs", &s)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "listSetPendingMovementFlags", "(II)V");
  env->CallVoidMethod(NacreBridge(), mid, static_cast<jint>(d), static_cast<jint>(s));
  NacreCheckJavaException(env, call);
}

void ItemTouchHelper_setPendingMoveResult(nacre::NativeCall& call, void*) {
  bool moved = false;
  if (!call.AsBool(0, &moved)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "listSetPendingMoveResult", "(Z)V");
  env->CallVoidMethod(NacreBridge(), mid, moved ? JNI_TRUE : JNI_FALSE);
  NacreCheckJavaException(env, call);
}

}  // namespace

void RegisterListExtrasHelpers(nacre::Engine* engine, int) {
  engine->ExtendClass("View", {
      {"overScrollMode", View_overScrollMode_Get, View_overScrollMode_Set, nullptr},
      {"isNestedScrollingEnabled", View_isNestedScrollingEnabled_Get, View_isNestedScrollingEnabled_Set, nullptr},
  }, {});

  // RecyclerItemAnimator & DefaultItemAnimator
  nacre::NativeClassDef ria;
  ria.name = "RecyclerItemAnimator";
  ria.super_name = nullptr;
  ria.constructable = false;
  ria.unconstructable_hint = "RecyclerItemAnimator is abstract and cannot be constructed";
  ria.properties = {
      {"addDuration", AnimatorDurGet, AnimatorDurSet, const_cast<DurationField*>(&kAddDur)},
      {"removeDuration", AnimatorDurGet, AnimatorDurSet, const_cast<DurationField*>(&kRemDur)},
      {"moveDuration", AnimatorDurGet, AnimatorDurSet, const_cast<DurationField*>(&kMovDur)},
      {"changeDuration", AnimatorDurGet, AnimatorDurSet, const_cast<DurationField*>(&kChgDur)},
      {"isRunning", Animator_isRunning_Get, nullptr, nullptr},
  };
  ria.methods = {
      {"endAnimations", Animator_endAnimations, nullptr},
  };
  engine->RegisterClass(std::move(ria));

  nacre::NativeClassDef dia;
  dia.name = "DefaultItemAnimator";
  dia.super_name = "RecyclerItemAnimator";
  dia.constructable = true;
  dia.ctor = DefaultItemAnimator_Ctor;
  dia.properties = {
      {"supportsChangeAnimations", DefaultItemAnimator_supportsChange_Get, DefaultItemAnimator_supportsChange_Set, nullptr},
  };
  engine->RegisterClass(std::move(dia));

  // SnapHelper & subclasses
  nacre::NativeClassDef sh;
  sh.name = "SnapHelper";
  sh.super_name = nullptr;
  sh.constructable = false;
  sh.unconstructable_hint = "SnapHelper is abstract and cannot be constructed";
  sh.methods = {
      {"attachToRecyclerView", SnapHelper_attachToRecyclerView, nullptr},
      {"findSnapView", SnapHelper_findSnapView, nullptr},
  };
  engine->RegisterClass(std::move(sh));

  nacre::NativeClassDef lsh;
  lsh.name = "LinearSnapHelper";
  lsh.super_name = "SnapHelper";
  lsh.constructable = true;
  lsh.ctor = LinearSnapHelper_Ctor;
  engine->RegisterClass(std::move(lsh));

  nacre::NativeClassDef psh;
  psh.name = "PagerSnapHelper";
  psh.super_name = "SnapHelper";
  psh.constructable = true;
  psh.ctor = PagerSnapHelper_Ctor;
  engine->RegisterClass(std::move(psh));

  // RecyclerItemDecoration & DividerItemDecoration
  nacre::NativeClassDef deco;
  deco.name = "RecyclerItemDecoration";
  deco.super_name = nullptr;
  deco.constructable = true;
  deco.ctor = RecyclerItemDecoration_Ctor;
  deco.methods = {
      {"_setOffsetsRaw", RecyclerItemDecoration_setOffsetsRaw, nullptr},
      {"dispose", RecyclerItemDecoration_dispose, nullptr},
  };
  deco.static_methods = {
      {"_setPendingOffsets", RecyclerItemDecoration_setPendingOffsets, nullptr},
      {"_consumeCallbackView", ListExtras_consumeCallbackView, nullptr},
  };
  engine->RegisterClass(std::move(deco));

  nacre::NativeClassDef div_deco;
  div_deco.name = "DividerItemDecoration";
  div_deco.super_name = "RecyclerItemDecoration";
  div_deco.constructable = true;
  div_deco.ctor = DividerItemDecoration_Ctor;
  div_deco.properties = {
      {"drawable", DividerItemDecoration_drawable_Get, DividerItemDecoration_drawable_Set, nullptr},
  };
  div_deco.methods = {
      {"setOrientation", DividerItemDecoration_setOrientation, nullptr},
  };
  engine->RegisterClass(std::move(div_deco));

  // StaggeredGridLayoutManagerParams
  nacre::NativeClassDef sglp;
  sglp.name = "StaggeredGridLayoutManagerParams";
  sglp.super_name = "MarginLayoutParams";
  sglp.constructable = true;
  sglp.ctor = StaggeredGridLayoutManagerParams_Ctor;
  sglp.properties = {
      {"fullSpan", StaggeredGridLayoutManagerParams_fullSpan_Get, StaggeredGridLayoutManagerParams_fullSpan_Set, nullptr},
  };
  engine->RegisterClass(std::move(sglp));

  // GridLayoutManager extension
  engine->ExtendClass("GridLayoutManager", {}, {
      {"_setSpanSizeLookup", Glm_setSpanSizeLookupRaw, nullptr},
  }, {}, {
      {"_setSpanSizeResult", Glm_setSpanSizeResult, nullptr},
  });

  // StaggeredGridLayoutManager extension
  engine->ExtendClass("StaggeredGridLayoutManager", {
      {"gapStrategy", Sglm_gapStrategy_Get, Sglm_gapStrategy_Set, nullptr},
  }, {
      {"invalidateSpanAssignments", Sglm_invalidateSpanAssignments, nullptr},
      {"findFirstVisibleItemPositions", Sglm_findPositions, const_cast<char*>("firstVisible")},
      {"findFirstCompletelyVisibleItemPositions", Sglm_findPositions, const_cast<char*>("firstCompletelyVisible")},
      {"findLastVisibleItemPositions", Sglm_findPositions, const_cast<char*>("lastVisible")},
      {"findLastCompletelyVisibleItemPositions", Sglm_findPositions, const_cast<char*>("lastCompletelyVisible")},
  });

  // RecyclerView extension
  engine->ExtendClass("RecyclerView", {
      {"itemAnimator", Rv_itemAnimator_Get, Rv_itemAnimator_Set, nullptr},
      {"isAnimating", Rv_isAnimating_Get, nullptr, nullptr},
      {"itemDecorationCount", Rv_itemDecorationCount_Get, nullptr, nullptr},
  }, {
      {"addItemDecoration", Rv_addItemDecoration, nullptr},
      {"removeItemDecoration", Rv_removeItemDecoration, nullptr},
      {"removeItemDecorationAt", Rv_removeItemDecorationAt, nullptr},
      {"getItemDecorationAt", Rv_getItemDecorationAt, nullptr},
      {"invalidateItemDecorations", Rv_invalidateItemDecorations, nullptr},
      {"getChildAdapterPosition", Rv_getChildAdapterPosition, nullptr},
      {"findViewByAdapterPosition", Rv_findViewByAdapterPosition, nullptr},
      {"computeHorizontalScrollExtent", Rv_extentCall, const_cast<char*>("computeHorizontalScrollExtent")},
      {"computeVerticalScrollExtent", Rv_extentCall, const_cast<char*>("computeVerticalScrollExtent")},
  }, {
      {"NO_POSITION", Rv_NO_POSITION_Get, nullptr, nullptr},
  }, {});

  // ItemTouchHelper
  nacre::NativeClassDef ith;
  ith.name = "ItemTouchHelper";
  ith.super_name = nullptr;
  ith.constructable = true;
  ith.ctor = ItemTouchHelper_Ctor;
  ith.static_properties = {
      {"UP", ItemTouchHelper_const, nullptr, reinterpret_cast<void*>(static_cast<intptr_t>(1))},
      {"DOWN", ItemTouchHelper_const, nullptr, reinterpret_cast<void*>(static_cast<intptr_t>(2))},
      {"LEFT", ItemTouchHelper_const, nullptr, reinterpret_cast<void*>(static_cast<intptr_t>(4))},
      {"RIGHT", ItemTouchHelper_const, nullptr, reinterpret_cast<void*>(static_cast<intptr_t>(8))},
      {"START", ItemTouchHelper_const, nullptr, reinterpret_cast<void*>(static_cast<intptr_t>(16))},
      {"END", ItemTouchHelper_const, nullptr, reinterpret_cast<void*>(static_cast<intptr_t>(32))},
      {"ACTION_STATE_IDLE", ItemTouchHelper_const, nullptr, reinterpret_cast<void*>(static_cast<intptr_t>(0))},
      {"ACTION_STATE_SWIPE", ItemTouchHelper_const, nullptr, reinterpret_cast<void*>(static_cast<intptr_t>(1))},
      {"ACTION_STATE_DRAG", ItemTouchHelper_const, nullptr, reinterpret_cast<void*>(static_cast<intptr_t>(2))},
  };
  ith.methods = {
      {"attachToRecyclerView", ItemTouchHelper_attach, nullptr},
      {"startDrag", ItemTouchHelper_startDrag, reinterpret_cast<void*>(static_cast<intptr_t>(1))},
      {"startSwipe", ItemTouchHelper_startDrag, reinterpret_cast<void*>(static_cast<intptr_t>(0))},
      {"dispose", ItemTouchHelper_dispose, nullptr},
  };
  ith.static_methods = {
      {"_setPendingMovementFlags", ItemTouchHelper_setPendingMovementFlags, nullptr},
      {"_setPendingMoveResult", ItemTouchHelper_setPendingMoveResult, nullptr},
  };
  engine->RegisterClass(std::move(ith));
}
