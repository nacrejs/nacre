// Handwritten C++ native bindings and extensions for UIViewController:
//   - NacreViewController allocation for page override support (orientation / status bar)
//   - ControllerClassName wrapper dispatch for presentedViewController / presentingViewController / parentViewController
//   - view (readonly), tabBarItem (null_resettable ownership refresh)
//   - Page override properties (supportedInterfaceOrientations, preferredInterfaceOrientationForPresentation,
//     prefersInterfaceOrientationLocked, prefersStatusBarHidden, preferredStatusBarStyle)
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

static const char* ControllerClassName(UIViewController* vc) {
  if ([vc isKindOfClass:UINavigationController.class]) return "UINavigationController";
  if ([vc isKindOfClass:UITabBarController.class]) return "UITabBarController";
  return "UIViewController";
}

void NacreController_UIViewController_Ctor(nacre::NativeCall& call, void*) {
  // Allocate NacreViewController (defined in NacrePageOverrides.mm) so UIKit invokes our
  // overridden orientation and status bar getters while remaining a UIViewController subclass.
  Class cls = NSClassFromString(@"NacreViewController") ?: UIViewController.class;
  UIViewController* vc = [[cls alloc] init];
  call.BindSelf({NacreKeep(vc), "UIViewController"});
}

static void Controller_view_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "view");
  if (!raw) return;
  UIViewController* vc = (__bridge UIViewController*)raw;
  call.ReturnOwnedNative("view", {NacreKeep(vc.view), "UIView"});
}

static void Controller_presentedViewController_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "presentedViewController");
  if (!raw) return;
  UIViewController* vc = (__bridge UIViewController*)raw;
  UIViewController* presented = vc.presentedViewController;
  call.ReturnOwnedNative("presentedViewController",
                         {NacreKeep(presented), ControllerClassName(presented)});
}

static void Controller_presentingViewController_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "presentingViewController");
  if (!raw) return;
  UIViewController* vc = (__bridge UIViewController*)raw;
  UIViewController* presenting = vc.presentingViewController;
  call.ReturnOwnedNative("presentingViewController",
                         {NacreKeep(presenting), ControllerClassName(presenting)});
}

static void Controller_parentViewController_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "parentViewController");
  if (!raw) return;
  UIViewController* vc = (__bridge UIViewController*)raw;
  UIViewController* parent = vc.parentViewController;
  call.ReturnOwnedNative("parentViewController",
                         {NacreKeep(parent), ControllerClassName(parent)});
}

static void Controller_tabBarItem_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "tabBarItem");
  if (!raw) return;
  UIViewController* vc = (__bridge UIViewController*)raw;
  call.ReturnOwnedNative("tabBarItem", {NacreKeep(vc.tabBarItem), "UITabBarItem"});
}

static void Controller_tabBarItem_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "tabBarItem");
  if (!raw) return;
  void* item_ptr = nullptr;
  if (!call.AsNative(0, "UITabBarItem", true, "tabBarItem", &item_ptr)) return;
  id obj = (__bridge id)item_ptr;
  if (obj != nil && ![obj isKindOfClass:UITabBarItem.class]) {
    call.ThrowTypeError("tabBarItem needs a UITabBarItem or null");
    return;
  }
  UIViewController* vc = (__bridge UIViewController*)raw;
  vc.tabBarItem = (UITabBarItem*)obj;
  // Writing null resets tabBarItem to a newly created system item; own the live native item.
  call.ReturnOwnedNative("tabBarItem", {NacreKeep(vc.tabBarItem), "UITabBarItem"});
}

static void WritePageOverride(nacre::NativeCall& call, UIViewController* vc,
                              NSString* key, id value) {
  std::string error;
  NacreClearUnknownEnumValue();
  NacreDomainWrite(vc, key, value, &error);
  if (!error.empty()) {
    if (NacreSawUnknownEnumValue()) {
      call.Warn(error);
    } else {
      call.ThrowTypeError(error);
    }
  }
}

static void Controller_supportedInterfaceOrientations_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "supportedInterfaceOrientations");
  if (!raw) return;
  id val = NacreDomainRead((__bridge UIViewController*)raw, @"supportedInterfaceOrientations");
  std::vector<std::string> out;
  if ([val isKindOfClass:NSArray.class]) {
    for (id item in (NSArray*)val) {
      if ([item isKindOfClass:NSString.class]) out.push_back(((NSString*)item).UTF8String);
    }
  }
  call.ReturnStringArray(out);
}

static void Controller_supportedInterfaceOrientations_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "supportedInterfaceOrientations");
  if (!raw) return;
  std::vector<std::string> names;
  if (!call.AsStringArray(0, "supportedInterfaceOrientations", &names)) return;
  NSMutableArray<NSString*>* arr = [NSMutableArray arrayWithCapacity:names.size()];
  for (const std::string& n : names) [arr addObject:@(n.c_str())];
  WritePageOverride(call, (__bridge UIViewController*)raw,
                    @"supportedInterfaceOrientations", arr);
}

static void Controller_preferredInterfaceOrientationForPresentation_Get(
    nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "preferredInterfaceOrientationForPresentation");
  if (!raw) return;
  id val = NacreDomainRead((__bridge UIViewController*)raw,
                           @"preferredInterfaceOrientationForPresentation");
  NSString* str = [val isKindOfClass:NSString.class] ? (NSString*)val : @"unknown";
  call.ReturnString(str.UTF8String);
}

static void Controller_preferredInterfaceOrientationForPresentation_Set(
    nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "preferredInterfaceOrientationForPresentation");
  if (!raw) return;
  std::string name;
  if (!call.AsString(0, &name)) return;
  WritePageOverride(call, (__bridge UIViewController*)raw,
                    @"preferredInterfaceOrientationForPresentation", @(name.c_str()));
}

static void Controller_prefersInterfaceOrientationLocked_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "prefersInterfaceOrientationLocked");
  if (!raw) return;
  id val = NacreDomainRead((__bridge UIViewController*)raw, @"prefersInterfaceOrientationLocked");
  call.ReturnBool([val boolValue]);
}

static void Controller_prefersInterfaceOrientationLocked_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "prefersInterfaceOrientationLocked");
  if (!raw) return;
  bool b = false;
  if (!call.AsBool(0, &b)) return;
  WritePageOverride(call, (__bridge UIViewController*)raw,
                    @"prefersInterfaceOrientationLocked", @(b));
}

static void Controller_prefersStatusBarHidden_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "prefersStatusBarHidden");
  if (!raw) return;
  id val = NacreDomainRead((__bridge UIViewController*)raw, @"prefersStatusBarHidden");
  call.ReturnBool([val boolValue]);
}

static void Controller_prefersStatusBarHidden_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "prefersStatusBarHidden");
  if (!raw) return;
  bool b = false;
  if (!call.AsBool(0, &b)) return;
  WritePageOverride(call, (__bridge UIViewController*)raw, @"prefersStatusBarHidden", @(b));
}

static void Controller_preferredStatusBarStyle_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "preferredStatusBarStyle");
  if (!raw) return;
  id val = NacreDomainRead((__bridge UIViewController*)raw, @"preferredStatusBarStyle");
  NSString* str = [val isKindOfClass:NSString.class] ? (NSString*)val : @"default";
  call.ReturnString(str.UTF8String);
}

static void Controller_preferredStatusBarStyle_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "preferredStatusBarStyle");
  if (!raw) return;
  std::string name;
  if (!call.AsString(0, &name)) return;
  WritePageOverride(call, (__bridge UIViewController*)raw,
                    @"preferredStatusBarStyle", @(name.c_str()));
}

}  // namespace nacre_bridge

@interface NacreControllerBridgeRegistration : NSObject
@end
@implementation NacreControllerBridgeRegistration
+ (void)load {
  nacre_bridge::NacreExtendNativeClass(
      "UIViewController",
      {
          {"view", nacre_bridge::Controller_view_Get, nullptr, nullptr},
          {"presentedViewController", nacre_bridge::Controller_presentedViewController_Get, nullptr, nullptr},
          {"presentingViewController", nacre_bridge::Controller_presentingViewController_Get, nullptr, nullptr},
          {"parentViewController", nacre_bridge::Controller_parentViewController_Get, nullptr, nullptr},
          {"tabBarItem", nacre_bridge::Controller_tabBarItem_Get, nacre_bridge::Controller_tabBarItem_Set, nullptr},
          {"supportedInterfaceOrientations", nacre_bridge::Controller_supportedInterfaceOrientations_Get, nacre_bridge::Controller_supportedInterfaceOrientations_Set, nullptr},
          {"preferredInterfaceOrientationForPresentation", nacre_bridge::Controller_preferredInterfaceOrientationForPresentation_Get, nacre_bridge::Controller_preferredInterfaceOrientationForPresentation_Set, nullptr},
          {"prefersStatusBarHidden", nacre_bridge::Controller_prefersStatusBarHidden_Get, nacre_bridge::Controller_prefersStatusBarHidden_Set, nullptr},
          {"preferredStatusBarStyle", nacre_bridge::Controller_preferredStatusBarStyle_Get, nacre_bridge::Controller_preferredStatusBarStyle_Set, nullptr},
      },
      {}, {}, {});
  if (@available(iOS 26.0, *)) {
    nacre_bridge::NacreExtendNativeClass(
        "UIViewController",
        {
            {"prefersInterfaceOrientationLocked", nacre_bridge::Controller_prefersInterfaceOrientationLocked_Get, nacre_bridge::Controller_prefersInterfaceOrientationLocked_Set, nullptr},
        },
        {}, {}, {});
  }
}
@end
