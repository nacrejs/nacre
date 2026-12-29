// Native C++ V8 bindings for Autofill (View.autofillHints, View.importantForAutofill, Activity.autofillManager).
#include "NacreAutofillHelpers.h"

#include <cstdint>
#include <string>
#include <vector>

#include "NacreAndroidBinding.h"

namespace {

jlong ObjId(void* ptr) {
  return static_cast<jlong>(reinterpret_cast<intptr_t>(ptr));
}

// ---- View.autofillHints & View.importantForAutofill ----

void View_autofillHints_Get(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "autofillHints")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "viewGetAutofillHintsJson", "(J)Ljava/lang/String;");
  auto res = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr())));
  if (NacreCheckJavaException(env, call)) return;
  std::u16string j16 = res ? NacreFromCharSequence(env, res) : u"[]";
  call.ReturnJson(std::string(j16.begin(), j16.end()));
}

void View_setAutofillHintsRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "_setAutofillHints")) return;
  std::vector<nacre::JsValue> elems;
  bool is_null = false;
  if (!call.AsJsArray(0, "autofillHints", false, &is_null, &elems)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass str_cls = NacreFindGlobalClass(env, "java/lang/String");
  jobjectArray arr = env->NewObjectArray(static_cast<jsize>(elems.size()), str_cls, nullptr);
  for (jsize i = 0; i < static_cast<jsize>(elems.size()); ++i) {
    std::u16string s;
    if (!call.AsUtf16Value(elems[static_cast<size_t>(i)], &s)) {
      env->DeleteLocalRef(arr);
      return;
    }
    jstring js = NacreToJString(env, s);
    env->SetObjectArrayElement(arr, i, js);
    env->DeleteLocalRef(js);
  }
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "viewSetAutofillHints", "(J[Ljava/lang/String;)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), arr);
  env->DeleteLocalRef(arr);
  NacreCheckJavaException(env, call);
}

void View_importantForAutofill_Get(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "importantForAutofill")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "viewGetImportantForAutofill", "(J)Ljava/lang/String;");
  auto res = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr())));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnUtf16(res ? NacreFromCharSequence(env, res) : u"auto");
}

void View_importantForAutofill_Set(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "importantForAutofill")) return;
  std::u16string name;
  if (!call.AsUtf16(0, &name)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(
      cls, "viewSetImportantForAutofill", "(JLjava/lang/String;)Ljava/lang/String;");
  auto warn = static_cast<jstring>(
      env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), NacreToJString(env, name)));
  if (NacreCheckJavaException(env, call)) return;
  if (warn) {
    std::u16string w = NacreFromCharSequence(env, warn);
    if (!w.empty()) call.Warn(std::string(w.begin(), w.end()));
  }
}

// ---- Activity.autofillManager & AutofillManager ----

void Activity_autofillManager_Get(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "autofillManager")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(
      cls, "activityAutofillManager", "(J)Lnacre/runtime/NacreAutofillManager;");
  jobject obj = env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr()));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnNative({NacreInternOwned(env, obj, call.SelfPtr()), "AutofillManager"});
}

void AutofillManager_flagGet(nacre::NativeCall& call, void* data) {
  const char* prop = static_cast<const char*>(data);
  if (!NacreRequireSelf(call, prop)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "autofillReadFlag", "(JLjava/lang/String;)Z");
  jstring jprop = env->NewStringUTF(prop);
  jboolean res = env->CallBooleanMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), jprop);
  env->DeleteLocalRef(jprop);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void AutofillManager_commit(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "commit")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "autofillCommit", "(J)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()));
  NacreCheckJavaException(env, call);
}

void AutofillManager_cancel(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "cancel")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "autofillCancel", "(J)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()));
  NacreCheckJavaException(env, call);
}

void AutofillManager_requestAutofill(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "requestAutofill")) return;
  if (call.ArgCount() < 1) {
    call.ThrowTypeError("Failed to execute 'requestAutofill' on 'AutofillManager': 1 argument required, but only 0 present.");
    return;
  }
  void* view_ptr = nullptr;
  if (!call.AsNative(0, "View", false, "view", &view_ptr)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "autofillRequestAutofill", "(JJ)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), ObjId(view_ptr));
  NacreCheckJavaException(env, call);
}

}  // namespace

void RegisterAutofillHelpers(nacre::Engine* engine, int) {
  nacre::NativeClassDef am;
  am.name = "AutofillManager";
  am.super_name = nullptr;
  am.constructable = false;
  am.unconstructable_hint = "AutofillManager cannot be constructed; use activity.autofillManager";
  am.properties = {
      {"_isEnabled", AutofillManager_flagGet, nullptr, const_cast<char*>("isEnabled")},
      {"_hasEnabledAutofillServices", AutofillManager_flagGet, nullptr, const_cast<char*>("hasEnabledAutofillServices")},
      {"_isAutofillSupported", AutofillManager_flagGet, nullptr, const_cast<char*>("isAutofillSupported")},
  };
  am.methods = {
      {"commit", AutofillManager_commit, nullptr},
      {"cancel", AutofillManager_cancel, nullptr},
      {"requestAutofill", AutofillManager_requestAutofill, nullptr},
  };
  engine->RegisterClass(std::move(am));

  engine->ExtendClass("View", {
      {"_autofillHints", View_autofillHints_Get, nullptr, nullptr},
      {"importantForAutofill", View_importantForAutofill_Get, View_importantForAutofill_Set, nullptr},
  }, {
      {"_setAutofillHints", View_setAutofillHintsRaw, nullptr},
  });

  engine->ExtendClass("Activity", {
      {"autofillManager", Activity_autofillManager_Get, nullptr, nullptr},
  }, {});
}
