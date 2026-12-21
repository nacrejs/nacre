// Handwritten C++ native bindings and extensions for the gesture-native domain on top of
// NacreGestureNativeGen.mm:
//   - UIGestureRecognizer abstract constructor error, view (back edge), recognizesSimultaneouslyWith
//   - Non-negative range-validated properties across Tap / LongPress / Pan / Swipe
//   - UIPanGestureRecognizer.setTranslation(point, { inView })
//   - UIScreenEdgePanGestureRecognizer.edges (UIRectEdge bitmask)
//   - Gesture event subscription (beforebegin synchronous delegate + began/changed/ended/cancelled)
#import "NacreBridge.h"

#import <objc/runtime.h>

#include <cmath>

static const void* kNacreGestureNativeTargetKey = &kNacreGestureNativeTargetKey;
static const void* kNacreGestureNativeDelegateKey = &kNacreGestureNativeDelegateKey;

@interface NacreGestureNativeDelegate : NSObject <UIGestureRecognizerDelegate>
@property(nonatomic) BOOL asksBegin;
@property(nonatomic, strong) NSHashTable<UIGestureRecognizer*>* simultaneous;
@property(nonatomic, weak) id<UIGestureRecognizerDelegate> fallback;
@property(nonatomic, weak) UINavigationController* navOwner;
@end

@interface NacreGestureNativeTarget : NSObject
@property(nonatomic, strong) NSMutableSet<NSString*>* types;
- (void)fire:(UIGestureRecognizer*)sender;
@end

namespace nacre_bridge {

static NSString* GestureNativeEventNameForState(UIGestureRecognizerState state) {
  switch (state) {
    case UIGestureRecognizerStateBegan: return @"began";
    case UIGestureRecognizerStateChanged: return @"changed";
    case UIGestureRecognizerStateEnded: return @"ended";
    case UIGestureRecognizerStateCancelled: return @"cancelled";
    default: return nil;
  }
}

static const char* GestureNativeClassName(UIGestureRecognizer* recognizer) {
  if ([recognizer isKindOfClass:UIScreenEdgePanGestureRecognizer.class]) {
    return "UIScreenEdgePanGestureRecognizer";
  }
  if ([recognizer isKindOfClass:UIPanGestureRecognizer.class]) {
    return "UIPanGestureRecognizer";
  }
  if ([recognizer isKindOfClass:UIPinchGestureRecognizer.class]) {
    return "UIPinchGestureRecognizer";
  }
  if ([recognizer isKindOfClass:UIRotationGestureRecognizer.class]) {
    return "UIRotationGestureRecognizer";
  }
  if ([recognizer isKindOfClass:UISwipeGestureRecognizer.class]) {
    return "UISwipeGestureRecognizer";
  }
  if ([recognizer isKindOfClass:UITapGestureRecognizer.class]) {
    return "UITapGestureRecognizer";
  }
  if ([recognizer isKindOfClass:UILongPressGestureRecognizer.class]) {
    return "UILongPressGestureRecognizer";
  }
  return "UIGestureRecognizer";
}

static const char* GestureNativeEventClassName(UIGestureRecognizer* recognizer) {
  if ([recognizer isKindOfClass:UIPanGestureRecognizer.class]) return "UIPanGestureRecognizerEvent";
  if ([recognizer isKindOfClass:UIPinchGestureRecognizer.class]) {
    return "UIPinchGestureRecognizerEvent";
  }
  if ([recognizer isKindOfClass:UIRotationGestureRecognizer.class]) {
    return "UIRotationGestureRecognizerEvent";
  }
  return "UIGestureRecognizerEvent";
}

static NSString* GestureNativePointJSON(CGPoint p) {
  return (std::isfinite(p.x) && std::isfinite(p.y))
             ? [NSString stringWithFormat:@"{\"x\":%.6f,\"y\":%.6f}", p.x, p.y]
             : @"null";
}

static NSString* GestureNativeNumberJSON(CGFloat n) {
  return std::isfinite(n) ? [NSString stringWithFormat:@"%.17g", (double)n] : @"null";
}

}  // namespace nacre_bridge

@implementation NacreGestureNativeTarget

- (void)fire:(UIGestureRecognizer*)sender {
  NSString* type = nacre_bridge::GestureNativeEventNameForState(sender.state);
  if (type == nil || ![self.types containsObject:type]) return;
  NSMutableString* json = [NSMutableString
      stringWithFormat:@"{\"location\":%@,\"numberOfTouches\":%lu",
                       nacre_bridge::GestureNativePointJSON([sender locationInView:sender.view]),
                       (unsigned long)sender.numberOfTouches];
  if ([sender isKindOfClass:UIPanGestureRecognizer.class]) {
    UIPanGestureRecognizer* pan = (UIPanGestureRecognizer*)sender;
    [json appendFormat:@",\"translation\":%@,\"velocity\":%@",
                       nacre_bridge::GestureNativePointJSON([pan translationInView:pan.view]),
                       nacre_bridge::GestureNativePointJSON([pan velocityInView:pan.view])];
  } else if ([sender isKindOfClass:UIPinchGestureRecognizer.class]) {
    UIPinchGestureRecognizer* pinch = (UIPinchGestureRecognizer*)sender;
    [json appendFormat:@",\"scale\":%@,\"velocity\":%@",
                       nacre_bridge::GestureNativeNumberJSON(pinch.scale),
                       nacre_bridge::GestureNativeNumberJSON(pinch.velocity)];
  } else if ([sender isKindOfClass:UIRotationGestureRecognizer.class]) {
    UIRotationGestureRecognizer* turn = (UIRotationGestureRecognizer*)sender;
    [json appendFormat:@",\"rotation\":%@,\"velocity\":%@",
                       nacre_bridge::GestureNativeNumberJSON(turn.rotation),
                       nacre_bridge::GestureNativeNumberJSON(turn.velocity)];
  }
  [json appendString:@"}"];
  nacre_bridge::NacreEmitEventWithJSON(sender, nacre_bridge::GestureNativeClassName(sender), type,
                                       json, nacre_bridge::GestureNativeEventClassName(sender));
}

@end

@implementation NacreGestureNativeDelegate

+ (BOOL)isNavPopRecognizer:(UIGestureRecognizer*)recognizer forNav:(UINavigationController*)nav {
  if (nav == nil || recognizer == nil) return NO;
  if (recognizer == nav.interactivePopGestureRecognizer) return YES;
  if (@available(iOS 26.0, *)) {
    if ([nav respondsToSelector:@selector(interactiveContentPopGestureRecognizer)] &&
        recognizer == nav.interactiveContentPopGestureRecognizer) {
      return YES;
    }
  }
  return NO;
}

- (BOOL)respondsToSelector:(SEL)aSelector {
  if ([super respondsToSelector:aSelector]) return YES;
  return [self.fallback respondsToSelector:aSelector];
}

- (id)forwardingTargetForSelector:(SEL)aSelector {
  if (![super respondsToSelector:aSelector] && [self.fallback respondsToSelector:aSelector]) {
    return self.fallback;
  }
  return [super forwardingTargetForSelector:aSelector];
}

- (BOOL)gestureRecognizer:(UIGestureRecognizer*)recognizer shouldReceiveTouch:(UITouch*)touch {
  UINavigationController* nav = self.navOwner;
  if ([NacreGestureNativeDelegate isNavPopRecognizer:recognizer forNav:nav] &&
      nacre_bridge::NacreNavKeepsPopWhenBarHidden(nav) && nav.isNavigationBarHidden) {
    return nav.viewControllers.count > 1 && nav.transitionCoordinator == nil;
  }
  if ([self.fallback respondsToSelector:@selector(gestureRecognizer:shouldReceiveTouch:)]) {
    return [self.fallback gestureRecognizer:recognizer shouldReceiveTouch:touch];
  }
  return YES;
}

- (BOOL)gestureRecognizerShouldBegin:(UIGestureRecognizer*)recognizer {
  UINavigationController* nav = self.navOwner;
  if (nav != nil) {
    if ([NacreGestureNativeDelegate isNavPopRecognizer:recognizer forNav:nav]) {
      if (nav.viewControllers.count <= 1 || nav.transitionCoordinator != nil) {
        return NO;
      }
      if (nav.isNavigationBarHidden) {
        if (!nacre_bridge::NacreNavKeepsPopWhenBarHidden(nav)) {
          return NO;
        }
      } else if ([self.fallback respondsToSelector:@selector(gestureRecognizerShouldBegin:)]) {
        if (![self.fallback gestureRecognizerShouldBegin:recognizer]) {
          return NO;
        }
      }
    } else if ([self.fallback respondsToSelector:@selector(gestureRecognizerShouldBegin:)]) {
      if (![self.fallback gestureRecognizerShouldBegin:recognizer]) {
        return NO;
      }
    }
  }
  if (!self.asksBegin) return YES;
  NSString* json = [NSString
      stringWithFormat:@"{\"location\":%@,\"numberOfTouches\":%lu}",
                       nacre_bridge::GestureNativePointJSON([recognizer locationInView:recognizer.view]),
                       (unsigned long)recognizer.numberOfTouches];
  return !nacre_bridge::NacreEmitEventSync(recognizer,
                                           nacre_bridge::GestureNativeClassName(recognizer),
                                           @"beforebegin", json, "UIGestureRecognizerEvent");
}

- (BOOL)gestureRecognizer:(UIGestureRecognizer*)recognizer
    shouldRecognizeSimultaneouslyWithGestureRecognizer:(UIGestureRecognizer*)other {
  if ([self.simultaneous containsObject:other]) return YES;
  if ([self.fallback
          respondsToSelector:@selector(gestureRecognizer:shouldRecognizeSimultaneouslyWithGestureRecognizer:)]) {
    return [self.fallback gestureRecognizer:recognizer
        shouldRecognizeSimultaneouslyWithGestureRecognizer:other];
  }
  return NO;
}

@end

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

static UINavigationController* OwningNavigationController(UIGestureRecognizer* recognizer) {
  UIResponder* responder = recognizer.view.nextResponder;
  if (![responder isKindOfClass:UINavigationController.class]) return nil;
  UINavigationController* nav = (UINavigationController*)responder;
  if (recognizer == nav.interactivePopGestureRecognizer ||
      recognizer == nav.barHideOnSwipeGestureRecognizer ||
      recognizer == nav.barHideOnTapGestureRecognizer) {
    return nav;
  }
  if (@available(iOS 26.0, *)) {
    if ([nav respondsToSelector:@selector(interactiveContentPopGestureRecognizer)] &&
        recognizer == nav.interactiveContentPopGestureRecognizer) {
      return nav;
    }
  }
  return nil;
}

static NacreGestureNativeDelegate* GestureNativeDelegateFor(UIGestureRecognizer* recognizer,
                                                            NSString* what, std::string* error) {
  NacreGestureNativeDelegate* mine =
      objc_getAssociatedObject(recognizer, kNacreGestureNativeDelegateKey);
  if (mine != nil && recognizer.delegate == mine) return mine;
  id<UIGestureRecognizerDelegate> existing = recognizer.delegate;
  UINavigationController* nav = existing != nil ? OwningNavigationController(recognizer) : nil;
  if (existing != nil && nav == nil) {
    if (error != nullptr) {
      *error = [NSString stringWithFormat:
          @"%@ is only available on gesture recognizers you create or navigation controller "
          @"recognizers: this one belongs to UIKit (for example a scroll view's built-in pan) "
          @"and its delegate cannot be replaced", what]
                   .UTF8String;
    }
    return nil;
  }
  mine = [NacreGestureNativeDelegate new];
  mine.simultaneous = [NSHashTable weakObjectsHashTable];
  mine.fallback = existing;
  mine.navOwner = nav;
  objc_setAssociatedObject(recognizer, kNacreGestureNativeDelegateKey, mine,
                           OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  recognizer.delegate = mine;
  return mine;
}

static void GestureNativeDelegateTrim(UIGestureRecognizer* recognizer) {
  NacreGestureNativeDelegate* mine =
      objc_getAssociatedObject(recognizer, kNacreGestureNativeDelegateKey);
  if (mine == nil) return;
  BOOL keepForNav = mine.navOwner != nil && NacreNavKeepsPopWhenBarHidden(mine.navOwner) &&
                    [NacreGestureNativeDelegate isNavPopRecognizer:recognizer forNav:mine.navOwner];
  if (mine.asksBegin || mine.simultaneous.count > 0 || keepForNav) return;
  if (recognizer.delegate == mine) recognizer.delegate = mine.fallback;
  objc_setAssociatedObject(recognizer, kNacreGestureNativeDelegateKey, nil,
                           OBJC_ASSOCIATION_RETAIN_NONATOMIC);
}

void NacreGestureSyncNavProxy(UINavigationController* nav) {
  if (nav == nil) return;
  BOOL keeps = NacreNavKeepsPopWhenBarHidden(nav);
  NSMutableArray<UIGestureRecognizer*>* targets = [NSMutableArray array];
  if (nav.interactivePopGestureRecognizer != nil) {
    [targets addObject:nav.interactivePopGestureRecognizer];
  }
  if (@available(iOS 26.0, *)) {
    if ([nav respondsToSelector:@selector(interactiveContentPopGestureRecognizer)] &&
        nav.interactiveContentPopGestureRecognizer != nil) {
      [targets addObject:nav.interactiveContentPopGestureRecognizer];
    }
  }
  for (UIGestureRecognizer* r in targets) {
    if (keeps) {
      GestureNativeDelegateFor(r, @"keepsInteractivePopGestureWhenBarHidden", nullptr);
    } else {
      GestureNativeDelegateTrim(r);
    }
  }
}

static NacreSubscribed GestureNativeSetSubscription(id object, NSString* type, BOOL on,
                                                    std::string* error) {
  if (![object isKindOfClass:UIGestureRecognizer.class]) return false;
  UIGestureRecognizer* recognizer = (UIGestureRecognizer*)object;
  if ([type isEqualToString:@"beforebegin"]) {
    if (on) {
      NacreGestureNativeDelegate* mine =
          GestureNativeDelegateFor(recognizer, @"beforebegin", error);
      if (mine != nil) mine.asksBegin = YES;
    } else {
      NacreGestureNativeDelegate* mine =
          objc_getAssociatedObject(recognizer, kNacreGestureNativeDelegateKey);
      mine.asksBegin = NO;
      GestureNativeDelegateTrim(recognizer);
    }
    return true;
  }
  if (![@[@"began", @"changed", @"ended", @"cancelled"] containsObject:type]) {
    return NacreSubscribed::UnknownEvent;
  }
  NacreGestureNativeTarget* hop =
      objc_getAssociatedObject(recognizer, kNacreGestureNativeTargetKey);
  if (on) {
    if (hop == nil) {
      hop = [NacreGestureNativeTarget new];
      hop.types = [NSMutableSet set];
      [recognizer addTarget:hop action:@selector(fire:)];
      objc_setAssociatedObject(recognizer, kNacreGestureNativeTargetKey, hop,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
    [hop.types addObject:type];
  } else if (hop != nil) {
    [hop.types removeObject:type];
    if (hop.types.count == 0) {
      [recognizer removeTarget:hop action:@selector(fire:)];
      objc_setAssociatedObject(recognizer, kNacreGestureNativeTargetKey, nil,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
  }
  return true;
}

// ---- Custom constructor ----

void NacreGestureNative_UIGestureRecognizer_Ctor(nacre::NativeCall& call, void*) {
  call.ThrowTypeError(
      "Illegal constructor: UIGestureRecognizer is abstract; construct one of "
      "its subclasses instead: UITapGestureRecognizer, "
      "UILongPressGestureRecognizer, UIPanGestureRecognizer, "
      "UIPinchGestureRecognizer, UIRotationGestureRecognizer, "
      "UISwipeGestureRecognizer, UIScreenEdgePanGestureRecognizer");
}

// ---- UIGestureRecognizer ----

static void GestureNative_view_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "view");
  if (!raw) return;
  UIGestureRecognizer* r = (__bridge UIGestureRecognizer*)raw;
  // Back edge, not ownership: UIView owns its attached gesture recognizers.
  call.ReturnNative({NacreKeep(r.view), "UIView"});
}

// ---- UIView gesture attach / detach / list ----

static UIView* RequireViewSelf(nacre::NativeCall& call, const char* what) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(call.IsInstance()
                            ? std::string(what) + ": this object is not connected to a scene yet"
                            : std::string(what) + ": Illegal invocation");
    return nil;
  }
  id obj = (__bridge id)raw;
  if (![obj isKindOfClass:UIView.class]) {
    call.ThrowTypeError(std::string(what) + ": Illegal invocation");
    return nil;
  }
  return (UIView*)obj;
}

static void GestureNative_UIView_gestureRecognizers_Get(nacre::NativeCall& call, void*) {
  UIView* view = RequireViewSelf(call, "gestureRecognizers");
  if (view == nil) return;
  NSArray<UIGestureRecognizer*>* list = view.gestureRecognizers ?: @[];
  std::vector<nacre::NativeObjectRef> refs;
  std::vector<nacre::JsValue> wrapped;
  refs.reserve(list.count);
  wrapped.reserve(list.count);
  for (UIGestureRecognizer* r in list) {
    nacre::NativeObjectRef ref{NacreKeep(r), GestureNativeClassName(r)};
    refs.push_back(ref);
    wrapped.push_back(call.WrapObject(ref));
  }
  call.OwnAll("gestureRecognizers", wrapped);
  call.ReturnNativeArray(refs);
}

static void GestureNative_UIView_addGestureRecognizer(nacre::NativeCall& call, void*) {
  UIView* view = RequireViewSelf(call, "addGestureRecognizer");
  if (view == nil) return;
  void* ptr = nullptr;
  if (!call.AsNative(0, "UIGestureRecognizer", false, "addGestureRecognizer", &ptr)) return;
  UIGestureRecognizer* r = (__bridge UIGestureRecognizer*)ptr;
  UIView* prev = r.view;
  if (prev != nil && prev != view) {
    call.DisownOn(call.WrapObject({NacreKeep(prev), "UIView"}), "gestureRecognizers", call.Arg(0));
  }
  [view addGestureRecognizer:r];
  call.OwnOne("gestureRecognizers", call.Arg(0));
  call.ReturnUndefined();
}

static void GestureNative_UIView_removeGestureRecognizer(nacre::NativeCall& call, void*) {
  UIView* view = RequireViewSelf(call, "removeGestureRecognizer");
  if (view == nil) return;
  void* ptr = nullptr;
  if (!call.AsNative(0, "UIGestureRecognizer", false, "removeGestureRecognizer", &ptr)) return;
  UIGestureRecognizer* r = (__bridge UIGestureRecognizer*)ptr;
  [view removeGestureRecognizer:r];
  call.Disown("gestureRecognizers", call.Arg(0));
  call.ReturnUndefined();
}

static void GestureNative_recognizesSimultaneouslyWith_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "recognizesSimultaneouslyWith");
  if (!raw) return;
  UIGestureRecognizer* r = (__bridge UIGestureRecognizer*)raw;
  NacreGestureNativeDelegate* mine =
      objc_getAssociatedObject(r, kNacreGestureNativeDelegateKey);
  std::vector<nacre::NativeObjectRef> refs;
  if (mine != nil) {
    for (UIGestureRecognizer* other in mine.simultaneous.allObjects) {
      refs.push_back({NacreKeep(other), GestureNativeClassName(other)});
    }
  }
  call.ReturnNativeArray(refs);
}

static void GestureNative_recognizesSimultaneouslyWith_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "recognizesSimultaneouslyWith");
  if (!raw) return;
  UIGestureRecognizer* r = (__bridge UIGestureRecognizer*)raw;
  std::vector<void*> ptrs;
  if (!call.AsNativeArray(0, "UIGestureRecognizer", "recognizesSimultaneouslyWith", &ptrs)) {
    return;
  }
  NacreGestureNativeDelegate* mine =
      objc_getAssociatedObject(r, kNacreGestureNativeDelegateKey);
  if (ptrs.empty() && mine == nil) return;
  if (mine == nil || r.delegate != mine) {
    std::string err;
    mine = GestureNativeDelegateFor(r, @"recognizesSimultaneouslyWith", &err);
    if (mine == nil) {
      call.ThrowTypeError(err);
      return;
    }
  }
  [mine.simultaneous removeAllObjects];
  for (void* p : ptrs) {
    [mine.simultaneous addObject:(__bridge UIGestureRecognizer*)p];
  }
  GestureNativeDelegateTrim(r);
}

// ---- Non-negative range helpers ----

static bool ReadNonNegativeCount(nacre::NativeCall& call, const char* what, NSUInteger* out) {
  int64_t raw = 0;
  if (!call.AsInt64(0, what, &raw)) return false;
  if (raw < 0) {
    call.ThrowTypeError(std::string(what) + " must be a non-negative integer");
    return false;
  }
  *out = static_cast<NSUInteger>(raw);
  return true;
}

static bool ReadNonNegativeAmount(nacre::NativeCall& call, const char* what, double* out) {
  double raw = 0.0;
  if (!call.AsDouble(0, what, &raw)) return false;
  if (raw < 0.0) {
    call.ThrowTypeError(std::string(what) + " must be a non-negative number");
    return false;
  }
  *out = raw;
  return true;
}

// ---- UITapGestureRecognizer ----

static void GestureNative_Tap_numberOfTapsRequired_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "numberOfTapsRequired");
  if (!raw) return;
  call.ReturnInt(static_cast<int64_t>(((__bridge UITapGestureRecognizer*)raw).numberOfTapsRequired));
}

static void GestureNative_Tap_numberOfTapsRequired_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "numberOfTapsRequired");
  if (!raw) return;
  NSUInteger n = 0;
  if (!ReadNonNegativeCount(call, "numberOfTapsRequired", &n)) return;
  ((__bridge UITapGestureRecognizer*)raw).numberOfTapsRequired = n;
}

static void GestureNative_Tap_numberOfTouchesRequired_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "numberOfTouchesRequired");
  if (!raw) return;
  call.ReturnInt(
      static_cast<int64_t>(((__bridge UITapGestureRecognizer*)raw).numberOfTouchesRequired));
}

static void GestureNative_Tap_numberOfTouchesRequired_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "numberOfTouchesRequired");
  if (!raw) return;
  NSUInteger n = 0;
  if (!ReadNonNegativeCount(call, "numberOfTouchesRequired", &n)) return;
  ((__bridge UITapGestureRecognizer*)raw).numberOfTouchesRequired = n;
}

// ---- UILongPressGestureRecognizer ----

static void GestureNative_LongPress_minimumPressDuration_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "minimumPressDuration");
  if (!raw) return;
  call.ReturnNumber(
      static_cast<double>(((__bridge UILongPressGestureRecognizer*)raw).minimumPressDuration));
}

static void GestureNative_LongPress_minimumPressDuration_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "minimumPressDuration");
  if (!raw) return;
  double amount = 0.0;
  if (!ReadNonNegativeAmount(call, "minimumPressDuration", &amount)) return;
  ((__bridge UILongPressGestureRecognizer*)raw).minimumPressDuration = amount;
}

static void GestureNative_LongPress_allowableMovement_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "allowableMovement");
  if (!raw) return;
  call.ReturnNumber(
      static_cast<double>(((__bridge UILongPressGestureRecognizer*)raw).allowableMovement));
}

static void GestureNative_LongPress_allowableMovement_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "allowableMovement");
  if (!raw) return;
  double amount = 0.0;
  if (!ReadNonNegativeAmount(call, "allowableMovement", &amount)) return;
  ((__bridge UILongPressGestureRecognizer*)raw).allowableMovement = static_cast<CGFloat>(amount);
}

static void GestureNative_LongPress_numberOfTapsRequired_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "numberOfTapsRequired");
  if (!raw) return;
  call.ReturnInt(
      static_cast<int64_t>(((__bridge UILongPressGestureRecognizer*)raw).numberOfTapsRequired));
}

static void GestureNative_LongPress_numberOfTapsRequired_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "numberOfTapsRequired");
  if (!raw) return;
  NSUInteger n = 0;
  if (!ReadNonNegativeCount(call, "numberOfTapsRequired", &n)) return;
  ((__bridge UILongPressGestureRecognizer*)raw).numberOfTapsRequired = n;
}

static void GestureNative_LongPress_numberOfTouchesRequired_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "numberOfTouchesRequired");
  if (!raw) return;
  call.ReturnInt(
      static_cast<int64_t>(((__bridge UILongPressGestureRecognizer*)raw).numberOfTouchesRequired));
}

static void GestureNative_LongPress_numberOfTouchesRequired_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "numberOfTouchesRequired");
  if (!raw) return;
  NSUInteger n = 0;
  if (!ReadNonNegativeCount(call, "numberOfTouchesRequired", &n)) return;
  ((__bridge UILongPressGestureRecognizer*)raw).numberOfTouchesRequired = n;
}

// ---- UIPanGestureRecognizer ----

static void GestureNative_Pan_minimumNumberOfTouches_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "minimumNumberOfTouches");
  if (!raw) return;
  call.ReturnInt(
      static_cast<int64_t>(((__bridge UIPanGestureRecognizer*)raw).minimumNumberOfTouches));
}

static void GestureNative_Pan_minimumNumberOfTouches_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "minimumNumberOfTouches");
  if (!raw) return;
  NSUInteger n = 0;
  if (!ReadNonNegativeCount(call, "minimumNumberOfTouches", &n)) return;
  ((__bridge UIPanGestureRecognizer*)raw).minimumNumberOfTouches = n;
}

static void GestureNative_Pan_maximumNumberOfTouches_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "maximumNumberOfTouches");
  if (!raw) return;
  call.ReturnInt(
      static_cast<int64_t>(((__bridge UIPanGestureRecognizer*)raw).maximumNumberOfTouches));
}

static void GestureNative_Pan_maximumNumberOfTouches_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "maximumNumberOfTouches");
  if (!raw) return;
  NSUInteger n = 0;
  if (!ReadNonNegativeCount(call, "maximumNumberOfTouches", &n)) return;
  ((__bridge UIPanGestureRecognizer*)raw).maximumNumberOfTouches = n;
}

static void GestureNative_Pan_setTranslation(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "setTranslation");
  if (!raw) return;
  UIPanGestureRecognizer* pan = (__bridge UIPanGestureRecognizer*)raw;
  nacre::JsValue pt = call.Arg(0);
  if (!call.IsObjectValue(pt)) {
    call.ThrowTypeError("setTranslation needs { x, y }");
    return;
  }
  if (call.Field(pt, "x").opaque == nullptr) {
    call.ThrowTypeError("setTranslation is missing x");
    return;
  }
  if (call.Field(pt, "y").opaque == nullptr) {
    call.ThrowTypeError("setTranslation is missing y");
    return;
  }
  double x = 0.0, y = 0.0;
  if (!call.ReadDoubleField(pt, "x", "setTranslation.x", &x)) return;
  if (!call.ReadDoubleField(pt, "y", "setTranslation.y", &y)) return;
  if (!call.HasField(1, "inView")) {
    call.ThrowTypeError("setTranslation needs { inView }");
    return;
  }
  nacre::JsValue opts = call.Arg(1);
  nacre::JsValue inViewVal = call.Field(opts, "inView");
  void* viewPtr = nullptr;
  if (!call.AsNativeValue(inViewVal, "UIView", true, "setTranslation", &viewPtr)) return;
  [pan setTranslation:CGPointMake(static_cast<CGFloat>(x), static_cast<CGFloat>(y))
               inView:(__bridge UIView*)viewPtr];
  call.ReturnUndefined();
}

// ---- UISwipeGestureRecognizer ----

static void GestureNative_Swipe_numberOfTouchesRequired_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "numberOfTouchesRequired");
  if (!raw) return;
  call.ReturnInt(
      static_cast<int64_t>(((__bridge UISwipeGestureRecognizer*)raw).numberOfTouchesRequired));
}

static void GestureNative_Swipe_numberOfTouchesRequired_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "numberOfTouchesRequired");
  if (!raw) return;
  NSUInteger n = 0;
  if (!ReadNonNegativeCount(call, "numberOfTouchesRequired", &n)) return;
  ((__bridge UISwipeGestureRecognizer*)raw).numberOfTouchesRequired = n;
}

// ---- UIScreenEdgePanGestureRecognizer ----

static NSDictionary<NSString*, NSNumber*>* GestureNativeUIRectEdgeMaskMap(void) {
  static NSDictionary<NSString*, NSNumber*>* result = nil;
  static dispatch_once_t onceToken;
  dispatch_once(&onceToken, ^{
    result = @{
      @"top": @(UIRectEdgeTop),
      @"left": @(UIRectEdgeLeft),
      @"bottom": @(UIRectEdgeBottom),
      @"right": @(UIRectEdgeRight),
    };
  });
  return result;
}

static void GestureNative_ScreenEdge_edges_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "edges");
  if (!raw) return;
  UIScreenEdgePanGestureRecognizer* edge = (__bridge UIScreenEdgePanGestureRecognizer*)raw;
  NSDictionary<NSString*, NSNumber*>* map = GestureNativeUIRectEdgeMaskMap();
  NSArray<NSString*>* keys =
      [map.allKeys sortedArrayUsingComparator:^NSComparisonResult(NSString* a, NSString* b) {
        return [map[a] compare:map[b]];
      }];
  std::vector<std::string> out;
  UIRectEdge value = edge.edges;
  for (NSString* key in keys) {
    NSUInteger bit = [map[key] unsignedIntegerValue];
    if (bit != 0 && (value & bit) == bit) out.push_back(key.UTF8String);
  }
  call.ReturnStringArray(out);
}

static void GestureNative_ScreenEdge_edges_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "edges");
  if (!raw) return;
  UIScreenEdgePanGestureRecognizer* edge = (__bridge UIScreenEdgePanGestureRecognizer*)raw;
  std::vector<std::string> names;
  if (!call.AsStringArray(0, "edges", &names)) return;
  NSDictionary<NSString*, NSNumber*>* map = GestureNativeUIRectEdgeMaskMap();
  UIRectEdge bits = UIRectEdgeNone;
  for (const std::string& n : names) {
    NSNumber* num = map[@(n.c_str())];
    if (num == nil) {
      call.Warn("unknown option '" + n + "' for edges; expected one of top, left, bottom, right, ignored");
      return;
    }
    bits |= static_cast<UIRectEdge>([num unsignedIntegerValue]);
  }
  edge.edges = bits;
}

}  // namespace nacre_bridge

@interface NacreGestureNativeBridgeRegistration : NSObject
@end
@implementation NacreGestureNativeBridgeRegistration
+ (void)load {
  nacre_bridge::NacreExtendNativeClass(
      "UIGestureRecognizer",
      {
          {"view", nacre_bridge::GestureNative_view_Get, nullptr, nullptr},
          {"recognizesSimultaneouslyWith",
           nacre_bridge::GestureNative_recognizesSimultaneouslyWith_Get,
           nacre_bridge::GestureNative_recognizesSimultaneouslyWith_Set, nullptr},
      },
      {}, {}, {});

  nacre_bridge::NacreExtendNativeClass(
      "UITapGestureRecognizer",
      {
          {"numberOfTapsRequired", nacre_bridge::GestureNative_Tap_numberOfTapsRequired_Get,
           nacre_bridge::GestureNative_Tap_numberOfTapsRequired_Set, nullptr},
          {"numberOfTouchesRequired", nacre_bridge::GestureNative_Tap_numberOfTouchesRequired_Get,
           nacre_bridge::GestureNative_Tap_numberOfTouchesRequired_Set, nullptr},
      },
      {}, {}, {});

  nacre_bridge::NacreExtendNativeClass(
      "UILongPressGestureRecognizer",
      {
          {"minimumPressDuration",
           nacre_bridge::GestureNative_LongPress_minimumPressDuration_Get,
           nacre_bridge::GestureNative_LongPress_minimumPressDuration_Set, nullptr},
          {"allowableMovement", nacre_bridge::GestureNative_LongPress_allowableMovement_Get,
           nacre_bridge::GestureNative_LongPress_allowableMovement_Set, nullptr},
          {"numberOfTapsRequired",
           nacre_bridge::GestureNative_LongPress_numberOfTapsRequired_Get,
           nacre_bridge::GestureNative_LongPress_numberOfTapsRequired_Set, nullptr},
          {"numberOfTouchesRequired",
           nacre_bridge::GestureNative_LongPress_numberOfTouchesRequired_Get,
           nacre_bridge::GestureNative_LongPress_numberOfTouchesRequired_Set, nullptr},
      },
      {}, {}, {});

  nacre_bridge::NacreExtendNativeClass(
      "UIPanGestureRecognizer",
      {
          {"minimumNumberOfTouches", nacre_bridge::GestureNative_Pan_minimumNumberOfTouches_Get,
           nacre_bridge::GestureNative_Pan_minimumNumberOfTouches_Set, nullptr},
          {"maximumNumberOfTouches", nacre_bridge::GestureNative_Pan_maximumNumberOfTouches_Get,
           nacre_bridge::GestureNative_Pan_maximumNumberOfTouches_Set, nullptr},
      },
      {
          {"setTranslation", nacre_bridge::GestureNative_Pan_setTranslation, nullptr},
      },
      {}, {});

  nacre_bridge::NacreExtendNativeClass(
      "UISwipeGestureRecognizer",
      {
          {"numberOfTouchesRequired", nacre_bridge::GestureNative_Swipe_numberOfTouchesRequired_Get,
           nacre_bridge::GestureNative_Swipe_numberOfTouchesRequired_Set, nullptr},
      },
      {}, {}, {});

  nacre_bridge::NacreExtendNativeClass(
      "UIScreenEdgePanGestureRecognizer",
      {
          {"edges", nacre_bridge::GestureNative_ScreenEdge_edges_Get,
           nacre_bridge::GestureNative_ScreenEdge_edges_Set, nullptr},
      },
      {}, {}, {});

  nacre_bridge::NacreExtendNativeClass(
      "UIView",
      {
          {"gestureRecognizers", nacre_bridge::GestureNative_UIView_gestureRecognizers_Get,
           nullptr, nullptr},
      },
      {
          {"addGestureRecognizer", nacre_bridge::GestureNative_UIView_addGestureRecognizer,
           nullptr},
          {"removeGestureRecognizer", nacre_bridge::GestureNative_UIView_removeGestureRecognizer,
           nullptr},
      },
      {}, {});

  nacre_bridge::NacreDomain d;
  d.name = "gesture-native";
  d.classes = {UIGestureRecognizer.class};
  d.subscribe = nacre_bridge::GestureNativeSetSubscription;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
