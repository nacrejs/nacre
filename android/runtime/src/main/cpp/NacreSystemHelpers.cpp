// Handwritten C++ JNI ExtendClass helpers for ConnectivityManager, Insets, WindowInsets, and Choreographer.
#include "NacreSystemHelpers.h"

namespace {

// ---- ConnectivityManager (NacreConnectivityManager wrapper) ----

void ConnectivityManager_activeNetwork_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "activeNetwork");
  jobject bridge = NacreBridge();
  if (!self || !bridge) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "connectivityActiveNetwork", "()Landroid/net/Network;");
  jobject res = env->CallObjectMethod(bridge, mid);
  if (NacreCheckJavaException(env, call)) return;
  if (!res) { call.ReturnNull(); return; }
  call.ReturnNative({NacreIntern(env, res), "Network"});
}

void ConnectivityManager_isActiveNetworkMetered(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "isActiveNetworkMetered");
  jobject bridge = NacreBridge();
  if (!self || !bridge) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "connectivityIsMetered", "()Z");
  jboolean res = env->CallBooleanMethod(bridge, mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void ConnectivityManager_getNetworkCapabilities(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "getNetworkCapabilities");
  jobject bridge = NacreBridge();
  if (!self || !bridge) return;
  void* net_ptr = nullptr;
  if (!call.AsNative(0, "Network", true, "network", &net_ptr)) return;
  if (!net_ptr) { call.ReturnNull(); return; }
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(
      cls, "connectivityNetworkCapabilities", "(J)Landroid/net/NetworkCapabilities;");
  jlong net_id = reinterpret_cast<jlong>(reinterpret_cast<intptr_t>(net_ptr));
  jobject res = env->CallObjectMethod(bridge, mid, net_id);
  if (NacreCheckJavaException(env, call)) return;
  if (!res) { call.ReturnNull(); return; }
  call.ReturnNative({NacreIntern(env, res), "NetworkCapabilities"});
}

// ---- Insets fields ----

void InsetsFieldGet(nacre::NativeCall& call, const char* field) {
  jobject self = NacreRequireSelf(call, field);
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/graphics/Insets");
  jfieldID fid = env->GetFieldID(cls, field, "I");
  call.ReturnInt(static_cast<int64_t>(env->GetIntField(self, fid)));
}

void Insets_left_Get(nacre::NativeCall& c, void*) { InsetsFieldGet(c, "left"); }
void Insets_top_Get(nacre::NativeCall& c, void*) { InsetsFieldGet(c, "top"); }
void Insets_right_Get(nacre::NativeCall& c, void*) { InsetsFieldGet(c, "right"); }
void Insets_bottom_Get(nacre::NativeCall& c, void*) { InsetsFieldGet(c, "bottom"); }

// ---- Activity.windowInsetsController & View.rootWindowInsets / requestApplyInsets ----

void Activity_windowInsetsController_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "windowInsetsController");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass act_cls = NacreFindGlobalClass(env, "android/app/Activity");
  static jmethodID get_win = env->GetMethodID(act_cls, "getWindow", "()Landroid/view/Window;");
  jobject win = env->CallObjectMethod(self, get_win);
  if (NacreCheckJavaException(env, call)) return;
  if (!win) { call.ReturnNull(); return; }
  static jclass win_cls = NacreFindGlobalClass(env, "android/view/Window");
  static jmethodID get_ic =
      env->GetMethodID(win_cls, "getInsetsController", "()Landroid/view/WindowInsetsController;");
  jobject ic = env->CallObjectMethod(win, get_ic);
  if (NacreCheckJavaException(env, call)) return;
  if (!ic) { call.ReturnNull(); return; }
  call.ReturnNative({NacreIntern(env, ic), "WindowInsetsController"});
}

void View_rootWindowInsets_Get(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "rootWindowInsets");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/View");
  static jmethodID mid =
      env->GetMethodID(cls, "getRootWindowInsets", "()Landroid/view/WindowInsets;");
  jobject res = env->CallObjectMethod(self, mid);
  if (NacreCheckJavaException(env, call)) return;
  if (!res) { call.ReturnNull(); return; }
  call.ReturnNative({NacreIntern(env, res), "WindowInsets"});
}

void View_requestApplyInsets(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "requestApplyInsets");
  if (!self) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "android/view/View");
  static jmethodID mid = env->GetMethodID(cls, "requestApplyInsets", "()V");
  env->CallVoidMethod(self, mid);
  NacreCheckJavaException(env, call);
}

// ---- Choreographer ----

void Choreographer_postFrameCallback(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "postFrameCallback");
  jobject bridge = NacreBridge();
  if (!self || !bridge) return;
  int callback_id = 0;
  if (!call.AsCallback(0, true, &callback_id)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "postFrameCallback", "(I)I");
  jint token = env->CallIntMethod(bridge, mid, static_cast<jint>(callback_id));
  if (NacreCheckJavaException(env, call)) {
    NacreReleaseCallback(callback_id);
    return;
  }
  call.ReturnInt(static_cast<int64_t>(token));
}

void Choreographer_removeFrameCallback(nacre::NativeCall& call, void*) {
  jobject self = NacreRequireSelf(call, "removeFrameCallback");
  jobject bridge = NacreBridge();
  if (!self || !bridge) return;
  int64_t token = 0;
  if (!call.AsInt64(0, "token", &token)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "removeFrameCallback", "(I)V");
  env->CallVoidMethod(bridge, mid, static_cast<jint>(token));
  NacreCheckJavaException(env, call);
}

}  // namespace

void RegisterSystemHelpers(nacre::Engine* engine, int) {
  engine->ExtendClass(
      "ConnectivityManager",
      {
          {"activeNetwork", ConnectivityManager_activeNetwork_Get, nullptr, nullptr},
      },
      {
          {"isActiveNetworkMetered", ConnectivityManager_isActiveNetworkMetered, nullptr},
          {"getNetworkCapabilities", ConnectivityManager_getNetworkCapabilities, nullptr},
      });
  engine->ExtendClass(
      "Insets",
      {
          {"left", Insets_left_Get, nullptr, nullptr},
          {"top", Insets_top_Get, nullptr, nullptr},
          {"right", Insets_right_Get, nullptr, nullptr},
          {"bottom", Insets_bottom_Get, nullptr, nullptr},
      },
      {});
  engine->ExtendClass(
      "Activity",
      {
          {"windowInsetsController", Activity_windowInsetsController_Get, nullptr, nullptr},
      },
      {});
  engine->ExtendClass(
      "View",
      {
          {"rootWindowInsets", View_rootWindowInsets_Get, nullptr, nullptr},
      },
      {
          {"requestApplyInsets", View_requestApplyInsets, nullptr},
      });
  engine->ExtendClass(
      "Choreographer",
      {},
      {
          {"postFrameCallback", Choreographer_postFrameCallback, nullptr},
          {"removeFrameCallback", Choreographer_removeFrameCallback, nullptr},
      });
}
