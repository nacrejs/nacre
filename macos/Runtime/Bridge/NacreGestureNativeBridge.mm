// Handwritten extensions and event trampolines for NSGestureRecognizer on macOS.
#import "NacreBridge.h"
#import <objc/runtime.h>
#include <cmath>

static const void* kNacreMacGestureTargetKey = &kNacreMacGestureTargetKey;
static const void* kNacreMacGestureDelegateKey = &kNacreMacGestureDelegateKey;

@interface NacreMacGestureDelegate : NSObject <NSGestureRecognizerDelegate>
@property(nonatomic) BOOL asksBegin;
@end

@interface NacreMacGestureTarget : NSObject
@property(nonatomic, strong) NSMutableSet<NSString*>* types;
- (void)fire:(NSGestureRecognizer*)sender;
@end

namespace nacre_bridge {

const char* GestureRecognizerClassName(NSGestureRecognizer* recognizer) {
  if ([recognizer isKindOfClass:NSClickGestureRecognizer.class]) return "NSClickGestureRecognizer";
  if ([recognizer isKindOfClass:NSPressGestureRecognizer.class]) return "NSPressGestureRecognizer";
  if ([recognizer isKindOfClass:NSPanGestureRecognizer.class]) return "NSPanGestureRecognizer";
  if ([recognizer isKindOfClass:NSMagnificationGestureRecognizer.class]) {
    return "NSMagnificationGestureRecognizer";
  }
  if ([recognizer isKindOfClass:NSRotationGestureRecognizer.class]) {
    return "NSRotationGestureRecognizer";
  }
  return "NSGestureRecognizer";
}

static const char* GestureEventClassName(NSGestureRecognizer* recognizer) {
  if ([recognizer isKindOfClass:NSPanGestureRecognizer.class]) return "NSPanGestureRecognizerEvent";
  if ([recognizer isKindOfClass:NSMagnificationGestureRecognizer.class]) {
    return "NSMagnificationGestureRecognizerEvent";
  }
  if ([recognizer isKindOfClass:NSRotationGestureRecognizer.class]) {
    return "NSRotationGestureRecognizerEvent";
  }
  return "NSGestureRecognizerEvent";
}

static NSString* GestureEventNameForState(NSGestureRecognizerState state) {
  switch (state) {
    case NSGestureRecognizerStateBegan: return @"began";
    case NSGestureRecognizerStateChanged: return @"changed";
    case NSGestureRecognizerStateEnded: return @"ended";
    case NSGestureRecognizerStateCancelled: return @"cancelled";
    default: return nil;
  }
}

static NSString* GesturePointJSON(CGPoint p) {
  return (std::isfinite(p.x) && std::isfinite(p.y))
             ? [NSString stringWithFormat:@"{\"x\":%.6f,\"y\":%.6f}", p.x, p.y]
             : @"null";
}

static NSString* GestureNumJSON(double n) {
  return std::isfinite(n) ? [NSString stringWithFormat:@"%.17g", n] : @"null";
}

}  // namespace nacre_bridge

@implementation NacreMacGestureTarget

- (void)fire:(NSGestureRecognizer*)sender {
  NSString* type = nacre_bridge::GestureEventNameForState(sender.state);
  if (type == nil || ![self.types containsObject:type]) return;
  NSMutableString* json = [NSMutableString
      stringWithFormat:@"{\"location\":%@",
                       nacre_bridge::GesturePointJSON([sender locationInView:sender.view])];
  if ([sender isKindOfClass:NSPanGestureRecognizer.class]) {
    NSPanGestureRecognizer* pan = (NSPanGestureRecognizer*)sender;
    [json appendFormat:@",\"translation\":%@,\"velocity\":%@",
                       nacre_bridge::GesturePointJSON([pan translationInView:sender.view]),
                       nacre_bridge::GesturePointJSON([pan velocityInView:sender.view])];
  } else if ([sender isKindOfClass:NSMagnificationGestureRecognizer.class]) {
    NSMagnificationGestureRecognizer* mag = (NSMagnificationGestureRecognizer*)sender;
    [json appendFormat:@",\"magnification\":%@",
                       nacre_bridge::GestureNumJSON(mag.magnification)];
  } else if ([sender isKindOfClass:NSRotationGestureRecognizer.class]) {
    NSRotationGestureRecognizer* rot = (NSRotationGestureRecognizer*)sender;
    [json appendFormat:@",\"rotation\":%@", nacre_bridge::GestureNumJSON(rot.rotation)];
  }
  [json appendString:@"}"];
  nacre_bridge::NacreEmitEventWithJSON(sender, nacre_bridge::GestureRecognizerClassName(sender),
                                       type, json, nacre_bridge::GestureEventClassName(sender));
}

@end

@implementation NacreMacGestureDelegate

- (BOOL)gestureRecognizerShouldBegin:(NSGestureRecognizer*)gestureRecognizer {
  if (!self.asksBegin) return YES;
  NSString* json = [NSString
      stringWithFormat:@"{\"location\":%@}",
                       nacre_bridge::GesturePointJSON([gestureRecognizer locationInView:gestureRecognizer.view])];
  return !nacre_bridge::NacreEmitEventSync(
      gestureRecognizer, nacre_bridge::GestureRecognizerClassName(gestureRecognizer),
      @"beforebegin", json, "NSGestureRecognizerEvent");
}

@end

namespace nacre_bridge {

static void Gesture_view_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "view");
  if (!raw) return;
  NSGestureRecognizer* g = (__bridge NSGestureRecognizer*)raw;
  NSView* v = g.view;
  if (v == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnOwnedNative("view", {NacreKeep(v), "NSView"});
}

static void Gesture_locationInView(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "locationInView");
  if (!raw) return;
  NSGestureRecognizer* g = (__bridge NSGestureRecognizer*)raw;
  void* viewPtr = nullptr;
  if (call.ArgCount() > 0 && !call.IsNullOrUndefined(0)) {
    if (!call.AsNative(0, "NSView", true, "locationInView", &viewPtr)) return;
  }
  CGPoint pt = [g locationInView:(__bridge NSView*)viewPtr];
  double fields[] = {pt.x, pt.y};
  call.ReturnStruct("CGPoint", fields, 2);
}

static bool ReadNonNegativeNumber(nacre::NativeCall& call, const char* name, double* out) {
  if (call.ArgCount() < 1 || !call.IsNumberValue(call.Arg(0))) {
    call.ThrowTypeError(std::string(name) + " must be a finite non-negative number");
    return false;
  }
  double v = 0;
  if (!call.AsDouble(0, name, &v)) return false;
  if (v < 0) {
    call.ThrowError("RangeError", std::string(name) + " must be >= 0");
    return false;
  }
  *out = v;
  return true;
}

static bool ReadPositiveInt(nacre::NativeCall& call, const char* name, NSInteger* out) {
  if (call.ArgCount() < 1 || !call.IsNumberValue(call.Arg(0))) {
    call.ThrowTypeError(std::string(name) + " must be a positive integer");
    return false;
  }
  int64_t v = 0;
  if (!call.AsInt64(0, name, &v)) return false;
  if (v < 1) {
    call.ThrowError("RangeError", std::string(name) + " must be >= 1");
    return false;
  }
  *out = static_cast<NSInteger>(v);
  return true;
}

static void Click_numberOfClicksRequired_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "numberOfClicksRequired");
  if (!raw) return;
  call.ReturnInt((__bridge NSClickGestureRecognizer*)raw ? static_cast<int64_t>(((__bridge NSClickGestureRecognizer*)raw).numberOfClicksRequired) : 1);
}

static void Click_numberOfClicksRequired_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "numberOfClicksRequired");
  if (!raw) return;
  NSInteger v = 1;
  if (!ReadPositiveInt(call, "numberOfClicksRequired", &v)) return;
  ((__bridge NSClickGestureRecognizer*)raw).numberOfClicksRequired = v;
}

static void Click_numberOfTouchesRequired_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "numberOfTouchesRequired");
  if (!raw) return;
  call.ReturnInt(static_cast<int64_t>(((__bridge NSClickGestureRecognizer*)raw).numberOfTouchesRequired));
}

static void Click_numberOfTouchesRequired_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "numberOfTouchesRequired");
  if (!raw) return;
  NSInteger v = 1;
  if (!ReadPositiveInt(call, "numberOfTouchesRequired", &v)) return;
  ((__bridge NSClickGestureRecognizer*)raw).numberOfTouchesRequired = v;
}

static void Press_minimumPressDuration_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "minimumPressDuration");
  if (!raw) return;
  call.ReturnNumber(((__bridge NSPressGestureRecognizer*)raw).minimumPressDuration);
}

static void Press_minimumPressDuration_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "minimumPressDuration");
  if (!raw) return;
  double v = 0;
  if (!ReadNonNegativeNumber(call, "minimumPressDuration", &v)) return;
  ((__bridge NSPressGestureRecognizer*)raw).minimumPressDuration = v;
}

static void Press_allowableMovement_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "allowableMovement");
  if (!raw) return;
  call.ReturnNumber(((__bridge NSPressGestureRecognizer*)raw).allowableMovement);
}

static void Press_allowableMovement_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "allowableMovement");
  if (!raw) return;
  double v = 0;
  if (!ReadNonNegativeNumber(call, "allowableMovement", &v)) return;
  ((__bridge NSPressGestureRecognizer*)raw).allowableMovement = v;
}

static void Press_numberOfTouchesRequired_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "numberOfTouchesRequired");
  if (!raw) return;
  call.ReturnInt(static_cast<int64_t>(((__bridge NSPressGestureRecognizer*)raw).numberOfTouchesRequired));
}

static void Press_numberOfTouchesRequired_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "numberOfTouchesRequired");
  if (!raw) return;
  NSInteger v = 1;
  if (!ReadPositiveInt(call, "numberOfTouchesRequired", &v)) return;
  ((__bridge NSPressGestureRecognizer*)raw).numberOfTouchesRequired = v;
}

static void Pan_numberOfTouchesRequired_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "numberOfTouchesRequired");
  if (!raw) return;
  call.ReturnInt(static_cast<int64_t>(((__bridge NSPanGestureRecognizer*)raw).numberOfTouchesRequired));
}

static void Pan_numberOfTouchesRequired_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "numberOfTouchesRequired");
  if (!raw) return;
  NSInteger v = 1;
  if (!ReadPositiveInt(call, "numberOfTouchesRequired", &v)) return;
  ((__bridge NSPanGestureRecognizer*)raw).numberOfTouchesRequired = v;
}

static void Pan_translationInView(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "translationInView");
  if (!raw) return;
  NSPanGestureRecognizer* pan = (__bridge NSPanGestureRecognizer*)raw;
  void* viewPtr = nullptr;
  if (call.ArgCount() > 0 && !call.IsNullOrUndefined(0)) {
    if (!call.AsNative(0, "NSView", true, "translationInView", &viewPtr)) return;
  }
  CGPoint pt = [pan translationInView:(__bridge NSView*)viewPtr];
  double fields[] = {pt.x, pt.y};
  call.ReturnStruct("CGPoint", fields, 2);
}

static void Pan_velocityInView(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "velocityInView");
  if (!raw) return;
  NSPanGestureRecognizer* pan = (__bridge NSPanGestureRecognizer*)raw;
  void* viewPtr = nullptr;
  if (call.ArgCount() > 0 && !call.IsNullOrUndefined(0)) {
    if (!call.AsNative(0, "NSView", true, "velocityInView", &viewPtr)) return;
  }
  CGPoint pt = [pan velocityInView:(__bridge NSView*)viewPtr];
  double fields[] = {pt.x, pt.y};
  call.ReturnStruct("CGPoint", fields, 2);
}

static void Pan_setTranslation(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "setTranslation");
  if (!raw) return;
  NSPanGestureRecognizer* pan = (__bridge NSPanGestureRecognizer*)raw;
  CGPoint pt;
  if (!ReadBridgeCGPointValue(call, call.Arg(0), "setTranslation", &pt, true)) return;
  if (call.ArgCount() < 2 || !call.HasField(1, "inView")) {
    call.ThrowTypeError("setTranslation requires { inView }");
    return;
  }
  void* viewPtr = nullptr;
  if (!call.AsNativeValue(call.Field(call.Arg(1), "inView"), "NSView", true, "inView", &viewPtr)) {
    return;
  }
  [pan setTranslation:pt inView:(__bridge NSView*)viewPtr];
  call.ReturnUndefined();
}

static NacreSubscribed GestureSubscribe(id object, NSString* type, BOOL on, std::string* error) {
  (void)error;
  if (![object isKindOfClass:NSGestureRecognizer.class]) return NacreSubscribed::NotMine;
  static NSSet<NSString*>* names;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    names = [NSSet setWithArray:@[ @"beforebegin", @"began", @"changed", @"ended", @"cancelled" ]];
  });
  if (![names containsObject:type]) return NacreSubscribed::UnknownEvent;

  NSGestureRecognizer* g = (NSGestureRecognizer*)object;
  if ([type isEqualToString:@"beforebegin"]) {
    NacreMacGestureDelegate* del = objc_getAssociatedObject(g, kNacreMacGestureDelegateKey);
    if (on) {
      if (del == nil) {
        del = [NacreMacGestureDelegate new];
        objc_setAssociatedObject(g, kNacreMacGestureDelegateKey, del,
                                 OBJC_ASSOCIATION_RETAIN_NONATOMIC);
        NacreAddDelegatePart(g, del);
      }
      del.asksBegin = YES;
    } else if (del != nil) {
      del.asksBegin = NO;
      NacreRemoveDelegatePart(g, del);
      objc_setAssociatedObject(g, kNacreMacGestureDelegateKey, nil,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
    return NacreSubscribed::Handled;
  }

  NacreMacGestureTarget* target = objc_getAssociatedObject(g, kNacreMacGestureTargetKey);
  if (on) {
    if (target == nil) {
      target = [NacreMacGestureTarget new];
      target.types = [NSMutableSet set];
      objc_setAssociatedObject(g, kNacreMacGestureTargetKey, target,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
      g.target = target;
      g.action = @selector(fire:);
    }
    [target.types addObject:type];
  } else if (target != nil) {
    [target.types removeObject:type];
    if (target.types.count == 0) {
      if (g.target == target) {
        g.target = nil;
        g.action = nullptr;
      }
      objc_setAssociatedObject(g, kNacreMacGestureTargetKey, nil,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
  }
  return NacreSubscribed::Handled;
}

}  // namespace nacre_bridge

@interface NacreGestureNativeBridgeRegistration : NSObject
@end
@implementation NacreGestureNativeBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "NSGestureRecognizer",
      {{"view", Gesture_view_Get, nullptr, nullptr}},
      {{"locationInView", Gesture_locationInView, nullptr}});

  NacreExtendNativeClass(
      "NSClickGestureRecognizer",
      {
          {"numberOfClicksRequired", Click_numberOfClicksRequired_Get,
           Click_numberOfClicksRequired_Set, nullptr},
          {"numberOfTouchesRequired", Click_numberOfTouchesRequired_Get,
           Click_numberOfTouchesRequired_Set, nullptr},
      },
      {});

  NacreExtendNativeClass(
      "NSPressGestureRecognizer",
      {
          {"minimumPressDuration", Press_minimumPressDuration_Get,
           Press_minimumPressDuration_Set, nullptr},
          {"allowableMovement", Press_allowableMovement_Get, Press_allowableMovement_Set,
           nullptr},
          {"numberOfTouchesRequired", Press_numberOfTouchesRequired_Get,
           Press_numberOfTouchesRequired_Set, nullptr},
      },
      {});

  NacreExtendNativeClass(
      "NSPanGestureRecognizer",
      {{"numberOfTouchesRequired", Pan_numberOfTouchesRequired_Get,
        Pan_numberOfTouchesRequired_Set, nullptr}},
      {
          {"translationInView", Pan_translationInView, nullptr},
          {"velocityInView", Pan_velocityInView, nullptr},
          {"setTranslation", Pan_setTranslation, nullptr},
      });

  NacreDomain d;
  d.name = "gesture-native";
  d.classes = {NSGestureRecognizer.class};
  d.subscribe = GestureSubscribe;
  NacreRegisterDomain(d);
}
@end
