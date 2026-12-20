// Handwritten C++ native bindings and extensions for Batch 1B core/scene classes:
//   - NSObject root class (objc/NSObject.h lives outside Foundation headers)
//   - UIColor.colorWithRed(red, { green, blue, alpha })
//   - UISceneSession.role, UIScene.activationState
//   - UIWindow custom lazy constructor, windowScene, and rootViewController
#import "NacreBridge.h"

namespace nacre_bridge {

static void* RequireSelf(nacre::NativeCall& call, const char* what) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(call.IsInstance()
      ? std::string(what) + ": this object is not connected to a scene yet"
      : std::string(what) + ": Illegal invocation");
    return nullptr;
  }
  return raw;
}

static void ColorWithRed(nacre::NativeCall& call, void*) {
  nacre::JsValue opts = call.Arg(1);
  if (!call.HasField(1, "green")) { call.ThrowTypeError("colorWithRed needs { green }"); return; }
  if (!call.HasField(1, "blue")) { call.ThrowTypeError("colorWithRed needs { blue }"); return; }
  if (!call.HasField(1, "alpha")) { call.ThrowTypeError("colorWithRed needs { alpha }"); return; }
  double r = 0.0, g = 0.0, b = 0.0, a = 1.0;
  if (!call.AsDouble(0, "colorWithRed", &r)) return;
  if (!call.ReadDoubleField(opts, "green", "green", &g)) return;
  if (!call.ReadDoubleField(opts, "blue", "blue", &b)) return;
  if (!call.ReadDoubleField(opts, "alpha", "alpha", &a)) return;
  UIColor* color = [UIColor colorWithRed:(CGFloat)r green:(CGFloat)g blue:(CGFloat)b alpha:(CGFloat)a];
  call.ReturnNative({NacreKeep(color), "UIColor"});
}

static void SceneSessionRole_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "role");
  if (!raw) return;
  UISceneSession* session = (__bridge UISceneSession*)raw;
  call.ReturnString((session.role ?: @"").UTF8String);
}

static void SceneActivationState_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "activationState");
  if (!raw) return;
  UIScene* scene = (__bridge UIScene*)raw;
  NSString* name = SceneActivationName(scene.activationState);
  call.ReturnString((name ?: @"unknown").UTF8String);
}

static void WindowSceneClosureConfirmation_Get(nacre::NativeCall& call, void*) {
  if (!RequireSelf(call, "closureConfirmation")) return;
  // closureConfirmation is an iOS 27.0+ SDK property; expose undefined on earlier SDKs/OSes.
  call.ReturnUndefined();
}

void NacreScene_UIWindow_Ctor(nacre::NativeCall& call, void*) {
  if (call.ArgCount() == 0 || call.IsNullOrUndefined(0)) {
    return;
  }
  void* scene_ptr = nullptr;
  if (!call.AsNative(0, "UIWindowScene", false, "UIWindow", &scene_ptr)) return;
  UIWindowScene* scene = (__bridge UIWindowScene*)scene_ptr;
  UIWindow* win = [[UIWindow alloc] initWithWindowScene:scene];
  call.BindSelf({NacreKeep(win), "UIWindow"});
}

static void WindowScene_Get(nacre::NativeCall& call, void*) {
  if (!call.IsInstance()) { call.ThrowTypeError("Illegal invocation: windowScene"); return; }
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ReturnNull();
    return;
  }
  UIWindow* win = (__bridge UIWindow*)raw;
  call.ReturnNative({NacreKeep(win.windowScene), "UIWindowScene"});
}

static void WindowScene_Set(nacre::NativeCall& call, void*) {
  if (!call.IsInstance()) { call.ThrowTypeError("Illegal invocation: windowScene"); return; }
  void* scene_ptr = nullptr;
  auto* raw = call.SelfPtr();
  if (!raw) {
    if (call.IsNullOrUndefined(0)) return;
    if (!call.AsNative(0, "UIWindowScene", false, "windowScene", &scene_ptr)) return;
    UIWindowScene* scene = (__bridge UIWindowScene*)scene_ptr;
    UIWindow* win = [[UIWindow alloc] initWithWindowScene:scene];
    call.BindSelf({NacreKeep(win), "UIWindow"});
    return;
  }
  if (!call.AsNative(0, "UIWindowScene", true, "windowScene", &scene_ptr)) return;
  UIWindow* win = (__bridge UIWindow*)raw;
  win.windowScene = (__bridge UIWindowScene*)scene_ptr;
}

static const char* ControllerClassForWindow(UIViewController* vc) {
  if ([vc isKindOfClass:UINavigationController.class]) return "UINavigationController";
  if ([vc isKindOfClass:UITabBarController.class]) return "UITabBarController";
  return "UIViewController";
}

static void WindowRootVC_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "rootViewController");
  if (!raw) return;
  UIWindow* win = (__bridge UIWindow*)raw;
  UIViewController* vc = win.rootViewController;
  call.ReturnOwnedNative("rootViewController", {NacreKeep(vc), ControllerClassForWindow(vc)});
}

static void WindowRootVC_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "rootViewController");
  if (!raw) return;
  void* vc_ptr = nullptr;
  if (!call.AsNative(0, "UIViewController", true, "rootViewController", &vc_ptr)) return;
  id obj = (__bridge id)vc_ptr;
  if (obj != nil && ![obj isKindOfClass:UIViewController.class]) {
    call.ThrowTypeError("rootViewController must be a UIViewController or null");
    return;
  }
  UIWindow* win = (__bridge UIWindow*)raw;
  win.rootViewController = (UIViewController*)obj;
  call.Own("rootViewController", call.Arg(0));
}

}  // namespace nacre_bridge

@interface NacreBatch1BBridgeRegistration : NSObject
@end
@implementation NacreBatch1BBridgeRegistration
+ (void)load {
  nacre::NativeClassDef nsObject;
  nsObject.name = "NSObject";
  nsObject.super_name = "EventTarget";
  nsObject.constructable = false;
  nsObject.unconstructable_hint = "cannot be constructed";
  nacre_bridge::NacreRegisterNativeClass(std::move(nsObject));

  nacre_bridge::NacreExtendNativeClass(
      "UIColor", {}, {}, {}, {{"colorWithRed", nacre_bridge::ColorWithRed, nullptr}});
  nacre_bridge::NacreExtendNativeClass(
      "UISceneSession", {{"role", nacre_bridge::SceneSessionRole_Get, nullptr, nullptr}}, {}, {}, {});
  nacre_bridge::NacreExtendNativeClass(
      "UIScene", {{"activationState", nacre_bridge::SceneActivationState_Get, nullptr, nullptr}}, {}, {}, {});
  nacre_bridge::NacreExtendNativeClass(
      "UIWindowScene", {{"closureConfirmation", nacre_bridge::WindowSceneClosureConfirmation_Get, nullptr, nullptr}}, {}, {}, {});
  nacre_bridge::NacreExtendNativeClass(
      "UIWindow",
      {
          {"windowScene", nacre_bridge::WindowScene_Get, nacre_bridge::WindowScene_Set, nullptr},
          {"rootViewController", nacre_bridge::WindowRootVC_Get, nacre_bridge::WindowRootVC_Set, nullptr},
      },
      {}, {}, {});
}
@end
