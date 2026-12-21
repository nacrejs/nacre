// Override points of pages: orientations and the status bar; the scene's geometry, rotation, and
// the status bar's current state.
//
// In UIKit, "which orientations this page allows" and "whether the status bar is hidden, and its
// style" can only be provided by a subclass overriding a few read-only getters. The runtime
// predefines one subclass for each of the three kinds of page JS can new (NacreViewController,
// NacreNavigationController, NacreTabBarController), and new UIViewController() and the other two
// create those. The subclasses override these five getters: if the page has a value set in JS,
// return it; otherwise call the superclass implementation, the same as a native page.
//
// Why predefined subclasses rather than replacing the getters on the UIViewController base class
// (as for appear/disappear): for the status bar, UIKit first checks whether the page's class itself
// overrides prefersStatusBarHidden, and if not, never asks (measured: after replacing the base
// class method, the system kept asking childViewControllerForStatusBarHidden and never called
// prefersStatusBarHidden). A predefined subclass is a real override, and the system asks as usual.
// The system's own pages (alerts, the share sheet, the photo picker, the camera) are not these
// three subclasses; setting these properties on them throws: native developers cannot change these
// for them either.
//
// On the scene side: effectiveGeometry (UIWindowSceneGeometry), statusBarManager,
// requestGeometryUpdateWithPreferences: (when the system does not support it, the error handler is
// called on the spot, measured), and the geometrychange event. The event comes from the scene
// delegate's windowScene:didUpdateEffectiveGeometry:, which the system calls during the rotation
// animation (measured), so it is dispatched synchronously and layout changed in a listener rotates
// along.

#import "NacreBridge.h"

#import <objc/runtime.h>

@interface NacreViewController : UIViewController
@end
@interface NacreNavigationController : UINavigationController
@end
@interface NacreTabBarController : UITabBarController
@end

namespace nacre_bridge {

NACRE_ENUM_MAP(PageInterfaceOrientation, UIInterfaceOrientation,
               @"unknown": @(UIInterfaceOrientationUnknown),
               @"portrait": @(UIInterfaceOrientationPortrait),
               @"portraitUpsideDown": @(UIInterfaceOrientationPortraitUpsideDown),
               @"landscapeLeft": @(UIInterfaceOrientationLandscapeLeft),
               @"landscapeRight": @(UIInterfaceOrientationLandscapeRight))

NACRE_ENUM_MAP(PageStatusBarStyle, UIStatusBarStyle,
               @"default": @(UIStatusBarStyleDefault),
               @"lightContent": @(UIStatusBarStyleLightContent),
               @"darkContent": @(UIStatusBarStyleDarkContent))

// A set of orientations. Combined names are accepted on write; reads split them into single
// orientations
static NSArray<NSArray*>* MaskSingles(void) {
  return @[
    @[ @"portrait", @(UIInterfaceOrientationMaskPortrait) ],
    @[ @"portraitUpsideDown", @(UIInterfaceOrientationMaskPortraitUpsideDown) ],
    @[ @"landscapeLeft", @(UIInterfaceOrientationMaskLandscapeLeft) ],
    @[ @"landscapeRight", @(UIInterfaceOrientationMaskLandscapeRight) ],
  ];
}
static NSDictionary<NSString*, NSNumber*>* MaskNames(void) {
  static NSDictionary* table;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    NSMutableDictionary* t = [NSMutableDictionary dictionary];
    for (NSArray* pair in MaskSingles()) t[pair[0]] = pair[1];
    t[@"landscape"] = @(UIInterfaceOrientationMaskLandscape);
    t[@"all"] = @(UIInterfaceOrientationMaskAll);
    t[@"allButUpsideDown"] = @(UIInterfaceOrientationMaskAllButUpsideDown);
    table = t;
  });
  return table;
}
static NSString* MaskChoices(void) {
  return @"portrait / portraitUpsideDown / landscapeLeft / landscapeRight / landscape / all / "
         @"allButUpsideDown";
}
static NSArray<NSString*>* NamesInMask(UIInterfaceOrientationMask mask) {
  NSMutableArray* out = [NSMutableArray array];
  for (NSArray* pair in MaskSingles()) {
    if (mask & [pair[1] unsignedIntegerValue]) [out addObject:pair[0]];
  }
  return out;
}
// Name array -> mask. Not an array: error (throws); an unknown name: EnumError (warning,
// unchanged); with emptyIsError, an empty array also counts as a mistake (the system throws when a
// page allows no orientation at all)
static bool MaskFromNames(id value, const char* what, bool emptyIsError,
                          UIInterfaceOrientationMask* out, std::string* error) {
  if (![value isKindOfClass:NSArray.class]) {
    *error = std::string(what) + " needs an array of orientation names";
    return false;
  }
  UIInterfaceOrientationMask mask = 0;
  for (id name in (NSArray*)value) {
    NSNumber* bit = [name isKindOfClass:NSString.class] ? MaskNames()[name] : nil;
    if (bit == nil) {
      *error = EnumError(@(what), name, MaskChoices());
      return false;
    }
    mask |= bit.unsignedIntegerValue;
  }
  if (emptyIsError && mask == 0) {
    EnumError(@(what), @"", MaskChoices());   // flag "unknown value": warning, value unchanged
    *error = std::string(what) + " needs at least one orientation; expected some of: " +
             MaskChoices().UTF8String;
    return false;
  }
  *out = mask;
  return true;
}

// ---- Values set on the page ----
static const void* kNacrePageOverridesKey = &kNacrePageOverridesKey;
NSNumber* PageOverride(UIViewController* vc, NSString* key);
static NSMutableDictionary* Overrides(UIViewController* vc, BOOL create) {
  NSMutableDictionary* d = objc_getAssociatedObject(vc, kNacrePageOverridesKey);
  if (d == nil && create) {
    d = [NSMutableDictionary dictionary];
    objc_setAssociatedObject(vc, kNacrePageOverridesKey, d, OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  }
  return d;
}

NSNumber* PageOverride(UIViewController* vc, NSString* key) { return Overrides(vc, NO)[key]; }

// ---- Scene geometry changes: add windowScene:didUpdateEffectiveGeometry: (iOS 26+) or
// windowScene:didUpdateCoordinateSpace:interfaceOrientation:traitCollection: (< iOS 26) to the
// scene delegate ----
static const void* kNacreGeometrySubscribedKey = &kNacreGeometrySubscribedKey;

static void EmitGeometryChangeWithOrientation(UIWindowScene* scene,
                                              UIInterfaceOrientation previousOrientation) {
  if (![objc_getAssociatedObject(scene, kNacreGeometrySubscribedKey) boolValue]) return;
  NSString* before = NameForPageInterfaceOrientation(previousOrientation) ?: @"unknown";
  NacreEmitEventNow(scene, "UIWindowScene", @"geometrychange",
                    @(EncodeJSON(@{@"previousInterfaceOrientation" : before}).c_str()),
                    "UIWindowSceneGeometryChangeEvent");
}

static NSMutableSet<Class>* PatchedDelegates(void) {
  static NSMutableSet* set;
  static dispatch_once_t once;
  dispatch_once(&once, ^{ set = [NSMutableSet set]; });
  return set;
}

static void PatchDelegateClass(Class cls) {
  if (cls == Nil || [PatchedDelegates() containsObject:cls]) return;
  [PatchedDelegates() addObject:cls];
  if (@available(iOS 26.0, *)) {
    SEL sel = @selector(windowScene:didUpdateEffectiveGeometry:);
    Method existing = class_getInstanceMethod(cls, sel);
    IMP original = existing != NULL ? method_getImplementation(existing) : NULL;
    IMP replacement = imp_implementationWithBlock(^(id self, UIWindowScene* scene, UIWindowSceneGeometry* previous) {
      if (original != NULL) ((void (*)(id, SEL, id, id))original)(self, sel, scene, previous);
      if ([scene isKindOfClass:UIWindowScene.class]) {
        EmitGeometryChangeWithOrientation(scene, previous.interfaceOrientation);
      }
    });
    if (!class_addMethod(cls, sel, replacement, "v@:@@")) method_setImplementation(existing, replacement);
  } else {
#pragma clang diagnostic push
#pragma clang diagnostic ignored "-Wdeprecated-declarations"
    SEL sel = @selector(windowScene:didUpdateCoordinateSpace:interfaceOrientation:traitCollection:);
#pragma clang diagnostic pop
    Method existing = class_getInstanceMethod(cls, sel);
    IMP original = existing != NULL ? method_getImplementation(existing) : NULL;
    IMP replacement = imp_implementationWithBlock(^(id self, UIWindowScene* scene, id previousSpace,
                                                    UIInterfaceOrientation previousOrientation,
                                                    UITraitCollection* previousTraitCollection) {
      if (original != NULL) {
        ((void (*)(id, SEL, id, id, UIInterfaceOrientation, id))original)(
            self, sel, scene, previousSpace, previousOrientation, previousTraitCollection);
      }
      if ([scene isKindOfClass:UIWindowScene.class]) {
        EmitGeometryChangeWithOrientation(scene, previousOrientation);
      }
    });
    if (!class_addMethod(cls, sel, replacement, "v@:@@q@")) {
      method_setImplementation(existing, replacement);
    }
  }
}

// The scene delegate class written in Info.plist. It must be patched before the scene connects:
// measured, if it is patched after connection, the system does not call it
static void PatchDeclaredDelegates(void) {
  NSDictionary* manifest = [NSBundle.mainBundle objectForInfoDictionaryKey:@"UIApplicationSceneManifest"];
  NSDictionary* roles = [manifest isKindOfClass:NSDictionary.class] ? manifest[@"UISceneConfigurations"] : nil;
  if (![roles isKindOfClass:NSDictionary.class]) return;
  for (id configurations in roles.allValues) {
    if (![configurations isKindOfClass:NSArray.class]) continue;
    for (id configuration in (NSArray*)configurations) {
      if (![configuration isKindOfClass:NSDictionary.class]) continue;
      NSString* name = ((NSDictionary*)configuration)[@"UISceneDelegateClassName"];
      if ([name isKindOfClass:NSString.class]) PatchDelegateClass(NSClassFromString(name));
    }
  }
}

static bool IsNacrePage(UIViewController* vc) {
  return [vc isKindOfClass:NacreViewController.class] || [vc isKindOfClass:NacreNavigationController.class] ||
         [vc isKindOfClass:NacreTabBarController.class];
}

// ---- Properties ----
static id ReadPageProperty(id object, NSString* key) {
  if ([object isKindOfClass:UIViewController.class]) {
    UIViewController* vc = (UIViewController*)object;
    if ([key isEqualToString:@"supportedInterfaceOrientations"]) return NamesInMask(vc.supportedInterfaceOrientations);
    if ([key isEqualToString:@"preferredInterfaceOrientationForPresentation"]) {
      return NameForPageInterfaceOrientation(vc.preferredInterfaceOrientationForPresentation) ?: @"unknown";
    }
    if ([key isEqualToString:@"prefersInterfaceOrientationLocked"]) {
      if (@available(iOS 26.0, *)) return @(vc.prefersInterfaceOrientationLocked);
      return nil;
    }
    if ([key isEqualToString:@"prefersStatusBarHidden"]) return @(vc.prefersStatusBarHidden);
    if ([key isEqualToString:@"preferredStatusBarStyle"]) {
      return NameForPageStatusBarStyle(vc.preferredStatusBarStyle) ?: @"default";
    }
    return nil;
  }
  if ([object isKindOfClass:UIWindowSceneGeometry.class]) {
    UIWindowSceneGeometry* g = (UIWindowSceneGeometry*)object;
    if ([key isEqualToString:@"interfaceOrientation"]) {
      return NameForPageInterfaceOrientation(g.interfaceOrientation) ?: @"unknown";
    }
    if ([key isEqualToString:@"isInterfaceOrientationLocked"]) {
      if (@available(iOS 26.0, *)) return @(g.isInterfaceOrientationLocked);
      return nil;
    }
    if ([key isEqualToString:@"isInteractivelyResizing"]) {
      if (@available(iOS 26.0, *)) return @(g.isInteractivelyResizing);
      return nil;
    }
    return nil;
  }
  if ([object isKindOfClass:UIStatusBarManager.class]) {
    UIStatusBarManager* m = (UIStatusBarManager*)object;
    if ([key isEqualToString:@"isStatusBarHidden"]) return @(m.isStatusBarHidden);
    if ([key isEqualToString:@"statusBarStyle"]) return NameForPageStatusBarStyle(m.statusBarStyle) ?: @"default";
    if ([key isEqualToString:@"statusBarFrame"]) return RectToJSON(m.statusBarFrame);
    return nil;
  }
  if ([object isKindOfClass:UIWindowSceneGeometryPreferencesIOS.class]) {
    if ([key isEqualToString:@"interfaceOrientations"]) {
      return NamesInMask(((UIWindowSceneGeometryPreferencesIOS*)object).interfaceOrientations);
    }
    return nil;
  }
  return nil;
}

static BOOL WritePageProperty(id object, NSString* key, id value, std::string* error) {
  if ([object isKindOfClass:UIWindowSceneGeometryPreferencesIOS.class]) {
    if (![key isEqualToString:@"interfaceOrientations"]) return NO;
    UIInterfaceOrientationMask mask = 0;
    if (MaskFromNames(value, "interfaceOrientations", false, &mask, error)) {
      ((UIWindowSceneGeometryPreferencesIOS*)object).interfaceOrientations = mask;
    }
    return YES;
  }
  if (![object isKindOfClass:UIViewController.class]) return NO;
  UIViewController* vc = (UIViewController*)object;
  static NSSet<NSString*>* keys = [NSSet setWithArray:@[
    @"supportedInterfaceOrientations", @"preferredInterfaceOrientationForPresentation",
    @"prefersInterfaceOrientationLocked", @"prefersStatusBarHidden", @"preferredStatusBarStyle"
  ]];
  if (![keys containsObject:key]) return NO;
  if (!IsNacrePage(vc)) {
    *error = std::string(NSStringFromClass(vc.class).UTF8String) + "." + key.UTF8String +
             " cannot be set: only pages made with new UIViewController(), new UINavigationController() "
             "or new UITabBarController() take it from JS";
    return YES;
  }
  if ([key isEqualToString:@"supportedInterfaceOrientations"]) {
    UIInterfaceOrientationMask mask = 0;
    if (!MaskFromNames(value, "supportedInterfaceOrientations", true, &mask, error)) return YES;
    Overrides(vc, YES)[key] = @(mask);
    [vc setNeedsUpdateOfSupportedInterfaceOrientations];
    return YES;
  }
  if ([key isEqualToString:@"preferredInterfaceOrientationForPresentation"]) {
    UIInterfaceOrientation o;
    if (!PageInterfaceOrientationFromName(value, &o)) {
      *error = EnumError(key, value, NamesForPageInterfaceOrientation());
      return YES;
    }
    Overrides(vc, YES)[key] = @(o);
    return YES;
  }
  if ([key isEqualToString:@"prefersInterfaceOrientationLocked"]) {
    Overrides(vc, YES)[key] = @(NACRE_BOOL(value, key));
    if (@available(iOS 26.0, *)) [vc setNeedsUpdateOfPrefersInterfaceOrientationLocked];
    return YES;
  }
  if ([key isEqualToString:@"prefersStatusBarHidden"]) {
    Overrides(vc, YES)[key] = @(NACRE_BOOL(value, key));
    [vc setNeedsStatusBarAppearanceUpdate];
    return YES;
  }
  if ([key isEqualToString:@"preferredStatusBarStyle"]) {
    UIStatusBarStyle style;
    if (!PageStatusBarStyleFromName(value, &style)) {
      *error = EnumError(key, value, NamesForPageStatusBarStyle());
      return YES;
    }
    Overrides(vc, YES)[key] = @(style);
    [vc setNeedsStatusBarAppearanceUpdate];
    return YES;
  }
  return NO;
}

static nacre::NativeObjectRef ReadPageObjectProperty(id object, const std::string& name) {
  if (![object isKindOfClass:UIWindowScene.class]) return {};
  UIWindowScene* scene = (UIWindowScene*)object;
  if (name == "effectiveGeometry") return {NacreKeep(scene.effectiveGeometry), "UIWindowSceneGeometry"};
  if (name == "statusBarManager") return {NacreKeep(scene.statusBarManager), "UIStatusBarManager"};
  return {};
}

// ---- Methods ----
static bool CallPageVoid(id object, const std::string& name) {
  if (![object isKindOfClass:UIViewController.class]) return false;
  UIViewController* vc = (UIViewController*)object;
  if (name == "setNeedsUpdateOfSupportedInterfaceOrientations") {
    [vc setNeedsUpdateOfSupportedInterfaceOrientations];
    return true;
  }
  if (name == "setNeedsStatusBarAppearanceUpdate") {
    [vc setNeedsStatusBarAppearanceUpdate];
    return true;
  }
  if (name == "setNeedsUpdateOfPrefersInterfaceOrientationLocked") {
    if (@available(iOS 26.0, *)) [vc setNeedsUpdateOfPrefersInterfaceOrientationLocked];
    return true;
  }
  return false;
}

// The system uses the preferences object on the spot and does not hold it.
// Returns null (the system accepted) or { message, code } (the system refused). When the system
// refuses, the error handler is called on the spot (measured), so it can be picked up
// synchronously; if that ever changes to a later call, just log a line
static bool CallPage(id object, NSString* sel, const NacreArgs& args, std::string* out,
                     std::string* error) {
  if (![object isKindOfClass:UIWindowScene.class] ||
      ![sel isEqualToString:@"requestGeometryUpdateWithPreferences:"]) {
    return false;
  }
  *out = "null";
  id prefs = args.object(0);
  if (![prefs isKindOfClass:UIWindowSceneGeometryPreferencesIOS.class]) {
    *error = "requestGeometryUpdateWithPreferences needs a UIWindowSceneGeometryPreferencesIOS";
    return true;
  }
  __block NSError* failure = nil;
  __block BOOL returned = NO;
  [(UIWindowScene*)object requestGeometryUpdateWithPreferences:prefs
                                                  errorHandler:^(NSError* e) {
                                                    if (returned) {
                                                      WriteRuntimeLog([@"requestGeometryUpdate failed late: "
                                                          stringByAppendingString:e.localizedDescription ?: @""]);
                                                      return;
                                                    }
                                                    failure = e;
                                                  }];
  returned = YES;
  if (failure != nil) {
    *out = EncodeJSON(@{@"message" : failure.localizedDescription ?: @"",
                        @"domain" : failure.domain ?: @"",
                        @"code" : @(failure.code)});
  }
  return true;
}

// ---- Construction: new UIWindowSceneGeometryPreferencesIOS([orientations...]) ----
static bool ConstructPage(const std::string& className, const NacreArgs& args,
                          nacre::NativeObjectRef* out, std::string* error) {
  // The three kinds of page: create the predefined subclasses. The arguments are the same as the
  // core's existing form (a navigation controller can take a root page)
  if (className == "UIViewController") {
    *out = {NacreKeep([[NacreViewController alloc] init]), "UIViewController"};
    return true;
  }
  if (className == "UITabBarController") {
    *out = {NacreKeep([[NacreTabBarController alloc] init]), "UITabBarController"};
    return true;
  }
  if (className == "UINavigationController") {
    id root = args.object(0);
    UINavigationController* nav = nil;
    if ([root isKindOfClass:UIViewController.class]) {
      // If the root page is currently some window's root, UIKit throws. Catch it and return
      // nothing: the JS side throws when it gets no handle
      @try {
        nav = [[NacreNavigationController alloc] initWithRootViewController:root];
      } @catch (NSException* e) {
        nav = nil;
      }
      if (nav == nil) return true;
    } else {
      nav = [[NacreNavigationController alloc] init];
    }
    *out = {NacreKeep(nav), "UINavigationController"};
    return true;
  }
  if (className != "UIWindowSceneGeometryPreferencesIOS") return false;
  id names = args.value(0);
  UIInterfaceOrientationMask mask = 0;
  if (names != nil && names != NSNull.null && !MaskFromNames(names, "interfaceOrientations", false, &mask, error)) {
    return true;
  }
  *out = {NacreKeep([[UIWindowSceneGeometryPreferencesIOS alloc] initWithInterfaceOrientations:mask]),
          "UIWindowSceneGeometryPreferencesIOS"};
  return true;
}

// ---- Subscription: geometrychange on the scene ----
static NacreSubscribed SubscribePage(id object, NSString* type, BOOL on, std::string* error) {
  if (![object isKindOfClass:UIWindowScene.class] || ![type isEqualToString:@"geometrychange"]) return false;
  objc_setAssociatedObject(object, kNacreGeometrySubscribedKey, on ? @YES : nil, OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  return true;
}

static UIViewController* ContainerStatusBarChild(UIViewController* vc, BOOL forHidden) {
  UIViewController* child = forHidden ? vc.childViewControllerForStatusBarHidden
                                      : vc.childViewControllerForStatusBarStyle;
  if (child == nil) {
    if ([vc isKindOfClass:UINavigationController.class]) {
      child = ((UINavigationController*)vc).topViewController;
    } else if ([vc isKindOfClass:UITabBarController.class]) {
      child = ((UITabBarController*)vc).selectedViewController;
    }
  }
  return (child != nil && child != vc) ? child : nil;
}

}  // namespace nacre_bridge

// The three predefined subclasses. Five getters: return the value if one was set, otherwise forward
// container status bar queries to the active child controller (iOS 18 skips childViewControllerForStatusBar*
// when a container subclass overrides prefersStatusBarHidden / preferredStatusBarStyle) or call super
#define NACRE_PAGE_OVERRIDES                                                                     \
  -(UIInterfaceOrientationMask)supportedInterfaceOrientations {                                  \
    NSNumber* v = nacre_bridge::PageOverride(self, @"supportedInterfaceOrientations");            \
    return v != nil ? (UIInterfaceOrientationMask)v.unsignedIntegerValue                          \
                    : [super supportedInterfaceOrientations];                                     \
  }                                                                                              \
  -(UIInterfaceOrientation)preferredInterfaceOrientationForPresentation {                        \
    NSNumber* v = nacre_bridge::PageOverride(self, @"preferredInterfaceOrientationForPresentation"); \
    return v != nil ? (UIInterfaceOrientation)v.integerValue                                     \
                    : [super preferredInterfaceOrientationForPresentation];                      \
  }                                                                                              \
  -(BOOL)prefersInterfaceOrientationLocked {                                                     \
    NSNumber* v = nacre_bridge::PageOverride(self, @"prefersInterfaceOrientationLocked");         \
    if (v != nil) return v.boolValue;                                                              \
    if (@available(iOS 26.0, *)) return [super prefersInterfaceOrientationLocked];                 \
    return NO;                                                                                     \
  }                                                                                              \
  -(BOOL)prefersStatusBarHidden {                                                                \
    NSNumber* v = nacre_bridge::PageOverride(self, @"prefersStatusBarHidden");                    \
    if (v != nil) return v.boolValue;                                                              \
    UIViewController* child = nacre_bridge::ContainerStatusBarChild(self, YES);                    \
    return child != nil ? [child prefersStatusBarHidden] : [super prefersStatusBarHidden];         \
  }                                                                                              \
  -(UIStatusBarStyle)preferredStatusBarStyle {                                                   \
    NSNumber* v = nacre_bridge::PageOverride(self, @"preferredStatusBarStyle");                   \
    if (v != nil) return (UIStatusBarStyle)v.integerValue;                                         \
    UIViewController* child = nacre_bridge::ContainerStatusBarChild(self, NO);                     \
    return child != nil ? [child preferredStatusBarStyle] : [super preferredStatusBarStyle];       \
  }

@implementation NacreViewController
NACRE_PAGE_OVERRIDES
@end
@implementation NacreNavigationController
NACRE_PAGE_OVERRIDES
- (void)viewDidLoad {
  [super viewDidLoad];
  if (nacre_bridge::NacreNavKeepsPopWhenBarHidden(self)) {
    nacre_bridge::NacreGestureSyncNavProxy(self);
  }
}
@end
@implementation NacreTabBarController
NACRE_PAGE_OVERRIDES
@end

@interface NacrePageOverridesDomain : NSObject
@end
@implementation NacrePageOverridesDomain
+ (void)load {
  nacre_bridge::PatchDeclaredDelegates();
  nacre_bridge::NacreDomain d;
  d.name = "page-overrides";
  d.classes = {UIViewController.class, UIWindowScene.class};
  d.read = nacre_bridge::ReadPageProperty;
  d.write = nacre_bridge::WritePageProperty;
  d.readObject = nacre_bridge::ReadPageObjectProperty;
  d.callVoid = nacre_bridge::CallPageVoid;
  d.call = nacre_bridge::CallPage;
  d.construct = nacre_bridge::ConstructPage;
  d.subscribe = nacre_bridge::SubscribePage;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
