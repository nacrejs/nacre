// Native C++ V8 bindings for AccessibilityManager, View accessibility semantics, and Delegate.
#include "NacreAccessibilityHelpers.h"

#include <cstdint>
#include <string>
#include <vector>

#include "NacreAndroidBinding.h"

namespace {

jlong ObjId(void* ptr) {
  return static_cast<jlong>(reinterpret_cast<intptr_t>(ptr));
}

jclass BridgeClass(JNIEnv* env) {
  return NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
}

// ---- AccessibilityManager ----

void AccessibilityManager_boolGet(nacre::NativeCall& call, void* data) {
  const char* method = static_cast<const char*>(data);
  if (!NacreRequireSelf(call, method)) return;
  JNIEnv* env = NacreCurrentEnv();
  jmethodID mid = env->GetMethodID(BridgeClass(env), method, "()Z");
  jboolean res = env->CallBooleanMethod(NacreBridge(), mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void AccessibilityManager_intGet(nacre::NativeCall& call, void* data) {
  const char* method = static_cast<const char*>(data);
  if (!NacreRequireSelf(call, method)) return;
  JNIEnv* env = NacreCurrentEnv();
  jmethodID mid = env->GetMethodID(BridgeClass(env), method, "()I");
  jint res = env->CallIntMethod(NacreBridge(), mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnInt(static_cast<int64_t>(res));
}

void AccessibilityManager_getRecommendedTimeoutMillis(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "getRecommendedTimeoutMillis")) return;
  if (call.ArgCount() < 2) {
    call.ThrowTypeError("getRecommendedTimeoutMillis: 2 arguments required, but only " +
                        std::to_string(call.ArgCount()) + " present");
    return;
  }
  int64_t ms = 0;
  if (!call.AsInt64(0, "originalTimeout", &ms)) return;
  if (ms < 0 || ms > 2147483647LL) {
    call.ThrowError("RangeError", "getRecommendedTimeoutMillis: originalTimeout must be between 0 and 2147483647");
    return;
  }
  std::vector<nacre::JsValue> elems;
  bool is_null = false;
  if (!call.AsJsArray(1, "uiContentFlags", false, &is_null, &elems)) return;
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
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "accessibilityRecommendedTimeout", "(I[Ljava/lang/String;)I");
  jint res = env->CallIntMethod(NacreBridge(), mid, static_cast<jint>(ms), arr);
  env->DeleteLocalRef(arr);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnInt(static_cast<int64_t>(res));
}

void AccessibilityManager_interrupt(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "interrupt")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(BridgeClass(env), "accessibilityInterrupt", "()V");
  env->CallVoidMethod(NacreBridge(), mid);
  NacreCheckJavaException(env, call);
}

// ---- Generic View Accessibility Property Helpers ----

struct PropPair {
  const char* getter;
  const char* setter;
};

void View_nullableTextGet(nacre::NativeCall& call, void* data) {
  auto* p = static_cast<PropPair*>(data);
  if (!NacreRequireSelf(call, p->getter)) return;
  JNIEnv* env = NacreCurrentEnv();
  jmethodID mid = env->GetMethodID(BridgeClass(env), p->getter, "(J)Ljava/lang/String;");
  auto res = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr())));
  if (NacreCheckJavaException(env, call)) return;
  if (!res) { call.ReturnNull(); return; }
  call.ReturnUtf16(NacreFromCharSequence(env, res));
}

void View_nullableTextSet(nacre::NativeCall& call, void* data) {
  auto* p = static_cast<PropPair*>(data);
  if (!NacreRequireSelf(call, p->setter)) return;
  JNIEnv* env = NacreCurrentEnv();
  jstring jval = nullptr;
  if (!call.IsNullOrUndefined(0)) {
    std::u16string s;
    if (!call.AsUtf16(0, &s)) return;
    jval = NacreToJString(env, s);
  }
  jmethodID mid = env->GetMethodID(BridgeClass(env), p->setter, "(JLjava/lang/String;)V");
  env->CallVoidMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), jval);
  if (jval) env->DeleteLocalRef(jval);
  NacreCheckJavaException(env, call);
}

void View_boolGet(nacre::NativeCall& call, void* data) {
  auto* p = static_cast<PropPair*>(data);
  if (!NacreRequireSelf(call, p->getter)) return;
  JNIEnv* env = NacreCurrentEnv();
  jmethodID mid = env->GetMethodID(BridgeClass(env), p->getter, "(J)Z");
  jboolean res = env->CallBooleanMethod(NacreBridge(), mid, ObjId(call.SelfPtr()));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void View_boolSet(nacre::NativeCall& call, void* data) {
  auto* p = static_cast<PropPair*>(data);
  if (!NacreRequireSelf(call, p->setter)) return;
  bool val = false;
  if (!call.AsBool(0, &val)) return;
  JNIEnv* env = NacreCurrentEnv();
  jmethodID mid = env->GetMethodID(BridgeClass(env), p->setter, "(JZ)V");
  env->CallVoidMethod(
      NacreBridge(), mid, ObjId(call.SelfPtr()), static_cast<jboolean>(val ? JNI_TRUE : JNI_FALSE));
  NacreCheckJavaException(env, call);
}

void View_enumStringGet(nacre::NativeCall& call, void* data) {
  auto* p = static_cast<PropPair*>(data);
  if (!NacreRequireSelf(call, p->getter)) return;
  JNIEnv* env = NacreCurrentEnv();
  jmethodID mid = env->GetMethodID(BridgeClass(env), p->getter, "(J)Ljava/lang/String;");
  auto res = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr())));
  if (NacreCheckJavaException(env, call)) return;
  if (!res) { call.ReturnNull(); return; }
  call.ReturnUtf16(NacreFromCharSequence(env, res));
}

void View_warnableStringSet(nacre::NativeCall& call, void* data) {
  auto* p = static_cast<PropPair*>(data);
  if (!NacreRequireSelf(call, p->setter)) return;
  JNIEnv* env = NacreCurrentEnv();
  jstring jval = nullptr;
  if (!call.IsNullOrUndefined(0)) {
    std::u16string s;
    if (!call.AsUtf16(0, &s)) return;
    jval = NacreToJString(env, s);
  }
  jmethodID mid = env->GetMethodID(BridgeClass(env), p->setter, "(JLjava/lang/String;)Ljava/lang/String;");
  auto warn = static_cast<jstring>(
      env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), jval));
  if (jval) env->DeleteLocalRef(jval);
  if (NacreCheckJavaException(env, call)) return;
  if (warn) {
    std::u16string w = NacreFromCharSequence(env, warn);
    if (!w.empty()) call.Warn(std::string(w.begin(), w.end()));
  }
}

void View_warnableRequiredStringSet(nacre::NativeCall& call, void* data) {
  auto* p = static_cast<PropPair*>(data);
  if (!NacreRequireSelf(call, p->setter)) return;
  std::u16string s;
  if (!call.AsUtf16(0, &s)) return;
  JNIEnv* env = NacreCurrentEnv();
  jstring jval = NacreToJString(env, s);
  jmethodID mid = env->GetMethodID(BridgeClass(env), p->setter, "(JLjava/lang/String;)Ljava/lang/String;");
  auto warn = static_cast<jstring>(
      env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), jval));
  env->DeleteLocalRef(jval);
  if (NacreCheckJavaException(env, call)) return;
  if (warn) {
    std::u16string w = NacreFromCharSequence(env, warn);
    if (!w.empty()) call.Warn(std::string(w.begin(), w.end()));
  }
}

void View_refGet(nacre::NativeCall& call, void* data) {
  auto* p = static_cast<PropPair*>(data);
  if (!NacreRequireSelf(call, p->getter)) return;
  JNIEnv* env = NacreCurrentEnv();
  jmethodID mid = env->GetMethodID(BridgeClass(env), p->getter, "(J)Landroid/view/View;");
  jobject res = env->CallObjectMethod(NacreBridge(), mid, ObjId(call.SelfPtr()));
  if (NacreCheckJavaException(env, call)) return;
  if (!res) { call.ReturnNull(); return; }
  void* ptr = NacreIntern(env, res);
  std::string cls_name = NacreClassName(env, ptr);
  env->DeleteLocalRef(res);
  call.ReturnNative({ptr, cls_name});
}

void View_refSet(nacre::NativeCall& call, void* data) {
  auto* p = static_cast<PropPair*>(data);
  if (!NacreRequireSelf(call, p->setter)) return;
  void* target_ptr = nullptr;
  if (!call.AsNative(0, "View", true, p->setter, &target_ptr)) return;
  JNIEnv* env = NacreCurrentEnv();
  jmethodID mid = env->GetMethodID(BridgeClass(env), p->setter, "(JJ)V");
  env->CallVoidMethod(
      NacreBridge(), mid, ObjId(call.SelfPtr()), target_ptr ? ObjId(target_ptr) : static_cast<jlong>(0));
  NacreCheckJavaException(env, call);
}

void View_performAccessibilityActionRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "performAccessibilityAction")) return;
  std::u16string action;
  if (!call.AsUtf16(0, &action)) return;
  JNIEnv* env = NacreCurrentEnv();
  jstring jargs = nullptr;
  if (call.ArgCount() >= 2 && !call.IsNullOrUndefined(1)) {
    std::u16string args_json;
    if (!call.AsUtf16(1, &args_json)) return;
    jargs = NacreToJString(env, args_json);
  }
  jstring jact = NacreToJString(env, action);
  static jmethodID mid = env->GetMethodID(
      BridgeClass(env), "viewPerformAccessibilityAction", "(JLjava/lang/String;Ljava/lang/String;)Z");
  jboolean res = env->CallBooleanMethod(NacreBridge(), mid, ObjId(call.SelfPtr()), jact, jargs);
  env->DeleteLocalRef(jact);
  if (jargs) env->DeleteLocalRef(jargs);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

void View_hasSortDirection(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jmethodID mid = env->GetMethodID(BridgeClass(env), "accessibilityHasSortDirection", "()Z");
  jboolean res = env->CallBooleanMethod(NacreBridge(), mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnBool(res == JNI_TRUE);
}

PropPair kContentDesc{"viewGetContentDescription", "viewSetContentDescription"};
PropPair kStateDesc{"viewGetStateDescription", "viewSetStateDescription"};
PropPair kTooltip{"viewGetTooltipText", "viewSetTooltipText"};
PropPair kPaneTitle{"viewGetAccessibilityPaneTitle", "viewSetAccessibilityPaneTitle"};
PropPair kHeading{"viewGetIsAccessibilityHeading", "viewSetIsAccessibilityHeading"};
PropPair kSrFocus{"viewGetIsScreenReaderFocusable", "viewSetIsScreenReaderFocusable"};
PropPair kLiveRegion{"viewGetAccessibilityLiveRegion", "viewSetAccessibilityLiveRegion"};
PropPair kImportance{"viewGetImportantForAccessibility", "viewSetImportantForAccessibility"};
PropPair kDataSens{"viewGetAccessibilityDataSensitive", "viewSetAccessibilityDataSensitive"};
PropPair kLabelFor{"viewGetLabelFor", "viewSetLabelFor"};
PropPair kTravBefore{"viewGetTraversalBefore", "viewSetTraversalBefore"};
PropPair kTravAfter{"viewGetTraversalAfter", "viewSetTraversalAfter"};
PropPair kFocused{"viewIsAccessibilityFocused", "viewIsAccessibilityFocused"};
PropPair kRole{"viewGetAccessibilityRole", "viewSetAccessibilityRole"};
PropPair kChecked{"viewGetAccessibilityCheckedJson", "viewSetAccessibilityCheckedJson"};
PropPair kActions{"viewGetAccessibilityActionsJson", "viewSetAccessibilityActionsJson"};
PropPair kRoleDesc{"viewGetAccessibilityRoleDescription", "viewSetAccessibilityRoleDescription"};
PropPair kRange{"viewGetAccessibilityRangeInfoJson", "viewSetAccessibilityRangeInfoJson"};
PropPair kExpanded{"viewGetAccessibilityExpandedJson", "viewSetAccessibilityExpandedJson"};
PropPair kCollection{"viewGetAccessibilityCollectionInfoJson", "viewSetAccessibilityCollectionInfoJson"};
PropPair kCollItem{"viewGetAccessibilityCollectionItemInfoJson", "viewSetAccessibilityCollectionItemInfoJson"};

}  // namespace

void RegisterAccessibilityHelpers(nacre::Engine* engine, int sdk_int) {
  nacre::NativeClassDef am;
  am.name = "AccessibilityManager";
  am.super_name = "EventTarget";
  am.constructable = false;
  am.unconstructable_hint = "Illegal constructor: use application.accessibilityManager";
  am.properties = {
      {"isEnabled", AccessibilityManager_boolGet, nullptr, const_cast<char*>("accessibilityIsEnabled")},
      {"isTouchExplorationEnabled", AccessibilityManager_boolGet, nullptr,
       const_cast<char*>("accessibilityIsTouchExplorationEnabled")},
  };
  if (sdk_int >= 31) {
    am.properties.push_back(
        {"accessibilityFocusColor", AccessibilityManager_intGet, nullptr, const_cast<char*>("accessibilityFocusColor")});
    am.properties.push_back(
        {"accessibilityFocusStrokeWidth", AccessibilityManager_intGet, nullptr,
         const_cast<char*>("accessibilityFocusStrokeWidth")});
  }
  if (sdk_int >= 33) {
    am.properties.push_back(
        {"isAudioDescriptionRequested", AccessibilityManager_boolGet, nullptr,
         const_cast<char*>("accessibilityIsAudioDescriptionRequested")});
  }
  if (sdk_int >= 36) {
    am.properties.push_back(
        {"isHighContrastTextEnabled", AccessibilityManager_boolGet, nullptr,
         const_cast<char*>("accessibilityIsHighContrastTextEnabled")});
  }
  am.methods = {
      {"getRecommendedTimeoutMillis", AccessibilityManager_getRecommendedTimeoutMillis, nullptr},
      {"interrupt", AccessibilityManager_interrupt, nullptr},
  };
  engine->RegisterClass(std::move(am));

  std::vector<nacre::NativePropertyDef> view_props = {
      {"contentDescription", View_nullableTextGet, View_nullableTextSet, &kContentDesc},
      {"stateDescription", View_nullableTextGet, View_nullableTextSet, &kStateDesc},
      {"tooltipText", View_nullableTextGet, View_nullableTextSet, &kTooltip},
      {"accessibilityPaneTitle", View_nullableTextGet, View_nullableTextSet, &kPaneTitle},
      {"isAccessibilityHeading", View_boolGet, View_boolSet, &kHeading},
      {"isScreenReaderFocusable", View_boolGet, View_boolSet, &kSrFocus},
      {"accessibilityLiveRegion", View_enumStringGet, View_warnableRequiredStringSet, &kLiveRegion},
      {"importantForAccessibility", View_enumStringGet, View_warnableRequiredStringSet, &kImportance},
      {"labelFor", View_refGet, View_refSet, &kLabelFor},
      {"accessibilityTraversalBefore", View_refGet, View_refSet, &kTravBefore},
      {"accessibilityTraversalAfter", View_refGet, View_refSet, &kTravAfter},
      {"isAccessibilityFocused", View_boolGet, nullptr, &kFocused},
      {"accessibilityRole", View_enumStringGet, View_warnableStringSet, &kRole},
      {"_accessibilityCheckedJson", View_enumStringGet, View_warnableRequiredStringSet, &kChecked},
      {"_accessibilityActionsJson", View_enumStringGet, View_warnableRequiredStringSet, &kActions},
      {"accessibilityRoleDescription", View_nullableTextGet, View_nullableTextSet, &kRoleDesc},
      {"_accessibilityRangeInfoJson", View_enumStringGet, View_warnableRequiredStringSet, &kRange},
      {"_accessibilityCollectionInfoJson", View_enumStringGet, View_warnableRequiredStringSet, &kCollection},
      {"_accessibilityCollectionItemInfoJson", View_enumStringGet, View_warnableRequiredStringSet, &kCollItem},
  };
  if (sdk_int >= 34) {
    view_props.push_back(
        {"accessibilityDataSensitive", View_enumStringGet, View_warnableRequiredStringSet, &kDataSens});
  }
  if (sdk_int >= 36) {
    view_props.push_back(
        {"_accessibilityExpandedJson", View_enumStringGet, View_warnableRequiredStringSet, &kExpanded});
  }

  engine->ExtendClass(
      "View",
      std::move(view_props),
      {{"_performAccessibilityAction", View_performAccessibilityActionRaw, nullptr}},
      {},
      {{"_hasSortDirection", View_hasSortDirection, nullptr}});
}
