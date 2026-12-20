// Handwritten C++ native bindings and extensions for nav-bars:
//   - UIBarButtonItem custom ctor, style ('done' -> 'prominent' alias), static factories, click event
//   - UINavigationItem leftBarButtonItems / rightBarButtonItems
//   - UINavigationController custom ctor (NacreNavigationController), stack properties/methods,
//     navigation bar / toolbar visibility, keepsInteractivePopGestureWhenBarHidden, beforeshow/show/@stack
//   - UITabBarItem custom ctor (with pure UIColor badgeColor)
//   - UITabBar pure UIColor tintColor
//   - UITabBarController custom ctor (NacreTabBarController), viewControllers, selection, tabselect
//   - UIToolbar items, setItems, pure UIColor tintColor
//   - UISearchBar text, scopeButtonTitles, searchTextField, inputAccessoryView, tintColor,
//     keyboardAppearance / textContentType, and 8 delegate events
#import "NacreBridge.h"

#import <cmath>
#import <objc/runtime.h>
#import <string>
#import <vector>

static const void* kNacreNavBarsBarButtonTargetKey = &kNacreNavBarsBarButtonTargetKey;
static const void* kNacreNavBarsNavDelegateKey = &kNacreNavBarsNavDelegateKey;
static const void* kNacreNavBarsKeepsPopKey = &kNacreNavBarsKeepsPopKey;
static const void* kNacreNavBarsTabDelegateKey = &kNacreNavBarsTabDelegateKey;
static const void* kNacreNavBarsSearchBarDelegateKey = &kNacreNavBarsSearchBarDelegateKey;

namespace nacre_bridge {

static const char* NavBarsControllerClassName(UIViewController* vc) {
  if ([vc isKindOfClass:UINavigationController.class]) return "UINavigationController";
  if ([vc isKindOfClass:UITabBarController.class]) return "UITabBarController";
  if ([vc isKindOfClass:UIAlertController.class]) return "UIAlertController";
  if ([vc isKindOfClass:UIActivityViewController.class]) return "UIActivityViewController";
  if ([vc isKindOfClass:NSClassFromString(@"UIImagePickerController")]) {
    return "UIImagePickerController";
  }
  return "UIViewController";
}

static const char* NavBarsAccessoryClassName(UIView* view) {
  if ([view isKindOfClass:UIToolbar.class]) return "UIToolbar";
  if ([view isKindOfClass:UISearchBar.class]) return "UISearchBar";
  return "UIView";
}

}  // namespace nacre_bridge

// Target for UIBarButtonItem. The item stores it as an associated object and sets item.target
// (which is weak), so there is no retain cycle.
@interface NacreNavBarsBarButtonTarget : NSObject
@property(nonatomic, weak) UIBarButtonItem* item;
- (IBAction)fire:(id)sender;
@end

@implementation NacreNavBarsBarButtonTarget
- (IBAction)fire:(id)sender {
  UIBarButtonItem* target = self.item ?: ([sender isKindOfClass:UIBarButtonItem.class] ? sender : nil);
  if (target == nil) return;
  nacre_bridge::NacreEmitEvent(target, "UIBarButtonItem", @"click");
}
@end

// Navigation controller delegate: forwards beforeshow / show when subscribed and keeps @stack
// enabled permanently so interactive pops and Back taps rebuild the JS viewControllers ownership edge.
@interface NacreNavBarsNavDelegate : NSObject <UINavigationControllerDelegate>
@property(nonatomic, strong) NSMutableSet<NSString*>* types;
@end

@implementation NacreNavBarsNavDelegate

- (void)emit:(NSString*)type from:(UINavigationController*)nav with:(UIViewController*)vc {
  if (![self.types containsObject:type]) return;
  nacre_bridge::NacreEmitEventWithObject(nav, "UINavigationController", type, vc,
                                         nacre_bridge::NavBarsControllerClassName(vc),
                                         "UINavigationControllerEvent");
}

- (void)emitStack:(UINavigationController*)nav {
  if (nav == nil || ![self.types containsObject:@"@stack"]) return;
  nacre_bridge::NacreEmitEvent(nav, "UINavigationController", @"@stack");
}

- (void)navigationController:(UINavigationController*)navigationController
      willShowViewController:(UIViewController*)viewController
                    animated:(BOOL)animated {
  (void)animated;
  [self emit:@"beforeshow" from:navigationController with:viewController];
  id<UIViewControllerTransitionCoordinator> coordinator =
      navigationController.transitionCoordinator;
  if (coordinator != nil && [self.types containsObject:@"@stack"]) {
    __weak NacreNavBarsNavDelegate* weakSelf = self;
    __weak UINavigationController* weakNav = navigationController;
    [coordinator animateAlongsideTransition:nil
                                 completion:^(id<UIViewControllerTransitionCoordinatorContext> ctx) {
                                   (void)ctx;
                                   [weakSelf emitStack:weakNav];
                                 }];
  }
}

- (void)navigationController:(UINavigationController*)navigationController
       didShowViewController:(UIViewController*)viewController
                    animated:(BOOL)animated {
  (void)animated;
  [self emit:@"show" from:navigationController with:viewController];
  [self emitStack:navigationController];
}

@end

// Tab bar controller delegate: emits tabselect when the user switches tabs.
@interface NacreNavBarsTabDelegate : NSObject <UITabBarControllerDelegate>
@property(nonatomic, strong) NSMutableSet<NSString*>* types;
@end

@implementation NacreNavBarsTabDelegate

- (void)tabBarController:(UITabBarController*)tabBarController
    didSelectViewController:(UIViewController*)viewController {
  if (![self.types containsObject:@"tabselect"]) return;
  nacre_bridge::NacreEmitEventWithObject(tabBarController, "UITabBarController", @"tabselect",
                                         viewController,
                                         nacre_bridge::NavBarsControllerClassName(viewController),
                                         "UITabBarControllerEvent");
}

@end

// Search bar delegate: emits the 8 void notification events when subscribed.
@interface NacreNavBarsSearchBarDelegate : NSObject <UISearchBarDelegate>
@property(nonatomic, strong) NSMutableSet<NSString*>* types;
@end

@implementation NacreNavBarsSearchBarDelegate

- (void)emit:(NSString*)type from:(UISearchBar*)searchBar {
  if (![self.types containsObject:type]) return;
  nacre_bridge::NacreEmitEvent(searchBar, "UISearchBar", type);
}

- (void)searchBarTextDidBeginEditing:(UISearchBar*)searchBar {
  [self emit:@"focus" from:searchBar];
}
- (void)searchBarTextDidEndEditing:(UISearchBar*)searchBar {
  [self emit:@"blur" from:searchBar];
}
- (void)searchBar:(UISearchBar*)searchBar textDidChange:(NSString*)searchText {
  (void)searchText;
  [self emit:@"input" from:searchBar];
}
- (void)searchBarSearchButtonClicked:(UISearchBar*)searchBar {
  [self emit:@"search" from:searchBar];
}
- (void)searchBarCancelButtonClicked:(UISearchBar*)searchBar {
  [self emit:@"cancel" from:searchBar];
}
- (void)searchBarBookmarkButtonClicked:(UISearchBar*)searchBar {
  [self emit:@"bookmarkclick" from:searchBar];
}
- (void)searchBarResultsListButtonClicked:(UISearchBar*)searchBar {
  [self emit:@"resultslistclick" from:searchBar];
}
- (void)searchBar:(UISearchBar*)searchBar selectedScopeButtonIndexDidChange:(NSInteger)scope {
  (void)scope;
  [self emit:@"scopechange" from:searchBar];
}

@end

namespace nacre_bridge {

static void* RequireNavBarsSelf(nacre::NativeCall& call, const char* what) {
  void* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(call.IsInstance()
        ? std::string(what) + ": this object is not connected to a scene yet"
        : std::string(what) + ": Illegal invocation");
    return nullptr;
  }
  return raw;
}

static bool IsJsUndefined(nacre::NativeCall& call, nacre::JsValue v) {
  return !call.IsStringValue(v) && call.DescribeValue(v) == "undefined";
}

static bool IsJsNullOrUndefined(nacre::NativeCall& call, nacre::JsValue v) {
  if (call.IsStringValue(v)) return false;
  std::string desc = call.DescribeValue(v);
  return desc == "null" || desc == "undefined";
}

static bool ReadAnimatedOption(nacre::NativeCall& call, int index, bool* out_animated) {
  *out_animated = false;
  if (index >= call.ArgCount() || call.IsNullOrUndefined(index)) return true;
  return call.ReadBoolField(call.Arg(index), "animated", false, out_animated);
}

// Rebuilds the JS ownership mirror for UINavigationController.viewControllers. During an animated
// transition (push or interactive pop), pages still animating off-screen are kept via OwnOne until
// the @stack completion fires, avoiding premature GC of JS wrappers on cancelled swipes.
static std::vector<nacre::NativeObjectRef> SyncNavViewControllersOwnership(
    nacre::NativeCall& call, UINavigationController* nav) {
  NSArray<UIViewController*>* list = nav.viewControllers ?: @[];
  std::vector<nacre::NativeObjectRef> refs;
  std::vector<nacre::JsValue> wrapped;
  refs.reserve(list.count);
  wrapped.reserve(list.count);
  const bool in_transition = (nav.transitionCoordinator != nil);
  for (UIViewController* vc in list) {
    nacre::NativeObjectRef ref{NacreKeep(vc), NavBarsControllerClassName(vc)};
    refs.push_back(ref);
    nacre::JsValue js = call.WrapObject(ref);
    if (in_transition) call.OwnOne("viewControllers", js);
    else wrapped.push_back(js);
  }
  if (!in_transition) call.OwnAll("viewControllers", wrapped);
  return refs;
}

static std::vector<nacre::NativeObjectRef> SyncTabViewControllersOwnership(
    nacre::NativeCall& call, UITabBarController* tabs) {
  NSArray<UIViewController*>* list = tabs.viewControllers ?: @[];
  std::vector<nacre::NativeObjectRef> refs;
  std::vector<nacre::JsValue> wrapped;
  refs.reserve(list.count);
  wrapped.reserve(list.count);
  for (UIViewController* vc in list) {
    nacre::NativeObjectRef ref{NacreKeep(vc), NavBarsControllerClassName(vc)};
    refs.push_back(ref);
    wrapped.push_back(call.WrapObject(ref));
  }
  call.OwnAll("viewControllers", wrapped);
  return refs;
}

BOOL NacreNavKeepsPopWhenBarHidden(UINavigationController* nav) {
  if (nav == nil) return NO;
  return [objc_getAssociatedObject(nav, kNacreNavBarsKeepsPopKey) boolValue];
}

// ---- UIView tintColor helper for UITabBar / UIToolbar / UISearchBar ----

template <typename T>
static void Bar_tintColor_Get(nacre::NativeCall& call) {
  auto* raw = RequireNavBarsSelf(call, "tintColor");
  if (!raw) return;
  T* bar = (__bridge T*)raw;
  call.ReturnOwnedNative("tintColor", {NacreKeep(bar.tintColor), "UIColor"});
}

template <typename T>
static void Bar_tintColor_Set(nacre::NativeCall& call) {
  auto* raw = RequireNavBarsSelf(call, "tintColor");
  if (!raw) return;
  T* bar = (__bridge T*)raw;
  void* val_ptr = nullptr;
  if (!call.AsNativeSetter(0, "UIColor", true, "tintColor", &val_ptr)) return;
  bar.tintColor = (__bridge UIColor*)val_ptr;
  call.Own("tintColor", call.Arg(0));
}

// ---- UIBarButtonItem ----

void NacreNavBars_UIBarButtonItem_Ctor(nacre::NativeCall& call, void*) {
  bool has_opts = call.ArgCount() > 0 && !call.IsNullOrUndefined(0);
  if (has_opts && !call.IsObjectValue(call.Arg(0))) {
    call.ThrowTypeError("new UIBarButtonItem: options must be an object");
    return;
  }

  bool has_custom_view = false;
  UIView* custom_view = nil;
  nacre::JsValue cv_val{};

  bool has_title = false;
  bool title_is_null = false;
  std::u16string title_u16;

  bool has_image = false;
  UIImage* image = nil;
  nacre::JsValue image_val{};

  bool has_style = false;
  UIBarButtonItemStyle style = UIBarButtonItemStylePlain;

  bool has_enabled = false;
  bool enabled = true;

  if (has_opts) {
    nacre::JsValue opts = call.Arg(0);
    if (call.HasField(0, "customView")) {
      cv_val = call.Field(opts, "customView");
      if (!IsJsNullOrUndefined(call, cv_val)) {
        void* cv_ptr = nullptr;
        if (!call.AsNativeValue(cv_val, "UIView", false, "new UIBarButtonItem: customView",
                                &cv_ptr)) {
          return;
        }
        custom_view = (__bridge UIView*)cv_ptr;
        has_custom_view = true;
      }
    }
    if (call.HasField(0, "title")) {
      nacre::JsValue t_val = call.Field(opts, "title");
      if (!IsJsUndefined(call, t_val)) {
        has_title = true;
        if (IsJsNullOrUndefined(call, t_val)) {
          title_is_null = true;
        } else if (!call.AsUtf16Value(t_val, &title_u16)) {
          return;
        }
      }
    }
    if (call.HasField(0, "image")) {
      image_val = call.Field(opts, "image");
      if (!IsJsUndefined(call, image_val)) {
        has_image = true;
        void* img_ptr = nullptr;
        if (!call.AsNativeValue(image_val, "UIImage", true, "new UIBarButtonItem: image",
                                &img_ptr)) {
          return;
        }
        image = (__bridge UIImage*)img_ptr;
      }
    }
    if (call.HasField(0, "style")) {
      nacre::JsValue s_val = call.Field(opts, "style");
      if (!IsJsUndefined(call, s_val)) {
        std::u16string s_u16;
        if (!call.AsUtf16Value(s_val, &s_u16)) return;
        NSString* s_ns = NSStringFromUtf16(s_u16);
        if (!BarButtonItemStyleFromName(s_ns, &style)) {
          call.Warn("unknown enum value '" + std::string(s_ns.UTF8String ?: "") +
                    "' for style; expected one of " +
                    std::string(NamesForBarButtonItemStyle().UTF8String) + ", ignored");
        } else {
          has_style = true;
        }
      }
    }
    if (call.HasField(0, "isEnabled")) {
      nacre::JsValue e_val = call.Field(opts, "isEnabled");
      if (!IsJsUndefined(call, e_val)) {
        has_enabled = true;
        if (!call.ReadBoolField(opts, "isEnabled", true, &enabled)) return;
      }
    }
  }

  UIBarButtonItem* item = has_custom_view
      ? [[UIBarButtonItem alloc] initWithCustomView:custom_view]
      : [[UIBarButtonItem alloc] init];

  // Apply options directly to UIKit before returning so subclass JS setters are not invoked during construction.
  if (has_title) item.title = title_is_null ? nil : NSStringFromUtf16(title_u16);
  if (has_image) item.image = image;
  if (has_style) item.style = style;
  if (has_enabled) item.enabled = enabled;

  call.BindSelf({NacreKeep(item), "UIBarButtonItem"});
  if (has_custom_view) call.Own("customView", cv_val);
  if (has_image && image != nil) call.Own("image", image_val);
}

static void BarButtonItem_style_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "style");
  if (!raw) return;
  UIBarButtonItem* item = (__bridge UIBarButtonItem*)raw;
  NSString* name = NameForBarButtonItemStyle(item.style);
  if (name == nil) call.ReturnNull();
  else call.ReturnString(name.UTF8String);
}

static void BarButtonItem_style_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "style");
  if (!raw) return;
  UIBarButtonItem* item = (__bridge UIBarButtonItem*)raw;
  std::string name;
  if (!call.AsString(0, &name)) return;
  UIBarButtonItemStyle val;
  if (!BarButtonItemStyleFromName(@(name.c_str()), &val)) {
    call.Warn("unknown enum value '" + name + "' for style; expected one of " +
              std::string(NamesForBarButtonItemStyle().UTF8String) + ", ignored");
    return;
  }
  item.style = val;
}

static void BarButtonItem_systemItem(nacre::NativeCall& call, void*) {
  if (call.ArgCount() == 0 || !call.IsStringValue(call.Arg(0))) {
    id given = call.ArgCount() == 0 ? nil : @(call.DescribeValue(call.Arg(0)).c_str());
    call.ThrowTypeError(EnumError(@"systemItem", given, NamesForBarButtonSystemItem()));
    return;
  }
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  NSString* name = NSStringFromUtf16(u16);
  UIBarButtonSystemItem systemItem;
  if (!BarButtonSystemItemFromName(name, &systemItem)) {
    call.ThrowTypeError(EnumError(@"systemItem", name, NamesForBarButtonSystemItem()));
    return;
  }
  UIBarButtonItem* made =
      [[UIBarButtonItem alloc] initWithBarButtonSystemItem:systemItem target:nil action:nil];
  call.ReturnNative({NacreKeep(made), "UIBarButtonItem"});
}

static void BarButtonItem_flexibleSpace(nacre::NativeCall& call, void*) {
  UIBarButtonItem* made = [UIBarButtonItem flexibleSpaceItem];
  call.ReturnNative({NacreKeep(made), "UIBarButtonItem"});
}

static void BarButtonItem_fixedSpace(nacre::NativeCall& call, void*) {
  double width = 0.0;
  if (!call.AsDouble(0, "width", &width)) return;
  UIBarButtonItem* made = [UIBarButtonItem fixedSpaceItemOfWidth:(CGFloat)width];
  call.ReturnNative({NacreKeep(made), "UIBarButtonItem"});
}

// ---- UINavigationItem ----

static void NavItem_barButtonItems_Get(nacre::NativeCall& call, const char* slot,
                                       NSArray<UIBarButtonItem*>* items) {
  std::vector<nacre::NativeObjectRef> refs;
  std::vector<nacre::JsValue> wrapped;
  NSArray<UIBarButtonItem*>* list = items ?: @[];
  refs.reserve(list.count);
  wrapped.reserve(list.count);
  for (UIBarButtonItem* b in list) {
    nacre::NativeObjectRef ref{NacreKeep(b), "UIBarButtonItem"};
    refs.push_back(ref);
    wrapped.push_back(call.WrapObject(ref));
  }
  call.OwnAll(slot, wrapped);
  call.ReturnNativeArray(refs);
}

static bool ReadBarButtonItemArray(nacre::NativeCall& call, const char* what,
                                   NSMutableArray<UIBarButtonItem*>* __strong* out_items,
                                   std::vector<nacre::JsValue>* out_wrapped) {
  bool is_null = false;
  std::vector<nacre::JsValue> js_items;
  if (!call.AsJsArray(0, what, false, &is_null, &js_items)) return false;
  NSMutableArray<UIBarButtonItem*>* list = [NSMutableArray arrayWithCapacity:js_items.size()];
  for (size_t i = 0; i < js_items.size(); ++i) {
    void* ptr = nullptr;
    if (!call.AsNativeValue(js_items[i], "UIBarButtonItem", false, nullptr, &ptr)) {
      call.ThrowTypeError("bar button items only accept UIBarButtonItem");
      return false;
    }
    [list addObject:(__bridge UIBarButtonItem*)ptr];
  }
  *out_items = list;
  *out_wrapped = std::move(js_items);
  return true;
}

static void NavItem_leftBarButtonItems_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "leftBarButtonItems");
  if (!raw) return;
  NavItem_barButtonItems_Get(call, "leftBarButtonItems",
                             ((__bridge UINavigationItem*)raw).leftBarButtonItems);
}

static void NavItem_leftBarButtonItems_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "leftBarButtonItems");
  if (!raw) return;
  NSMutableArray<UIBarButtonItem*>* list = nil;
  std::vector<nacre::JsValue> wrapped;
  if (!ReadBarButtonItemArray(call, "leftBarButtonItems", &list, &wrapped)) return;
  ((__bridge UINavigationItem*)raw).leftBarButtonItems = list;
  call.OwnAll("leftBarButtonItems", wrapped);
}

static void NavItem_rightBarButtonItems_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "rightBarButtonItems");
  if (!raw) return;
  NavItem_barButtonItems_Get(call, "rightBarButtonItems",
                             ((__bridge UINavigationItem*)raw).rightBarButtonItems);
}

static void NavItem_rightBarButtonItems_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "rightBarButtonItems");
  if (!raw) return;
  NSMutableArray<UIBarButtonItem*>* list = nil;
  std::vector<nacre::JsValue> wrapped;
  if (!ReadBarButtonItemArray(call, "rightBarButtonItems", &list, &wrapped)) return;
  ((__bridge UINavigationItem*)raw).rightBarButtonItems = list;
  call.OwnAll("rightBarButtonItems", wrapped);
}

// ---- UINavigationController ----

void NacreNavBars_UINavigationController_Ctor(nacre::NativeCall& call, void*) {
  UIViewController* root = nil;
  if (call.ArgCount() > 0 && !call.IsNullOrUndefined(0)) {
    void* root_ptr = nullptr;
    if (!call.AsNative(0, "UIViewController", false, "new UINavigationController", &root_ptr)) {
      return;
    }
    root = (__bridge UIViewController*)root_ptr;
  }

  // Allocate NacreNavigationController (defined in NacrePageOverrides.mm) so UIKit invokes our
  // page orientation and status bar overrides.
  Class cls = NSClassFromString(@"NacreNavigationController") ?: UINavigationController.class;
  UINavigationController* nav = nil;
  @try {
    nav = root != nil ? [[cls alloc] initWithRootViewController:root] : [[cls alloc] init];
  } @catch (NSException* e) {
    call.ThrowTypeError([NSString stringWithFormat:@"new UINavigationController: %@", e.reason].UTF8String);
    return;
  }

  call.BindSelf({NacreKeep(nav), "UINavigationController"});

  NacreNavBarsNavDelegate* d = [NacreNavBarsNavDelegate new];
  d.types = [NSMutableSet setWithObject:@"@stack"];
  objc_setAssociatedObject(nav, kNacreNavBarsNavDelegateKey, d, OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  nav.delegate = d;

  SyncNavViewControllersOwnership(call, nav);
}

static bool ReadViewControllerArray(nacre::NativeCall& call, int index, const char* what,
                                    bool allow_null, bool* is_null,
                                    const char* elem_err,
                                    NSMutableArray<UIViewController*>* __strong* out_vcs) {
  std::vector<nacre::JsValue> js_items;
  if (!call.AsJsArray(index, what, allow_null, is_null, &js_items)) return false;
  if (allow_null && *is_null) {
    *out_vcs = [NSMutableArray array];
    return true;
  }
  NSMutableArray<UIViewController*>* list = [NSMutableArray arrayWithCapacity:js_items.size()];
  for (size_t i = 0; i < js_items.size(); ++i) {
    void* ptr = nullptr;
    if (!call.AsNativeValue(js_items[i], "UIViewController", false, nullptr, &ptr)) {
      call.ThrowTypeError(elem_err);
      return false;
    }
    [list addObject:(__bridge UIViewController*)ptr];
  }
  *out_vcs = list;
  return true;
}

static void NavController_viewControllers_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "viewControllers");
  if (!raw) return;
  call.ReturnNativeArray(SyncNavViewControllersOwnership(call, (__bridge UINavigationController*)raw));
}

static void NavController_viewControllers_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "viewControllers");
  if (!raw) return;
  UINavigationController* nav = (__bridge UINavigationController*)raw;
  bool is_null = false;
  NSMutableArray<UIViewController*>* list = nil;
  if (!ReadViewControllerArray(call, 0, "viewControllers", false, &is_null,
                               "viewControllers only accepts UIViewController", &list)) {
    return;
  }
  @try {
    nav.viewControllers = list;
  } @catch (NSException* e) {
    call.ThrowTypeError([NSString stringWithFormat:@"viewControllers: %@", e.reason].UTF8String);
    return;
  }
  SyncNavViewControllersOwnership(call, nav);
}

static void NavController_topViewController_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "topViewController");
  if (!raw) return;
  UIViewController* vc = ((__bridge UINavigationController*)raw).topViewController;
  call.ReturnOwnedNative("topViewController", {NacreKeep(vc), NavBarsControllerClassName(vc)});
}

static void NavController_visibleViewController_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "visibleViewController");
  if (!raw) return;
  UIViewController* vc = ((__bridge UINavigationController*)raw).visibleViewController;
  call.ReturnOwnedNative("visibleViewController", {NacreKeep(vc), NavBarsControllerClassName(vc)});
}

static void NavController_keepsInteractivePopGestureWhenBarHidden_Get(nacre::NativeCall& call,
                                                                     void*) {
  auto* raw = RequireNavBarsSelf(call, "keepsInteractivePopGestureWhenBarHidden");
  if (!raw) return;
  call.ReturnBool(NacreNavKeepsPopWhenBarHidden((__bridge UINavigationController*)raw));
}

static void NavController_keepsInteractivePopGestureWhenBarHidden_Set(nacre::NativeCall& call,
                                                                     void*) {
  auto* raw = RequireNavBarsSelf(call, "keepsInteractivePopGestureWhenBarHidden");
  if (!raw) return;
  UINavigationController* nav = (__bridge UINavigationController*)raw;
  bool keeps = false;
  if (!call.AsBool(0, &keeps)) return;
  objc_setAssociatedObject(nav, kNacreNavBarsKeepsPopKey, keeps ? @YES : nil,
                           OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  if (nav.viewIfLoaded != nil) {
    NacreGestureSyncNavProxy(nav);
  }
}

static void NavController_pushViewController(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "pushViewController");
  if (!raw) return;
  UINavigationController* nav = (__bridge UINavigationController*)raw;
  void* vc_ptr = nullptr;
  if (!call.AsNative(0, "UIViewController", false, "pushViewController", &vc_ptr)) return;
  bool animated = false;
  if (!ReadAnimatedOption(call, 1, &animated)) return;
  @try {
    [nav pushViewController:(__bridge UIViewController*)vc_ptr animated:animated];
  } @catch (NSException* e) {
    call.ThrowTypeError([NSString stringWithFormat:@"pushViewController: %@", e.reason].UTF8String);
    return;
  }
  SyncNavViewControllersOwnership(call, nav);
  call.ReturnUndefined();
}

static void NavController_popViewController(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "popViewController");
  if (!raw) return;
  UINavigationController* nav = (__bridge UINavigationController*)raw;
  bool animated = false;
  if (!ReadAnimatedOption(call, 0, &animated)) return;
  UIViewController* popped = [nav popViewControllerAnimated:animated];
  SyncNavViewControllersOwnership(call, nav);
  if (popped == nil) call.ReturnNull();
  else call.ReturnNative({NacreKeep(popped), NavBarsControllerClassName(popped)});
}

static void ReturnPoppedControllers(nacre::NativeCall& call, NSArray<UIViewController*>* popped) {
  std::vector<nacre::NativeObjectRef> refs;
  refs.reserve(popped.count);
  for (UIViewController* vc in popped) {
    refs.push_back({NacreKeep(vc), NavBarsControllerClassName(vc)});
  }
  call.ReturnNativeArray(refs);
}

static void NavController_popToViewController(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "popToViewController");
  if (!raw) return;
  UINavigationController* nav = (__bridge UINavigationController*)raw;
  void* vc_ptr = nullptr;
  if (!call.AsNative(0, "UIViewController", false, "popToViewController", &vc_ptr)) return;
  bool animated = false;
  if (!ReadAnimatedOption(call, 1, &animated)) return;
  NSArray<UIViewController*>* popped =
      [nav popToViewController:(__bridge UIViewController*)vc_ptr animated:animated];
  SyncNavViewControllersOwnership(call, nav);
  ReturnPoppedControllers(call, popped);
}

static void NavController_popToRootViewController(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "popToRootViewController");
  if (!raw) return;
  UINavigationController* nav = (__bridge UINavigationController*)raw;
  bool animated = false;
  if (!ReadAnimatedOption(call, 0, &animated)) return;
  NSArray<UIViewController*>* popped = [nav popToRootViewControllerAnimated:animated];
  SyncNavViewControllersOwnership(call, nav);
  ReturnPoppedControllers(call, popped);
}

static void NavController_setViewControllers(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "setViewControllers");
  if (!raw) return;
  UINavigationController* nav = (__bridge UINavigationController*)raw;
  bool is_null = false;
  NSMutableArray<UIViewController*>* list = nil;
  if (!ReadViewControllerArray(call, 0, "setViewControllers", false, &is_null,
                               "setViewControllers: only accepts UIViewController", &list)) {
    return;
  }
  bool animated = false;
  if (!ReadAnimatedOption(call, 1, &animated)) return;
  @try {
    [nav setViewControllers:list animated:animated];
  } @catch (NSException* e) {
    call.ThrowTypeError([NSString stringWithFormat:@"setViewControllers: %@", e.reason].UTF8String);
    return;
  }
  SyncNavViewControllersOwnership(call, nav);
  call.ReturnUndefined();
}

static void NavController_setNavigationBarHidden(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "setNavigationBarHidden");
  if (!raw) return;
  bool hidden = false;
  if (!call.AsBool(0, &hidden)) return;
  bool animated = false;
  if (!ReadAnimatedOption(call, 1, &animated)) return;
  [(__bridge UINavigationController*)raw setNavigationBarHidden:hidden animated:animated];
  call.ReturnUndefined();
}

static void NavController_setToolbarHidden(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "setToolbarHidden");
  if (!raw) return;
  bool hidden = false;
  if (!call.AsBool(0, &hidden)) return;
  bool animated = false;
  if (!ReadAnimatedOption(call, 1, &animated)) return;
  [(__bridge UINavigationController*)raw setToolbarHidden:hidden animated:animated];
  call.ReturnUndefined();
}

static void NavController_showViewController(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "showViewController");
  if (!raw) return;
  UINavigationController* nav = (__bridge UINavigationController*)raw;
  void* vc_ptr = nullptr;
  if (!call.AsNative(0, "UIViewController", false, "showViewController", &vc_ptr)) return;
  id sender = nil;
  if (call.ArgCount() > 1 && !call.IsNullOrUndefined(1) && call.IsObjectValue(call.Arg(1)) &&
      call.HasField(1, "sender")) {
    nacre::JsValue s_val = call.Field(call.Arg(1), "sender");
    if (!IsJsNullOrUndefined(call, s_val)) {
      void* s_ptr = nullptr;
      if (!call.AsNativeValue(s_val, "NSObject", true, "showViewController: sender", &s_ptr)) {
        return;
      }
      sender = (__bridge id)s_ptr;
    }
  }
  @try {
    [nav showViewController:(__bridge UIViewController*)vc_ptr sender:sender];
  } @catch (NSException* e) {
    call.ThrowTypeError([NSString stringWithFormat:@"showViewController: %@", e.reason].UTF8String);
    return;
  }
  SyncNavViewControllersOwnership(call, nav);
  call.ReturnUndefined();
}

// ---- UITabBarItem ----

void NacreNavBars_UITabBarItem_Ctor(nacre::NativeCall& call, void*) {
  bool has_opts = call.ArgCount() > 0 && !call.IsNullOrUndefined(0);
  if (has_opts && !call.IsObjectValue(call.Arg(0))) {
    call.ThrowTypeError("new UITabBarItem: options must be an object");
    return;
  }

  bool has_title = false;
  bool title_is_null = false;
  std::u16string title_u16;

  bool has_image = false;
  UIImage* image = nil;
  nacre::JsValue image_val{};

  bool has_selected_image = false;
  UIImage* selected_image = nil;
  nacre::JsValue selected_image_val{};

  bool has_tag = false;
  NSInteger tag = 0;

  bool has_badge_value = false;
  bool badge_value_is_null = false;
  std::u16string badge_value_u16;

  bool has_badge_color = false;
  UIColor* badge_color = nil;
  nacre::JsValue badge_color_val{};

  if (has_opts) {
    nacre::JsValue opts = call.Arg(0);
    if (call.HasField(0, "title")) {
      nacre::JsValue t_val = call.Field(opts, "title");
      if (!IsJsUndefined(call, t_val)) {
        has_title = true;
        if (IsJsNullOrUndefined(call, t_val)) title_is_null = true;
        else if (!call.AsUtf16Value(t_val, &title_u16)) return;
      }
    }
    if (call.HasField(0, "image")) {
      image_val = call.Field(opts, "image");
      if (!IsJsUndefined(call, image_val)) {
        has_image = true;
        void* img_ptr = nullptr;
        if (!call.AsNativeValue(image_val, "UIImage", true, "new UITabBarItem: image", &img_ptr)) {
          return;
        }
        image = (__bridge UIImage*)img_ptr;
      }
    }
    if (call.HasField(0, "selectedImage")) {
      selected_image_val = call.Field(opts, "selectedImage");
      if (!IsJsUndefined(call, selected_image_val)) {
        has_selected_image = true;
        void* simg_ptr = nullptr;
        if (!call.AsNativeValue(selected_image_val, "UIImage", true,
                                "new UITabBarItem: selectedImage", &simg_ptr)) {
          return;
        }
        selected_image = (__bridge UIImage*)simg_ptr;
      }
    }
    if (call.HasField(0, "tag")) {
      nacre::JsValue tag_val = call.Field(opts, "tag");
      if (!IsJsUndefined(call, tag_val)) {
        has_tag = true;
        double d = 0.0;
        if (!call.AsDoubleValue(tag_val, "tag", &d)) return;
        tag = static_cast<NSInteger>(std::trunc(d));
      }
    }
    if (call.HasField(0, "badgeValue")) {
      nacre::JsValue b_val = call.Field(opts, "badgeValue");
      if (!IsJsUndefined(call, b_val)) {
        has_badge_value = true;
        if (IsJsNullOrUndefined(call, b_val)) badge_value_is_null = true;
        else if (!call.AsUtf16Value(b_val, &badge_value_u16)) return;
      }
    }
    if (call.HasField(0, "badgeColor")) {
      badge_color_val = call.Field(opts, "badgeColor");
      if (!IsJsUndefined(call, badge_color_val)) {
        has_badge_color = true;
        void* bc_ptr = nullptr;
        if (!call.AsNativeValue(badge_color_val, "UIColor", true, "new UITabBarItem: badgeColor",
                                &bc_ptr)) {
          return;
        }
        badge_color = (__bridge UIColor*)bc_ptr;
      }
    }
  }

  UITabBarItem* item = [[UITabBarItem alloc] init];
  // Apply options directly to UIKit so subclass JS setters are bypassed during construction.
  if (has_title) item.title = title_is_null ? nil : NSStringFromUtf16(title_u16);
  if (has_image) item.image = image;
  if (has_selected_image) item.selectedImage = selected_image;
  if (has_tag) item.tag = tag;
  if (has_badge_value) {
    item.badgeValue = badge_value_is_null ? nil : NSStringFromUtf16(badge_value_u16);
  }
  if (has_badge_color) item.badgeColor = badge_color;

  call.BindSelf({NacreKeep(item), "UITabBarItem"});
  if (has_image && image != nil) call.Own("image", image_val);
  if (has_selected_image && selected_image != nil) call.Own("selectedImage", selected_image_val);
  if (has_badge_color && badge_color != nil) call.Own("badgeColor", badge_color_val);
}

// ---- UITabBar ----

static void TabBar_tintColor_Get(nacre::NativeCall& call, void*) {
  Bar_tintColor_Get<UITabBar>(call);
}

static void TabBar_tintColor_Set(nacre::NativeCall& call, void*) {
  Bar_tintColor_Set<UITabBar>(call);
}

// ---- UITabBarController ----

void NacreNavBars_UITabBarController_Ctor(nacre::NativeCall& call, void*) {
  // Allocate NacreTabBarController (defined in NacrePageOverrides.mm) so UIKit invokes our
  // page orientation and status bar overrides.
  Class cls = NSClassFromString(@"NacreTabBarController") ?: UITabBarController.class;
  UITabBarController* tabs = [[cls alloc] init];
  call.BindSelf({NacreKeep(tabs), "UITabBarController"});
}

static void TabController_viewControllers_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "viewControllers");
  if (!raw) return;
  call.ReturnNativeArray(SyncTabViewControllersOwnership(call, (__bridge UITabBarController*)raw));
}

static void TabController_viewControllers_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "viewControllers");
  if (!raw) return;
  UITabBarController* tabs = (__bridge UITabBarController*)raw;
  bool is_null = false;
  NSMutableArray<UIViewController*>* list = nil;
  if (!ReadViewControllerArray(call, 0, "viewControllers", true, &is_null,
                               "viewControllers only accepts UIViewController", &list)) {
    return;
  }
  tabs.viewControllers = is_null ? nil : list;
  SyncTabViewControllersOwnership(call, tabs);
}

static void TabController_setViewControllers(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "setViewControllers");
  if (!raw) return;
  UITabBarController* tabs = (__bridge UITabBarController*)raw;
  bool is_null = false;
  NSMutableArray<UIViewController*>* list = nil;
  if (!ReadViewControllerArray(call, 0, "setViewControllers", true, &is_null,
                               "setViewControllers only accepts UIViewController", &list)) {
    return;
  }
  bool animated = false;
  if (!ReadAnimatedOption(call, 1, &animated)) return;
  [tabs setViewControllers:(is_null ? nil : list) animated:animated];
  SyncTabViewControllersOwnership(call, tabs);
  call.ReturnUndefined();
}

static void TabController_selectedViewController_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "selectedViewController");
  if (!raw) return;
  UIViewController* vc = ((__bridge UITabBarController*)raw).selectedViewController;
  if (vc == nil) call.ReturnNull();
  else call.ReturnNative({NacreKeep(vc), NavBarsControllerClassName(vc)});
}

static void TabController_selectedViewController_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "selectedViewController");
  if (!raw) return;
  UITabBarController* tabs = (__bridge UITabBarController*)raw;
  void* ptr = nullptr;
  if (!call.AsNative(0, "UIViewController", true, "selectedViewController", &ptr)) return;
  id val = (__bridge id)ptr;
  if (![val isKindOfClass:UIViewController.class] || ![tabs.viewControllers containsObject:val]) {
    call.ThrowTypeError("selectedViewController must be one of this tab bar controller's viewControllers");
    return;
  }
  tabs.selectedViewController = (UIViewController*)val;
}

static void TabController_selectedIndex_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "selectedIndex");
  if (!raw) return;
  NSUInteger idx = ((__bridge UITabBarController*)raw).selectedIndex;
  call.ReturnInt(idx == NSNotFound ? -1 : static_cast<int64_t>(idx));
}

static void TabController_selectedIndex_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "selectedIndex");
  if (!raw) return;
  UITabBarController* tabs = (__bridge UITabBarController*)raw;
  int64_t index = 0;
  if (!call.AsInt64(0, "selectedIndex", &index)) return;
  NSInteger count = (NSInteger)tabs.viewControllers.count;
  if (index < 0 || index >= count) {
    call.ThrowTypeError([NSString stringWithFormat:
        @"selectedIndex %lld is out of range; there are %ld view controllers",
        (long long)index, (long)count].UTF8String);
    return;
  }
  tabs.selectedIndex = (NSUInteger)index;
}

// ---- UIToolbar ----

static bool ReadToolbarItems(nacre::NativeCall& call, const char* what,
                             bool* out_is_null,
                             NSMutableArray<UIBarButtonItem*>* __strong* out_items,
                             std::vector<nacre::JsValue>* out_wrapped) {
  std::vector<nacre::JsValue> js_items;
  if (!call.AsJsArray(0, what, true, out_is_null, &js_items)) return false;
  if (*out_is_null) {
    *out_items = [NSMutableArray array];
    out_wrapped->clear();
    return true;
  }
  NSMutableArray<UIBarButtonItem*>* list = [NSMutableArray arrayWithCapacity:js_items.size()];
  for (size_t i = 0; i < js_items.size(); ++i) {
    void* ptr = nullptr;
    if (!call.AsNativeValue(js_items[i], "UIBarButtonItem", false, nullptr, &ptr)) {
      call.ThrowTypeError("items only accepts UIBarButtonItem");
      return false;
    }
    [list addObject:(__bridge UIBarButtonItem*)ptr];
  }
  *out_items = list;
  *out_wrapped = std::move(js_items);
  return true;
}

static void Toolbar_items_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "items");
  if (!raw) return;
  NavItem_barButtonItems_Get(call, "items", ((__bridge UIToolbar*)raw).items);
}

static void Toolbar_items_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "items");
  if (!raw) return;
  bool is_null = false;
  NSMutableArray<UIBarButtonItem*>* list = nil;
  std::vector<nacre::JsValue> wrapped;
  if (!ReadToolbarItems(call, "items", &is_null, &list, &wrapped)) return;
  ((__bridge UIToolbar*)raw).items = is_null ? nil : list;
  call.OwnAll("items", wrapped);
}

static void Toolbar_setItems(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "setItems");
  if (!raw) return;
  bool is_null = false;
  NSMutableArray<UIBarButtonItem*>* list = nil;
  std::vector<nacre::JsValue> wrapped;
  if (!ReadToolbarItems(call, "setItems", &is_null, &list, &wrapped)) return;
  bool animated = false;
  if (!ReadAnimatedOption(call, 1, &animated)) return;
  [(__bridge UIToolbar*)raw setItems:(is_null ? nil : list) animated:animated];
  call.OwnAll("items", wrapped);
  call.ReturnUndefined();
}

static void Toolbar_tintColor_Get(nacre::NativeCall& call, void*) {
  Bar_tintColor_Get<UIToolbar>(call);
}

static void Toolbar_tintColor_Set(nacre::NativeCall& call, void*) {
  Bar_tintColor_Set<UIToolbar>(call);
}

// ---- UISearchBar ----

static void SearchBar_text_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "text");
  if (!raw) return;
  NSString* s = ((__bridge UISearchBar*)raw).text;
  call.ReturnUtf16(Utf16FromNSString(s ?: @""));
}

static void SearchBar_text_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "text");
  if (!raw) return;
  bool is_null = false;
  std::u16string u16;
  if (!call.AsUtf16OrNull(0, &is_null, &u16)) return;
  ((__bridge UISearchBar*)raw).text = is_null ? @"" : NSStringFromUtf16(u16);
}

static void SearchBar_scopeButtonTitles_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "scopeButtonTitles");
  if (!raw) return;
  NSArray<NSString*>* titles = ((__bridge UISearchBar*)raw).scopeButtonTitles ?: @[];
  std::vector<std::string> out;
  out.reserve(titles.count);
  for (NSString* t in titles) {
    out.push_back(t.UTF8String ?: "");
  }
  call.ReturnStringArray(out);
}

static void SearchBar_scopeButtonTitles_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "scopeButtonTitles");
  if (!raw) return;
  UISearchBar* bar = (__bridge UISearchBar*)raw;
  bool is_null = false;
  std::vector<nacre::JsValue> js_items;
  if (!call.AsJsArray(0, "scopeButtonTitles", true, &is_null, &js_items)) return;
  if (is_null) {
    bar.scopeButtonTitles = nil;
    return;
  }
  NSMutableArray<NSString*>* titles = [NSMutableArray arrayWithCapacity:js_items.size()];
  for (nacre::JsValue elem : js_items) {
    if (IsJsNullOrUndefined(call, elem)) {
      [titles addObject:@""];
      continue;
    }
    std::u16string u16;
    if (!call.AsUtf16Value(elem, &u16)) return;
    [titles addObject:NSStringFromUtf16(u16)];
  }
  bar.scopeButtonTitles = titles;
}

static void SearchBar_searchTextField_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "searchTextField");
  if (!raw) return;
  UISearchBar* bar = (__bridge UISearchBar*)raw;
  call.ReturnOwnedNative("searchTextField", {NacreKeep(bar.searchTextField), "UITextField"});
}

static void SearchBar_inputAccessoryView_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "inputAccessoryView");
  if (!raw) return;
  UIView* acc = ((__bridge UISearchBar*)raw).inputAccessoryView;
  call.ReturnOwnedNative("inputAccessoryView", {NacreKeep(acc), NavBarsAccessoryClassName(acc)});
}

static void SearchBar_inputAccessoryView_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "inputAccessoryView");
  if (!raw) return;
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "UIView", true, "inputAccessoryView", &ptr)) return;
  ((__bridge UISearchBar*)raw).inputAccessoryView = (__bridge UIView*)ptr;
  call.Own("inputAccessoryView", call.Arg(0));
}

static void SearchBar_keyboardAppearance_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "keyboardAppearance");
  if (!raw) return;
  NSString* name = NameForKeyboardAppearance(((__bridge UISearchBar*)raw).keyboardAppearance);
  if (name == nil) call.ReturnNull();
  else call.ReturnString(name.UTF8String);
}

static void SearchBar_keyboardAppearance_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "keyboardAppearance");
  if (!raw) return;
  std::string name;
  if (!call.AsString(0, &name)) return;
  UIKeyboardAppearance val;
  if (!KeyboardAppearanceFromName(@(name.c_str()), &val)) {
    call.Warn("unknown enum value '" + name + "' for keyboardAppearance; expected one of " +
              std::string(NamesForKeyboardAppearance().UTF8String) + ", ignored");
    return;
  }
  ((__bridge UISearchBar*)raw).keyboardAppearance = val;
}

static void SearchBar_textContentType_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "textContentType");
  if (!raw) return;
  NSString* name = NameForTextContentType(((__bridge UISearchBar*)raw).textContentType);
  if (name == nil) call.ReturnNull();
  else call.ReturnString(name.UTF8String);
}

static void SearchBar_textContentType_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireNavBarsSelf(call, "textContentType");
  if (!raw) return;
  UISearchBar* bar = (__bridge UISearchBar*)raw;
  if (call.IsNullOrUndefined(0)) {
    bar.textContentType = nil;
    return;
  }
  std::string name;
  if (!call.AsString(0, &name)) return;
  UITextContentType val = nil;
  if (!TextContentTypeFromName(@(name.c_str()), &val)) {
    call.Warn("unknown enum value '" + name + "' for textContentType; expected one of " +
              std::string(NamesForTextContentType().UTF8String) + ", ignored");
    return;
  }
  bar.textContentType = val;
}

static void SearchBar_tintColor_Get(nacre::NativeCall& call, void*) {
  Bar_tintColor_Get<UISearchBar>(call);
}

static void SearchBar_tintColor_Set(nacre::NativeCall& call, void*) {
  Bar_tintColor_Set<UISearchBar>(call);
}

// ---- Event subscriptions ----

static NSSet<NSString*>* NavBarsSearchBarEventNames(void) {
  static NSSet<NSString*>* names = nil;
  static dispatch_once_t onceToken;
  dispatch_once(&onceToken, ^{
    names = [NSSet setWithArray:@[
      @"focus", @"blur", @"input", @"search",
      @"cancel", @"bookmarkclick", @"resultslistclick", @"scopechange",
    ]];
  });
  return names;
}

static NacreSubscribed NavBarsSetSubscription(id object, NSString* type, BOOL on,
                                              std::string* error) {
  (void)error;
  if ([object isKindOfClass:UIBarButtonItem.class]) {
    if (!IsBarButtonEventName(type)) return false;
    UIBarButtonItem* item = (UIBarButtonItem*)object;
    NacreNavBarsBarButtonTarget* target =
        objc_getAssociatedObject(item, kNacreNavBarsBarButtonTargetKey);
    if (on) {
      if (target == nil) {
        target = [NacreNavBarsBarButtonTarget new];
        target.item = item;
        objc_setAssociatedObject(item, kNacreNavBarsBarButtonTargetKey, target,
                                 OBJC_ASSOCIATION_RETAIN_NONATOMIC);
      }
      item.target = target;
      item.action = @selector(fire:);
    } else if (target != nil) {
      item.target = nil;
      item.action = nil;
      objc_setAssociatedObject(item, kNacreNavBarsBarButtonTargetKey, nil,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
    return true;
  }

  if ([object isKindOfClass:UINavigationController.class]) {
    if (!IsNavEventName(type) && ![type isEqualToString:@"@stack"]) return false;
    UINavigationController* nav = (UINavigationController*)object;
    NacreNavBarsNavDelegate* d = objc_getAssociatedObject(nav, kNacreNavBarsNavDelegateKey);
    if (on) {
      if (d == nil) {
        d = [NacreNavBarsNavDelegate new];
        d.types = [NSMutableSet setWithObject:@"@stack"];
        objc_setAssociatedObject(nav, kNacreNavBarsNavDelegateKey, d,
                                 OBJC_ASSOCIATION_RETAIN_NONATOMIC);
        nav.delegate = d;
      }
      [d.types addObject:type];
    } else if (d != nil && ![type isEqualToString:@"@stack"]) {
      [d.types removeObject:type];
    }
    return true;
  }

  if ([object isKindOfClass:UITabBarController.class]) {
    if (!IsTabEventName(type)) return false;
    UITabBarController* tabs = (UITabBarController*)object;
    NacreNavBarsTabDelegate* d = objc_getAssociatedObject(tabs, kNacreNavBarsTabDelegateKey);
    if (on) {
      if (d == nil) {
        d = [NacreNavBarsTabDelegate new];
        d.types = [NSMutableSet set];
        objc_setAssociatedObject(tabs, kNacreNavBarsTabDelegateKey, d,
                                 OBJC_ASSOCIATION_RETAIN_NONATOMIC);
        tabs.delegate = d;
      }
      [d.types addObject:type];
    } else if (d != nil) {
      [d.types removeObject:type];
      if (d.types.count == 0) {
        tabs.delegate = nil;
        objc_setAssociatedObject(tabs, kNacreNavBarsTabDelegateKey, nil,
                                 OBJC_ASSOCIATION_RETAIN_NONATOMIC);
      }
    }
    return true;
  }

  if ([object isKindOfClass:UISearchBar.class]) {
    if (![NavBarsSearchBarEventNames() containsObject:type]) return false;
    UISearchBar* bar = (UISearchBar*)object;
    NacreNavBarsSearchBarDelegate* d =
        objc_getAssociatedObject(bar, kNacreNavBarsSearchBarDelegateKey);
    if (on) {
      if (d == nil) {
        d = [NacreNavBarsSearchBarDelegate new];
        d.types = [NSMutableSet set];
        objc_setAssociatedObject(bar, kNacreNavBarsSearchBarDelegateKey, d,
                                 OBJC_ASSOCIATION_RETAIN_NONATOMIC);
        bar.delegate = d;
      }
      [d.types addObject:type];
    } else if (d != nil) {
      [d.types removeObject:type];
      if (d.types.count == 0) {
        bar.delegate = nil;
        objc_setAssociatedObject(bar, kNacreNavBarsSearchBarDelegateKey, nil,
                                 OBJC_ASSOCIATION_RETAIN_NONATOMIC);
      }
    }
    return true;
  }

  return false;
}

}  // namespace nacre_bridge

@interface NacreNavBarsBridgeRegistration : NSObject
@end

@implementation NacreNavBarsBridgeRegistration

+ (void)load {
  using namespace nacre_bridge;

  NacreExtendNativeClass(
      "UIBarButtonItem",
      {
          {"style", BarButtonItem_style_Get, BarButtonItem_style_Set, nullptr},
      },
      {}, {},
      {
          {"systemItem", BarButtonItem_systemItem, nullptr},
          {"flexibleSpace", BarButtonItem_flexibleSpace, nullptr},
          {"fixedSpace", BarButtonItem_fixedSpace, nullptr},
      });

  NacreExtendNativeClass(
      "UINavigationItem",
      {
          {"leftBarButtonItems", NavItem_leftBarButtonItems_Get, NavItem_leftBarButtonItems_Set,
           nullptr},
          {"rightBarButtonItems", NavItem_rightBarButtonItems_Get, NavItem_rightBarButtonItems_Set,
           nullptr},
      },
      {}, {}, {});

  NacreExtendNativeClass(
      "UINavigationController",
      {
          {"viewControllers", NavController_viewControllers_Get, NavController_viewControllers_Set,
           nullptr},
          {"topViewController", NavController_topViewController_Get, nullptr, nullptr},
          {"visibleViewController", NavController_visibleViewController_Get, nullptr, nullptr},
          {"keepsInteractivePopGestureWhenBarHidden",
           NavController_keepsInteractivePopGestureWhenBarHidden_Get,
           NavController_keepsInteractivePopGestureWhenBarHidden_Set, nullptr},
      },
      {
          {"pushViewController", NavController_pushViewController, nullptr},
          {"popViewController", NavController_popViewController, nullptr},
          {"popToViewController", NavController_popToViewController, nullptr},
          {"popToRootViewController", NavController_popToRootViewController, nullptr},
          {"setViewControllers", NavController_setViewControllers, nullptr},
          {"setNavigationBarHidden", NavController_setNavigationBarHidden, nullptr},
          {"setToolbarHidden", NavController_setToolbarHidden, nullptr},
          {"showViewController", NavController_showViewController, nullptr},
      },
      {}, {});

  NacreExtendNativeClass(
      "UITabBar",
      {
          {"tintColor", TabBar_tintColor_Get, TabBar_tintColor_Set, nullptr},
      },
      {}, {}, {});

  NacreExtendNativeClass(
      "UITabBarController",
      {
          {"viewControllers", TabController_viewControllers_Get, TabController_viewControllers_Set,
           nullptr},
          {"selectedViewController", TabController_selectedViewController_Get,
           TabController_selectedViewController_Set, nullptr},
          {"selectedIndex", TabController_selectedIndex_Get, TabController_selectedIndex_Set,
           nullptr},
      },
      {
          {"setViewControllers", TabController_setViewControllers, nullptr},
      },
      {}, {});

  NacreExtendNativeClass(
      "UIToolbar",
      {
          {"items", Toolbar_items_Get, Toolbar_items_Set, nullptr},
          {"tintColor", Toolbar_tintColor_Get, Toolbar_tintColor_Set, nullptr},
      },
      {
          {"setItems", Toolbar_setItems, nullptr},
      },
      {}, {});

  NacreExtendNativeClass(
      "UISearchBar",
      {
          {"text", SearchBar_text_Get, SearchBar_text_Set, nullptr},
          {"scopeButtonTitles", SearchBar_scopeButtonTitles_Get, SearchBar_scopeButtonTitles_Set,
           nullptr},
          {"searchTextField", SearchBar_searchTextField_Get, nullptr, nullptr},
          {"inputAccessoryView", SearchBar_inputAccessoryView_Get, SearchBar_inputAccessoryView_Set,
           nullptr},
          {"keyboardAppearance", SearchBar_keyboardAppearance_Get, SearchBar_keyboardAppearance_Set,
           nullptr},
          {"textContentType", SearchBar_textContentType_Get, SearchBar_textContentType_Set,
           nullptr},
          {"tintColor", SearchBar_tintColor_Get, SearchBar_tintColor_Set, nullptr},
      },
      {}, {}, {});

  NacreDomain d;
  d.name = "nav-bars";
  d.classes = {
      UIBarButtonItem.class,
      UINavigationController.class,
      UITabBarController.class,
      UISearchBar.class,
  };
  d.subscribe = NavBarsSetSubscription;
  NacreRegisterDomain(d);
}

@end
