// Handwritten extensions and domain event glue for the animation and timing domain (anim).
#import "NacreBridge.h"

#import <QuartzCore/QuartzCore.h>
#import <UIKit/UIKit.h>
#import <objc/runtime.h>

#include <cmath>
#include <cstring>
#include <string>
#include <vector>

namespace nacre_bridge {
namespace {

static const char* AnimResolveAnimationClassName(CAAnimation* anim) {
  if ([anim isKindOfClass:CASpringAnimation.class]) return "CASpringAnimation";
  if ([anim isKindOfClass:CABasicAnimation.class]) return "CABasicAnimation";
  if ([anim isKindOfClass:CAKeyframeAnimation.class]) return "CAKeyframeAnimation";
  if ([anim isKindOfClass:CAAnimationGroup.class]) return "CAAnimationGroup";
  return "CAAnimation";
}

static const char* AnimTimingCurveProviderClassName(id<UITimingCurveProvider> provider) {
  id obj = (id)provider;
  if ([obj isKindOfClass:UISpringTimingParameters.class]) return "UISpringTimingParameters";
  if ([obj isKindOfClass:UICubicTimingParameters.class]) return "UICubicTimingParameters";
  return "NSObject";
}

static void ThrowEnumError(nacre::NativeCall& call, const char* what, NSString* names) {
  NSString* msg = [NSString stringWithFormat:@"%s: expected one of [%@]", what, names];
  call.ThrowTypeError(msg.UTF8String);
}

static bool ReadStringFieldOpt(nacre::NativeCall& call, nacre::JsValue obj, const char* key,
                               bool* has_field, std::string* out) {
  nacre::JsValue f = call.Field(obj, key);
  if (call.DescribeValue(f) == "undefined") {
    *has_field = false;
    return true;
  }
  *has_field = true;
  std::u16string u16;
  if (!call.AsUtf16Value(f, &u16)) return false;
  NSString* s = NSStringFromUtf16(u16);
  *out = s.UTF8String ? s.UTF8String : "";
  return true;
}

static bool HasDefinedField(nacre::NativeCall& call, nacre::JsValue obj, const char* key) {
  return call.DescribeValue(call.Field(obj, key)) != "undefined";
}

static bool ReadCGPointValue(nacre::NativeCall& call, nacre::JsValue v, const char* what,
                             CGPoint* out) {
  return ReadBridgeCGPointValue(call, v, what, out);
}

static bool ReadCGVectorValue(nacre::NativeCall& call, nacre::JsValue v, const char* what,
                              CGVector* out) {
  if (!call.IsObjectValue(v)) {
    call.ThrowTypeError(std::string(what) + " must be a CGVector");
    return false;
  }
  double dx = 0.0;
  double dy = 0.0;
  std::string dx_what = std::string(what) + ".dx";
  std::string dy_what = std::string(what) + ".dy";
  if (!call.ReadDoubleField(v, "dx", dx_what.c_str(), &dx)) return false;
  if (!call.ReadDoubleField(v, "dy", dy_what.c_str(), &dy)) return false;
  *out = CGVectorMake(dx, dy);
  return true;
}

static bool ReadCGSizeValue(nacre::NativeCall& call, nacre::JsValue v, const char* what,
                            CGSize* out) {
  if (!call.IsObjectValue(v)) {
    call.ThrowTypeError(std::string(what) + " must be a CGSize");
    return false;
  }
  double w = 0.0;
  double h = 0.0;
  if (!call.ReadDoubleField(v, "width", what, &w)) return false;
  if (!call.ReadDoubleField(v, "height", what, &h)) return false;
  *out = CGSizeMake(w, h);
  return true;
}

static bool ReadCGRectValue(nacre::NativeCall& call, nacre::JsValue v, const char* what,
                            CGRect* out) {
  if (!call.IsObjectValue(v)) {
    call.ThrowTypeError(std::string(what) + " must be a CGRect");
    return false;
  }
  double x = 0.0;
  double y = 0.0;
  double w = 0.0;
  double h = 0.0;
  if (!call.ReadDoubleField(v, "x", what, &x)) return false;
  if (!call.ReadDoubleField(v, "y", what, &y)) return false;
  if (!call.ReadDoubleField(v, "width", what, &w)) return false;
  if (!call.ReadDoubleField(v, "height", what, &h)) return false;
  *out = CGRectMake(x, y, w, h);
  return true;
}

static bool ReadCATransform3DValue(nacre::NativeCall& call, nacre::JsValue v, const char* what,
                                   CATransform3D* out) {
  if (!call.IsObjectValue(v)) {
    call.ThrowTypeError(std::string(what) + " must be a CATransform3D");
    return false;
  }
  static const char* const kKeys[16] = {
      "m11", "m12", "m13", "m14", "m21", "m22", "m23", "m24",
      "m31", "m32", "m33", "m34", "m41", "m42", "m43", "m44",
  };
  double vals[16] = {};
  for (int i = 0; i < 16; i++) {
    if (!call.ReadDoubleField(v, kKeys[i], what, &vals[i])) return false;
  }
  CATransform3D t;
  t.m11 = vals[0];  t.m12 = vals[1];  t.m13 = vals[2];  t.m14 = vals[3];
  t.m21 = vals[4];  t.m22 = vals[5];  t.m23 = vals[6];  t.m24 = vals[7];
  t.m31 = vals[8];  t.m32 = vals[9];  t.m33 = vals[10]; t.m34 = vals[11];
  t.m41 = vals[12]; t.m42 = vals[13]; t.m43 = vals[14]; t.m44 = vals[15];
  *out = t;
  return true;
}

// ---- Enum helpers for UIViewPropertyAnimator & timing parameters ----

static bool ViewAnimationCurveFromName(const std::string& name, UIViewAnimationCurve* out) {
  if (name == "easeInOut") { *out = UIViewAnimationCurveEaseInOut; return true; }
  if (name == "easeIn") { *out = UIViewAnimationCurveEaseIn; return true; }
  if (name == "easeOut") { *out = UIViewAnimationCurveEaseOut; return true; }
  if (name == "linear") { *out = UIViewAnimationCurveLinear; return true; }
  return false;
}

static const char* NameForViewAnimationCurve(UIViewAnimationCurve curve) {
  switch (curve) {
    case UIViewAnimationCurveEaseInOut: return "easeInOut";
    case UIViewAnimationCurveEaseIn: return "easeIn";
    case UIViewAnimationCurveEaseOut: return "easeOut";
    case UIViewAnimationCurveLinear: return "linear";
    default: return nullptr;
  }
}

static const char* NameForAnimatingState(UIViewAnimatingState state) {
  switch (state) {
    case UIViewAnimatingStateInactive: return "inactive";
    case UIViewAnimatingStateActive: return "active";
    case UIViewAnimatingStateStopped: return "stopped";
    default: return "inactive";
  }
}

static bool AnimatingPositionFromName(const std::string& name, UIViewAnimatingPosition* out) {
  if (name == "end") { *out = UIViewAnimatingPositionEnd; return true; }
  if (name == "start") { *out = UIViewAnimatingPositionStart; return true; }
  if (name == "current") { *out = UIViewAnimatingPositionCurrent; return true; }
  return false;
}

static const char* NameForAnimatingPosition(UIViewAnimatingPosition pos) {
  switch (pos) {
    case UIViewAnimatingPositionEnd: return "end";
    case UIViewAnimatingPositionStart: return "start";
    case UIViewAnimatingPositionCurrent: return "current";
    default: return "current";
  }
}

static const char* NameForTimingCurveType(UITimingCurveType type) {
  switch (type) {
    case UITimingCurveTypeBuiltin: return "builtin";
    case UITimingCurveTypeCubic: return "cubic";
    case UITimingCurveTypeSpring: return "spring";
    case UITimingCurveTypeComposed: return "composed";
    default: return "builtin";
  }
}

static bool ViewAnimationOptionFromName(const std::string& name, UIViewAnimationOptions* out) {
  if (name == "layoutSubviews") { *out = UIViewAnimationOptionLayoutSubviews; return true; }
  if (name == "allowUserInteraction") { *out = UIViewAnimationOptionAllowUserInteraction; return true; }
  if (name == "beginFromCurrentState") { *out = UIViewAnimationOptionBeginFromCurrentState; return true; }
  if (name == "repeat") { *out = UIViewAnimationOptionRepeat; return true; }
  if (name == "autoreverse") { *out = UIViewAnimationOptionAutoreverse; return true; }
  if (name == "overrideInheritedDuration") { *out = UIViewAnimationOptionOverrideInheritedDuration; return true; }
  if (name == "overrideInheritedCurve") { *out = UIViewAnimationOptionOverrideInheritedCurve; return true; }
  if (name == "allowAnimatedContent") { *out = UIViewAnimationOptionAllowAnimatedContent; return true; }
  if (name == "overrideInheritedOptions") { *out = UIViewAnimationOptionOverrideInheritedOptions; return true; }
  if (name == "curveEaseInOut") { *out = UIViewAnimationOptionCurveEaseInOut; return true; }
  if (name == "curveEaseIn") { *out = UIViewAnimationOptionCurveEaseIn; return true; }
  if (name == "curveEaseOut") { *out = UIViewAnimationOptionCurveEaseOut; return true; }
  if (name == "curveLinear") { *out = UIViewAnimationOptionCurveLinear; return true; }
  return false;
}

// ---- Polymorphic CAAnimation value conversion (pure UIColor, no color string parsing) ----

static NSDictionary<NSString*, NSNumber*>* AnimKeyPathTable(void) {
  static NSDictionary<NSString*, NSNumber*>* table;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    table = @{
      @"opacity" : @(NacreAnimValueNumber),
      @"cornerRadius" : @(NacreAnimValueNumber),
      @"borderWidth" : @(NacreAnimValueNumber),
      @"shadowOpacity" : @(NacreAnimValueNumber),
      @"shadowRadius" : @(NacreAnimValueNumber),
      @"zPosition" : @(NacreAnimValueNumber),
      @"position" : @(NacreAnimValuePoint),
      @"transform" : @(NacreAnimValueTransform3D),
      @"sublayerTransform" : @(NacreAnimValueTransform3D),
      @"transform.rotation" : @(NacreAnimValueNumber),
      @"transform.rotation.x" : @(NacreAnimValueNumber),
      @"transform.rotation.y" : @(NacreAnimValueNumber),
      @"transform.rotation.z" : @(NacreAnimValueNumber),
      @"transform.scale" : @(NacreAnimValueNumber),
      @"transform.scale.x" : @(NacreAnimValueNumber),
      @"transform.scale.y" : @(NacreAnimValueNumber),
      @"transform.scale.z" : @(NacreAnimValueNumber),
      @"transform.translation" : @(NacreAnimValueSize),
      @"transform.translation.x" : @(NacreAnimValueNumber),
      @"transform.translation.y" : @(NacreAnimValueNumber),
      @"transform.translation.z" : @(NacreAnimValueNumber),
      @"bounds" : @(NacreAnimValueRect),
      @"shadowOffset" : @(NacreAnimValueSize),
      @"backgroundColor" : @(NacreAnimValueColor),
      @"borderColor" : @(NacreAnimValueColor),
      @"shadowColor" : @(NacreAnimValueColor),
      @"contents" : @(NacreAnimValueImage),
      @"lineWidth" : @(NacreAnimValueNumber),
      @"miterLimit" : @(NacreAnimValueNumber),
      @"strokeStart" : @(NacreAnimValueNumber),
      @"strokeEnd" : @(NacreAnimValueNumber),
      @"lineDashPhase" : @(NacreAnimValueNumber),
      @"fillColor" : @(NacreAnimValueColor),
      @"strokeColor" : @(NacreAnimValueColor),
      @"path" : @(NacreAnimValuePath),
      @"startPoint" : @(NacreAnimValuePoint),
      @"endPoint" : @(NacreAnimValuePoint),
    };
  });
  return table;
}

static bool AnimLookupKeyPathKind(NSString* key_path, NacreAnimValueKind* out_kind) {
  if (key_path == nil) return false;
  NSNumber* entry = AnimKeyPathTable()[key_path];
  if (entry == nil) return false;
  *out_kind = static_cast<NacreAnimValueKind>(entry.integerValue);
  return true;
}

static NSString* AnimKeyPathNamesString(void) {
  NSArray<NSString*>* sorted =
      [AnimKeyPathTable().allKeys sortedArrayUsingSelector:@selector(compare:)];
  return [sorted componentsJoinedByString:@", "];
}

static bool AnimRequireKeyPathKind(nacre::NativeCall& call, CAPropertyAnimation* anim,
                                   const char* what, NacreAnimValueKind* out_kind) {
  NSString* kp = anim.keyPath;
  if (kp == nil) {
    call.ThrowTypeError(std::string("set keyPath before ") + what +
                        "; the value's type depends on it");
    return false;
  }
  if (!AnimLookupKeyPathKind(kp, out_kind)) {
    call.ThrowTypeError("this keyPath cannot be animated");
    return false;
  }
  return true;
}

static bool AnimValueFromJs(nacre::NativeCall& call, nacre::JsValue v, NacreAnimValueKind kind,
                            const char* what, id* out_obj, bool* out_is_native_wrapper) {
  *out_is_native_wrapper = false;
  switch (kind) {
    case NacreAnimValueNumber: {
      double d = 0.0;
      if (!call.AsDoubleValue(v, what, &d)) return false;
      *out_obj = @(d);
      return true;
    }
    case NacreAnimValuePoint: {
      CGPoint p = CGPointZero;
      if (!ReadCGPointValue(call, v, what, &p)) return false;
      *out_obj = [NSValue valueWithCGPoint:p];
      return true;
    }
    case NacreAnimValueSize: {
      CGSize s = CGSizeZero;
      if (!ReadCGSizeValue(call, v, what, &s)) return false;
      *out_obj = [NSValue valueWithCGSize:s];
      return true;
    }
    case NacreAnimValueRect: {
      CGRect r = CGRectZero;
      if (!ReadCGRectValue(call, v, what, &r)) return false;
      *out_obj = [NSValue valueWithCGRect:r];
      return true;
    }
    case NacreAnimValueTransform3D: {
      CATransform3D t = CATransform3DIdentity;
      if (!ReadCATransform3DValue(call, v, what, &t)) return false;
      *out_obj = [NSValue valueWithCATransform3D:t];
      return true;
    }
    case NacreAnimValueColor: {
      void* ptr = nullptr;
      std::string color_what = std::string(what) + " color";
      if (!call.AsNativeValue(v, "UIColor", false, color_what.c_str(), &ptr)) return false;
      *out_obj = (__bridge id)((__bridge UIColor*)ptr).CGColor;
      *out_is_native_wrapper = true;
      return true;
    }
    case NacreAnimValuePath: {
      void* ptr = nullptr;
      if (!call.AsNativeValue(v, "UIBezierPath", false, what, &ptr)) return false;
      *out_obj = (__bridge id)((__bridge UIBezierPath*)ptr).CGPath;
      *out_is_native_wrapper = true;
      return true;
    }
    case NacreAnimValueImage: {
      void* ptr = nullptr;
      if (!call.AsNativeValue(v, "UIImage", false, what, &ptr)) return false;
      CGImageRef cg = ((__bridge UIImage*)ptr).CGImage;
      if (cg == nullptr) {
        call.ThrowTypeError(std::string(what) + ": UIImage has no backing CGImage");
        return false;
      }
      *out_obj = (__bridge id)cg;
      *out_is_native_wrapper = true;
      return true;
    }
  }
  return false;
}

static void ReturnSingleAnimValue(nacre::NativeCall& call, const char* slot, id val) {
  if (val == nil) {
    call.ReturnNull();
    return;
  }
  if ([val isKindOfClass:NSNumber.class]) {
    call.ReturnNumber([(NSNumber*)val doubleValue]);
    return;
  }
  CFTypeID tid = CFGetTypeID((__bridge CFTypeRef)val);
  if (tid == CGColorGetTypeID()) {
    CGColorRef cg = (__bridge CGColorRef)val;
    nacre::JsValue owned = call.OwnedValue(slot);
    void* raw = nullptr;
    if (!call.DescribeValue(owned).empty() &&
        call.DescribeValue(owned) != "undefined" &&
        call.DescribeValue(owned) != "null") {
      // Only reuse owned when it's already a UIColor with equal CGColor.
      if (call.IsObjectValue(owned) && call.AsNativeValue(owned, "UIColor", false, nullptr, &raw)) {
        UIColor* prev = (__bridge UIColor*)raw;
        if (CGColorEqualToColor(prev.CGColor, cg)) {
          call.ReturnValue(owned);
          return;
        }
      }
    }
    UIColor* color = [UIColor colorWithCGColor:cg];
    call.ReturnOwnedNative(slot, {NacreKeep(color), "UIColor"});
    return;
  }
  if (tid == CGPathGetTypeID()) {
    CGPathRef cg = (__bridge CGPathRef)val;
    nacre::JsValue owned = call.OwnedValue(slot);
    void* raw = nullptr;
    if (call.IsObjectValue(owned) &&
        call.AsNativeValue(owned, "UIBezierPath", false, nullptr, &raw)) {
      UIBezierPath* prev = (__bridge UIBezierPath*)raw;
      if (CGPathEqualToPath(prev.CGPath, cg)) {
        call.ReturnValue(owned);
        return;
      }
    }
    UIBezierPath* bp = [UIBezierPath bezierPathWithCGPath:cg];
    call.ReturnOwnedNative(slot, {NacreKeep(bp), "UIBezierPath"});
    return;
  }
  if (tid == CGImageGetTypeID()) {
    CGImageRef cg = (__bridge CGImageRef)val;
    nacre::JsValue owned = call.OwnedValue(slot);
    void* raw = nullptr;
    if (call.IsObjectValue(owned) &&
        call.AsNativeValue(owned, "UIImage", false, nullptr, &raw)) {
      UIImage* prev = (__bridge UIImage*)raw;
      if (prev.CGImage == cg) {
        call.ReturnValue(owned);
        return;
      }
    }
    UIImage* img = [UIImage imageWithCGImage:cg];
    call.ReturnOwnedNative(slot, {NacreKeep(img), "UIImage"});
    return;
  }
  if ([val isKindOfClass:NSValue.class]) {
    NSValue* nv = (NSValue*)val;
    const char* t = nv.objCType;
    if (strcmp(t, @encode(CGPoint)) == 0) {
      CGPoint p = nv.CGPointValue;
      double fields[2] = {p.x, p.y};
      call.ReturnStruct("CGPoint", fields, 2);
      return;
    }
    if (strcmp(t, @encode(CGSize)) == 0) {
      CGSize s = nv.CGSizeValue;
      double fields[2] = {s.width, s.height};
      call.ReturnStruct("CGSize", fields, 2);
      return;
    }
    if (strcmp(t, @encode(CGRect)) == 0) {
      CGRect r = nv.CGRectValue;
      double fields[4] = {r.origin.x, r.origin.y, r.size.width, r.size.height};
      call.ReturnStruct("CGRect", fields, 4);
      return;
    }
    if (strcmp(t, @encode(CATransform3D)) == 0) {
      CATransform3D m = nv.CATransform3DValue;
      double fields[16] = {
          m.m11, m.m12, m.m13, m.m14, m.m21, m.m22, m.m23, m.m24,
          m.m31, m.m32, m.m33, m.m34, m.m41, m.m42, m.m43, m.m44,
      };
      call.ReturnStruct("CATransform3D", fields, 16);
      return;
    }
  }
  call.ReturnNull();
}

// ---- Delegate & target classes (private to anim domain) ----

static const void* kNacreAnimDelegateKey = &kNacreAnimDelegateKey;
static const void* kNacreAnimDisplayLinkTargetKey = &kNacreAnimDisplayLinkTargetKey;
static const void* kNacreAnimAnimatorArmedKey = &kNacreAnimAnimatorArmedKey;
static const void* kNacreAnimRunningObserverKey = &kNacreAnimRunningObserverKey;
static void* const kNacreAnimRunningContext = (void*)&kNacreAnimRunningContext;

}  // namespace
}  // namespace nacre_bridge

@interface NacreAnimDelegate : NSObject <CAAnimationDelegate>
@property(nonatomic, weak) CAAnimation* origin;
@property(nonatomic) BOOL wantStart;
@property(nonatomic) BOOL wantStop;
@end

@implementation NacreAnimDelegate
- (void)animationDidStart:(CAAnimation*)anim {
  (void)anim;
  if (!self.wantStart) return;
  CAAnimation* target = self.origin;
  if (target == nil) return;
  nacre_bridge::NacreEmitEvent(target, nacre_bridge::AnimResolveAnimationClassName(target),
                               @"start");
}

- (void)animationDidStop:(CAAnimation*)anim finished:(BOOL)flag {
  (void)anim;
  if (!self.wantStop) return;
  CAAnimation* target = self.origin;
  if (target == nil) return;
  nacre_bridge::NacreEmitEventWithJSON(
      target, nacre_bridge::AnimResolveAnimationClassName(target), @"stop",
      flag ? @"true" : @"false", "CAAnimationEvent");
}
@end

@interface NacreAnimDisplayLinkTarget : NSObject
@property(nonatomic) BOOL subscribed;
- (void)tick:(CADisplayLink*)link;
@end

@implementation NacreAnimDisplayLinkTarget
- (void)tick:(CADisplayLink*)link {
  if (!self.subscribed) return;
  NSString* json = [NSString
      stringWithFormat:@"{\"timestamp\":%.17g,\"duration\":%.17g,\"targetTimestamp\":%.17g}",
                       link.timestamp, link.duration, link.targetTimestamp];
  nacre_bridge::NacreEmitEventWithJSON(link, "CADisplayLink", @"tick", json, "CADisplayLinkEvent");
}
@end

@interface NacreAnimRunningObserver : NSObject
@end

@implementation NacreAnimRunningObserver
- (void)observeValueForKeyPath:(NSString*)keyPath
                      ofObject:(id)object
                        change:(NSDictionary*)change
                       context:(void*)context {
  (void)keyPath;
  (void)change;
  if (context != nacre_bridge::kNacreAnimRunningContext) return;
  nacre_bridge::NacreEmitEvent(object, "UIViewPropertyAnimator", @"runningchange");
}
@end

namespace nacre_bridge {
namespace {

static void ArmAnimator(UIViewPropertyAnimator* animator) {
  if (objc_getAssociatedObject(animator, kNacreAnimAnimatorArmedKey) != nil) return;
  objc_setAssociatedObject(animator, kNacreAnimAnimatorArmedKey, @YES,
                           OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  __weak UIViewPropertyAnimator* weakAnim = animator;
  [animator addCompletion:^(UIViewAnimatingPosition finalPosition) {
    UIViewPropertyAnimator* strong = weakAnim;
    if (strong == nil) return;
    NSString* json =
        [NSString stringWithFormat:@"{\"position\":\"%s\"}", NameForAnimatingPosition(finalPosition)];
    NacreEmitEventWithJSON(strong, "UIViewPropertyAnimator", @"finish", json,
                           "UIViewAnimatingEvent");
    NacreEmitEvent(strong, "UIViewPropertyAnimator", @"@finished");
  }];
}

// ---- CAMediaTimingFunction ----

static void AnimMediaTimingFunction_FunctionWithName(nacre::NativeCall& call, void*) {
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  CAMediaTimingFunctionName mode = TimingFunctionNameFromName(NSStringFromUtf16(u16));
  if (mode == nil) {
    ThrowEnumError(call, "CAMediaTimingFunction.functionWithName", NamesForTimingFunctionName());
    return;
  }
  CAMediaTimingFunction* fn = [CAMediaTimingFunction functionWithName:mode];
  call.ReturnNative({NacreKeep(fn), "CAMediaTimingFunction"});
}

static void AnimMediaTimingFunction_FunctionWithControlPoints(nacre::NativeCall& call, void*) {
  double c1x = 0.0, c1y = 0.0, c2x = 0.0, c2y = 0.0;
  if (!call.AsDouble(0, "c1x", &c1x)) return;
  if (!call.AsDouble(1, "c1y", &c1y)) return;
  if (!call.AsDouble(2, "c2x", &c2x)) return;
  if (!call.AsDouble(3, "c2y", &c2y)) return;
  CAMediaTimingFunction* fn =
      [CAMediaTimingFunction functionWithControlPoints:static_cast<float>(c1x)
                                                      :static_cast<float>(c1y)
                                                      :static_cast<float>(c2x)
                                                      :static_cast<float>(c2y)];
  call.ReturnNative({NacreKeep(fn), "CAMediaTimingFunction"});
}

static void AnimMediaTimingFunction_ControlPointAtIndex(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(call.IsInstance() ? "controlPointAtIndex: invalid object"
                                          : "controlPointAtIndex: Illegal invocation");
    return;
  }
  double idx_d = 0.0;
  if (!call.AsDouble(0, "index", &idx_d)) return;
  if (std::floor(idx_d) != idx_d || idx_d < 0.0 || idx_d > 3.0) {
    call.ThrowError("RangeError",
                    "CAMediaTimingFunction.controlPointAtIndex: index must be an integer 0..3");
    return;
  }
  CAMediaTimingFunction* fn = (__bridge CAMediaTimingFunction*)raw;
  float pt[2] = {0.0f, 0.0f};
  [fn getControlPointAtIndex:static_cast<size_t>(idx_d) values:pt];
  double fields[] = {static_cast<double>(pt[0]), static_cast<double>(pt[1])};
  call.ReturnStruct("CGPoint", fields, 2);
}

// ---- CAAnimation ----

static void AnimCAAnimation_RepeatCount_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("repeatCount: Illegal invocation"); return; }
  CAAnimation* anim = (__bridge CAAnimation*)raw;
  call.ReturnNumber(static_cast<double>(anim.repeatCount));
}

static void AnimCAAnimation_RepeatCount_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("repeatCount: Illegal invocation"); return; }
  double val = 0.0;
  if (!call.AsDoubleOrInfinity(0, "repeatCount", &val)) return;
  CAAnimation* anim = (__bridge CAAnimation*)raw;
  anim.repeatCount = static_cast<float>(val);
}

static void AnimCAAnimation_RepeatDuration_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("repeatDuration: Illegal invocation"); return; }
  CAAnimation* anim = (__bridge CAAnimation*)raw;
  call.ReturnNumber(static_cast<double>(anim.repeatDuration));
}

static void AnimCAAnimation_RepeatDuration_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("repeatDuration: Illegal invocation"); return; }
  double val = 0.0;
  if (!call.AsDoubleOrInfinity(0, "repeatDuration", &val)) return;
  CAAnimation* anim = (__bridge CAAnimation*)raw;
  anim.repeatDuration = val;
}

static void AnimCAAnimation_FillMode_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("fillMode: Illegal invocation"); return; }
  CAAnimation* anim = (__bridge CAAnimation*)raw;
  NSString* name = NameForFillMode(anim.fillMode) ?: @"removed";
  call.ReturnUtf16(Utf16FromNSString(name));
}

static void AnimCAAnimation_FillMode_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("fillMode: Illegal invocation"); return; }
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  NSString* raw_name = NSStringFromUtf16(u16);
  NSString* mode = FillModeFromName(raw_name);
  if (mode == nil) {
    call.Warn("unknown enum value '" + std::string(raw_name.UTF8String ?: "") +
              "' for fillMode; expected one of " +
              std::string(NamesForFillMode().UTF8String ?: "") + ", ignored");
    return;
  }
  CAAnimation* anim = (__bridge CAAnimation*)raw;
  anim.fillMode = mode;
}

static void AnimCAAnimation_RemovedOnCompletion_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("removedOnCompletion: Illegal invocation"); return; }
  CAAnimation* anim = (__bridge CAAnimation*)raw;
  call.ReturnBool(anim.isRemovedOnCompletion);
}

static void AnimCAAnimation_RemovedOnCompletion_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("removedOnCompletion: Illegal invocation"); return; }
  bool val = true;
  if (!call.AsBool(0, &val)) return;
  CAAnimation* anim = (__bridge CAAnimation*)raw;
  anim.removedOnCompletion = val;
}

// ---- CAPropertyAnimation ----

static void AnimCAPropertyAnimation_KeyPath_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("keyPath: Illegal invocation"); return; }
  CAPropertyAnimation* anim = (__bridge CAPropertyAnimation*)raw;
  NSString* kp = anim.keyPath;
  if (kp == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnUtf16(Utf16FromNSString(kp));
}

static void AnimCAPropertyAnimation_KeyPath_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("keyPath: Illegal invocation"); return; }
  bool is_null = false;
  std::u16string u16;
  if (!call.AsUtf16OrNull(0, &is_null, &u16)) return;
  CAPropertyAnimation* anim = (__bridge CAPropertyAnimation*)raw;
  if (is_null) {
    anim.keyPath = nil;
    return;
  }
  NSString* kp = NSStringFromUtf16(u16);
  NacreAnimValueKind kind = NacreAnimValueNumber;
  if (!AnimLookupKeyPathKind(kp, &kind)) {
    call.Warn("unknown enum value '" + std::string(kp.UTF8String ?: "") +
              "' for keyPath; expected one of " +
              std::string(AnimKeyPathNamesString().UTF8String ?: "") + ", ignored");
    return;
  }
  anim.keyPath = kp;
}

// ---- CABasicAnimation ----

static void AnimCABasicAnimation_AnimationWithKeyPath(nacre::NativeCall& call, void*) {
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  NSString* kp = NSStringFromUtf16(u16);
  NacreAnimValueKind kind = NacreAnimValueNumber;
  if (!AnimLookupKeyPathKind(kp, &kind)) {
    ThrowEnumError(call, "CABasicAnimation.animationWithKeyPath", AnimKeyPathNamesString());
    return;
  }
  CABasicAnimation* anim = [CABasicAnimation animationWithKeyPath:kp];
  call.ReturnNative({NacreKeep(anim), "CABasicAnimation"});
}

static void BasicAnimProp_Get(nacre::NativeCall& call, const char* slot,
                              id (*reader)(CABasicAnimation*)) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(std::string(slot) + ": Illegal invocation");
    return;
  }
  CABasicAnimation* anim = (__bridge CABasicAnimation*)raw;
  ReturnSingleAnimValue(call, slot, reader(anim));
}

static void BasicAnimProp_Set(nacre::NativeCall& call, const char* slot,
                              void (*writer)(CABasicAnimation*, id)) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(std::string(slot) + ": Illegal invocation");
    return;
  }
  if (call.ArgCount() < 1) {
    call.ThrowTypeError(std::string(slot) + ": missing value");
    return;
  }
  CABasicAnimation* anim = (__bridge CABasicAnimation*)raw;
  nacre::JsValue arg = call.Arg(0);
  if (call.IsNullOrUndefined(0)) {
    if (call.DescribeValue(arg) == "undefined") {
      call.ThrowTypeError(std::string(slot) + ": expected a value or null, got undefined");
      return;
    }
    writer(anim, nil);
    call.Own(slot, arg);
    return;
  }
  NacreAnimValueKind kind = NacreAnimValueNumber;
  if (!AnimRequireKeyPathKind(call, anim, slot, &kind)) return;
  id val = nil;
  bool is_native_wrapper = false;
  std::string label = std::string(slot) + " (" + (anim.keyPath.UTF8String ?: "") + ")";
  if (!AnimValueFromJs(call, arg, kind, label.c_str(), &val, &is_native_wrapper)) return;
  writer(anim, val);
  if (is_native_wrapper) {
    call.Own(slot, arg);
  } else {
    call.Own(slot, nacre::JsValue{});
  }
}

static id ReadFromValue(CABasicAnimation* a) { return a.fromValue; }
static void WriteFromValue(CABasicAnimation* a, id v) { a.fromValue = v; }
static id ReadToValue(CABasicAnimation* a) { return a.toValue; }
static void WriteToValue(CABasicAnimation* a, id v) { a.toValue = v; }
static id ReadByValue(CABasicAnimation* a) { return a.byValue; }
static void WriteByValue(CABasicAnimation* a, id v) { a.byValue = v; }

static void AnimCABasicAnimation_FromValue_Get(nacre::NativeCall& c, void*) {
  BasicAnimProp_Get(c, "fromValue", ReadFromValue);
}
static void AnimCABasicAnimation_FromValue_Set(nacre::NativeCall& c, void*) {
  BasicAnimProp_Set(c, "fromValue", WriteFromValue);
}
static void AnimCABasicAnimation_ToValue_Get(nacre::NativeCall& c, void*) {
  BasicAnimProp_Get(c, "toValue", ReadToValue);
}
static void AnimCABasicAnimation_ToValue_Set(nacre::NativeCall& c, void*) {
  BasicAnimProp_Set(c, "toValue", WriteToValue);
}
static void AnimCABasicAnimation_ByValue_Get(nacre::NativeCall& c, void*) {
  BasicAnimProp_Get(c, "byValue", ReadByValue);
}
static void AnimCABasicAnimation_ByValue_Set(nacre::NativeCall& c, void*) {
  BasicAnimProp_Set(c, "byValue", WriteByValue);
}

// ---- CAKeyframeAnimation ----

static void AnimCAKeyframeAnimation_AnimationWithKeyPath(nacre::NativeCall& call, void*) {
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  NSString* kp = NSStringFromUtf16(u16);
  NacreAnimValueKind kind = NacreAnimValueNumber;
  if (!AnimLookupKeyPathKind(kp, &kind)) {
    ThrowEnumError(call, "CAKeyframeAnimation.animationWithKeyPath", AnimKeyPathNamesString());
    return;
  }
  CAKeyframeAnimation* anim = [CAKeyframeAnimation animationWithKeyPath:kp];
  call.ReturnNative({NacreKeep(anim), "CAKeyframeAnimation"});
}

static void AnimCAKeyframeAnimation_Values_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("values: Illegal invocation"); return; }
  CAKeyframeAnimation* anim = (__bridge CAKeyframeAnimation*)raw;
  NSArray* arr = anim.values;
  if (arr == nil) {
    call.ReturnNull();
    return;
  }
  if (arr.count == 0) {
    call.ReturnDoubleArray({});
    return;
  }
  bool all_numbers = true;
  bool all_colors = true;
  bool all_paths = true;
  bool all_images = true;
  for (id item in arr) {
    if (![item isKindOfClass:NSNumber.class]) all_numbers = false;
    CFTypeID tid = CFGetTypeID((__bridge CFTypeRef)item);
    if (tid != CGColorGetTypeID()) all_colors = false;
    if (tid != CGPathGetTypeID()) all_paths = false;
    if (tid != CGImageGetTypeID()) all_images = false;
  }
  if (all_numbers) {
    std::vector<double> nums;
    nums.reserve(arr.count);
    for (NSNumber* n in arr) nums.push_back(n.doubleValue);
    call.ReturnDoubleArray(nums);
    return;
  }
  if (all_colors) {
    std::vector<nacre::NativeObjectRef> refs;
    refs.reserve(arr.count);
    for (id item in arr) {
      UIColor* c = [UIColor colorWithCGColor:(__bridge CGColorRef)item];
      refs.push_back({NacreKeep(c), "UIColor"});
    }
    call.ReturnNativeArray(refs);
    return;
  }
  if (all_paths) {
    std::vector<nacre::NativeObjectRef> refs;
    refs.reserve(arr.count);
    for (id item in arr) {
      UIBezierPath* bp = [UIBezierPath bezierPathWithCGPath:(__bridge CGPathRef)item];
      refs.push_back({NacreKeep(bp), "UIBezierPath"});
    }
    call.ReturnNativeArray(refs);
    return;
  }
  if (all_images) {
    std::vector<nacre::NativeObjectRef> refs;
    refs.reserve(arr.count);
    for (id item in arr) {
      UIImage* img = [UIImage imageWithCGImage:(__bridge CGImageRef)item];
      refs.push_back({NacreKeep(img), "UIImage"});
    }
    call.ReturnNativeArray(refs);
    return;
  }
  nacre::JsValue owned_raw = call.OwnedValue("valuesRaw");
  if (call.IsObjectValue(owned_raw)) {
    call.ReturnValue(owned_raw);
    return;
  }
  call.ThrowError("Error", "CAKeyframeAnimation.values: cannot read non-owned struct/mixed array");
}

static void AnimCAKeyframeAnimation_Values_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("values: Illegal invocation"); return; }
  CAKeyframeAnimation* anim = (__bridge CAKeyframeAnimation*)raw;
  bool is_null = false;
  std::vector<nacre::JsValue> items;
  if (!call.AsJsArray(0, "CAKeyframeAnimation.values", true, &is_null, &items)) return;
  if (is_null) {
    anim.values = nil;
    call.OwnAll("values", {});
    call.Own("valuesRaw", call.Arg(0));
    return;
  }
  NSMutableArray* ns_vals = [NSMutableArray arrayWithCapacity:items.size()];
  NacreAnimValueKind kind = NacreAnimValueNumber;
  if (!AnimRequireKeyPathKind(call, anim, "values", &kind)) return;
  std::string label = std::string("CAKeyframeAnimation.values (") +
                      (anim.keyPath.UTF8String ?: "") + ")";
  std::vector<nacre::JsValue> owned_native;
  for (size_t i = 0; i < items.size(); i++) {
    id obj = nil;
    bool is_native = false;
    if (!AnimValueFromJs(call, items[i], kind, label.c_str(), &obj, &is_native)) {
      return;
    }
    [ns_vals addObject:obj];
    if (is_native) owned_native.push_back(items[i]);
  }
  anim.values = ns_vals;
  call.OwnAll("values", owned_native);
  call.Own("valuesRaw", call.Arg(0));
}

static void AnimCAKeyframeAnimation_Path_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("path: Illegal invocation"); return; }
  CAKeyframeAnimation* anim = (__bridge CAKeyframeAnimation*)raw;
  CGPathRef cg = anim.path;
  if (cg == nullptr) {
    call.ReturnNull();
    return;
  }
  nacre::JsValue owned = call.OwnedValue("path");
  void* ptr = nullptr;
  if (call.IsObjectValue(owned) &&
      call.AsNativeValue(owned, "UIBezierPath", false, nullptr, &ptr)) {
    UIBezierPath* prev = (__bridge UIBezierPath*)ptr;
    if (CGPathEqualToPath(prev.CGPath, cg)) {
      call.ReturnValue(owned);
      return;
    }
  }
  UIBezierPath* bp = [UIBezierPath bezierPathWithCGPath:cg];
  call.ReturnOwnedNative("path", {NacreKeep(bp), "UIBezierPath"});
}

static void AnimCAKeyframeAnimation_Path_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("path: Illegal invocation"); return; }
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "UIBezierPath", true, "path", &ptr)) return;
  CAKeyframeAnimation* anim = (__bridge CAKeyframeAnimation*)raw;
  anim.path = ptr ? ((__bridge UIBezierPath*)ptr).CGPath : nullptr;
  call.Own("path", call.Arg(0));
}

static void NumberArrayProp_Get(nacre::NativeCall& call, const char* name,
                                NSArray<NSNumber*>* (*reader)(CAKeyframeAnimation*)) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError(std::string(name) + ": Illegal invocation"); return; }
  CAKeyframeAnimation* anim = (__bridge CAKeyframeAnimation*)raw;
  NSArray<NSNumber*>* arr = reader(anim);
  if (arr == nil) {
    call.ReturnNull();
    return;
  }
  std::vector<double> out;
  out.reserve(arr.count);
  for (NSNumber* n in arr) out.push_back(n.doubleValue);
  call.ReturnDoubleArray(out);
}

static void NumberArrayProp_Set(nacre::NativeCall& call, const char* name,
                                void (*writer)(CAKeyframeAnimation*, NSArray<NSNumber*>*)) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError(std::string(name) + ": Illegal invocation"); return; }
  bool is_null = false;
  std::vector<double> vals;
  if (!call.AsDoubleArray(0, name, true, &is_null, &vals)) return;
  CAKeyframeAnimation* anim = (__bridge CAKeyframeAnimation*)raw;
  if (is_null) {
    writer(anim, nil);
    return;
  }
  NSMutableArray<NSNumber*>* arr = [NSMutableArray arrayWithCapacity:vals.size()];
  for (double d : vals) [arr addObject:@(d)];
  writer(anim, arr);
}

static NSArray<NSNumber*>* ReadKeyTimes(CAKeyframeAnimation* a) { return a.keyTimes; }
static void WriteKeyTimes(CAKeyframeAnimation* a, NSArray<NSNumber*>* v) { a.keyTimes = v; }
static NSArray<NSNumber*>* ReadTensionValues(CAKeyframeAnimation* a) { return a.tensionValues; }
static void WriteTensionValues(CAKeyframeAnimation* a, NSArray<NSNumber*>* v) { a.tensionValues = v; }
static NSArray<NSNumber*>* ReadContinuityValues(CAKeyframeAnimation* a) { return a.continuityValues; }
static void WriteContinuityValues(CAKeyframeAnimation* a, NSArray<NSNumber*>* v) { a.continuityValues = v; }
static NSArray<NSNumber*>* ReadBiasValues(CAKeyframeAnimation* a) { return a.biasValues; }
static void WriteBiasValues(CAKeyframeAnimation* a, NSArray<NSNumber*>* v) { a.biasValues = v; }

static void AnimCAKeyframeAnimation_KeyTimes_Get(nacre::NativeCall& c, void*) {
  NumberArrayProp_Get(c, "keyTimes", ReadKeyTimes);
}
static void AnimCAKeyframeAnimation_KeyTimes_Set(nacre::NativeCall& c, void*) {
  NumberArrayProp_Set(c, "keyTimes", WriteKeyTimes);
}
static void AnimCAKeyframeAnimation_TensionValues_Get(nacre::NativeCall& c, void*) {
  NumberArrayProp_Get(c, "tensionValues", ReadTensionValues);
}
static void AnimCAKeyframeAnimation_TensionValues_Set(nacre::NativeCall& c, void*) {
  NumberArrayProp_Set(c, "tensionValues", WriteTensionValues);
}
static void AnimCAKeyframeAnimation_ContinuityValues_Get(nacre::NativeCall& c, void*) {
  NumberArrayProp_Get(c, "continuityValues", ReadContinuityValues);
}
static void AnimCAKeyframeAnimation_ContinuityValues_Set(nacre::NativeCall& c, void*) {
  NumberArrayProp_Set(c, "continuityValues", WriteContinuityValues);
}
static void AnimCAKeyframeAnimation_BiasValues_Get(nacre::NativeCall& c, void*) {
  NumberArrayProp_Get(c, "biasValues", ReadBiasValues);
}
static void AnimCAKeyframeAnimation_BiasValues_Set(nacre::NativeCall& c, void*) {
  NumberArrayProp_Set(c, "biasValues", WriteBiasValues);
}

static void AnimCAKeyframeAnimation_TimingFunctions_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("timingFunctions: Illegal invocation"); return; }
  CAKeyframeAnimation* anim = (__bridge CAKeyframeAnimation*)raw;
  NSArray<CAMediaTimingFunction*>* fns = anim.timingFunctions;
  if (fns == nil) {
    call.ReturnNull();
    return;
  }
  std::vector<nacre::NativeObjectRef> refs;
  refs.reserve(fns.count);
  for (CAMediaTimingFunction* fn in fns) {
    refs.push_back({NacreKeep(fn), "CAMediaTimingFunction"});
  }
  call.ReturnNativeArray(refs);
}

static void AnimCAKeyframeAnimation_TimingFunctions_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("timingFunctions: Illegal invocation"); return; }
  bool is_null = false;
  std::vector<nacre::JsValue> items;
  if (!call.AsJsArray(0, "CAKeyframeAnimation.timingFunctions", true, &is_null, &items)) return;
  CAKeyframeAnimation* anim = (__bridge CAKeyframeAnimation*)raw;
  if (is_null) {
    anim.timingFunctions = nil;
    call.OwnAll("timingFunctions", {});
    return;
  }
  NSMutableArray<CAMediaTimingFunction*>* arr = [NSMutableArray arrayWithCapacity:items.size()];
  for (size_t i = 0; i < items.size(); i++) {
    void* ptr = nullptr;
    if (!call.AsNativeValue(items[i], "CAMediaTimingFunction", false,
                            "CAKeyframeAnimation.timingFunctions", &ptr)) {
      return;
    }
    [arr addObject:(__bridge CAMediaTimingFunction*)ptr];
  }
  anim.timingFunctions = arr;
  call.OwnAll("timingFunctions", items);
}

static void AnimCAKeyframeAnimation_CalculationMode_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("calculationMode: Illegal invocation"); return; }
  CAKeyframeAnimation* anim = (__bridge CAKeyframeAnimation*)raw;
  NSString* name = NameForCalculationMode(anim.calculationMode) ?: @"linear";
  call.ReturnUtf16(Utf16FromNSString(name));
}

static void AnimCAKeyframeAnimation_CalculationMode_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("calculationMode: Illegal invocation"); return; }
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  NSString* raw_name = NSStringFromUtf16(u16);
  NSString* mode = CalculationModeFromName(raw_name);
  if (mode == nil) {
    call.Warn("unknown enum value '" + std::string(raw_name.UTF8String ?: "") +
              "' for calculationMode; expected one of " +
              std::string(NamesForCalculationMode().UTF8String ?: "") + ", ignored");
    return;
  }
  CAKeyframeAnimation* anim = (__bridge CAKeyframeAnimation*)raw;
  anim.calculationMode = mode;
}

static void AnimCAKeyframeAnimation_RotationMode_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("rotationMode: Illegal invocation"); return; }
  CAKeyframeAnimation* anim = (__bridge CAKeyframeAnimation*)raw;
  NSString* rm = anim.rotationMode;
  if (rm == nil) {
    call.ReturnNull();
    return;
  }
  NSString* name = NameForRotationMode(rm);
  if (name == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnUtf16(Utf16FromNSString(name));
}

static void AnimCAKeyframeAnimation_RotationMode_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("rotationMode: Illegal invocation"); return; }
  bool is_null = false;
  std::u16string u16;
  if (!call.AsUtf16OrNull(0, &is_null, &u16)) return;
  CAKeyframeAnimation* anim = (__bridge CAKeyframeAnimation*)raw;
  if (is_null) {
    anim.rotationMode = nil;
    return;
  }
  NSString* raw_name = NSStringFromUtf16(u16);
  NSString* mode = RotationModeFromName(raw_name);
  if (mode == nil) {
    call.Warn("unknown enum value '" + std::string(raw_name.UTF8String ?: "") +
              "' for rotationMode; expected one of " +
              std::string(NamesForRotationMode().UTF8String ?: "") + ", ignored");
    return;
  }
  anim.rotationMode = mode;
}

// ---- CASpringAnimation ----

static void AnimCASpringAnimation_AnimationWithKeyPath(nacre::NativeCall& call, void*) {
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  NSString* kp = NSStringFromUtf16(u16);
  NacreAnimValueKind kind = NacreAnimValueNumber;
  if (!AnimLookupKeyPathKind(kp, &kind)) {
    ThrowEnumError(call, "CASpringAnimation.animationWithKeyPath", AnimKeyPathNamesString());
    return;
  }
  CASpringAnimation* anim = [CASpringAnimation animationWithKeyPath:kp];
  call.ReturnNative({NacreKeep(anim), "CASpringAnimation"});
}

// ---- CAAnimationGroup ----

static void AnimCAAnimationGroup_Animations_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("animations: Illegal invocation"); return; }
  CAAnimationGroup* group = (__bridge CAAnimationGroup*)raw;
  NSArray<CAAnimation*>* arr = group.animations;
  if (arr == nil) {
    call.ReturnNull();
    return;
  }
  std::vector<nacre::NativeObjectRef> refs;
  refs.reserve(arr.count);
  for (CAAnimation* a in arr) {
    refs.push_back({NacreKeep(a), AnimResolveAnimationClassName(a)});
  }
  call.ReturnNativeArray(refs);
}

static void AnimCAAnimationGroup_Animations_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("animations: Illegal invocation"); return; }
  bool is_null = false;
  std::vector<nacre::JsValue> items;
  if (!call.AsJsArray(0, "CAAnimationGroup.animations", true, &is_null, &items)) return;
  CAAnimationGroup* group = (__bridge CAAnimationGroup*)raw;
  if (is_null) {
    group.animations = nil;
    call.OwnAll("animations", {});
    return;
  }
  NSMutableArray<CAAnimation*>* arr = [NSMutableArray arrayWithCapacity:items.size()];
  for (size_t i = 0; i < items.size(); i++) {
    void* ptr = nullptr;
    if (!call.AsNativeValue(items[i], "CAAnimation", false, "CAAnimationGroup.animations", &ptr)) {
      return;
    }
    [arr addObject:(__bridge CAAnimation*)ptr];
  }
  group.animations = arr;
  call.OwnAll("animations", items);
}

// ---- CADisplayLink ----

static NSRunLoopMode ParseRunLoopModeArg(nacre::NativeCall& call, const char* what) {
  if (call.ArgCount() < 2 || call.IsNullOrUndefined(1)) {
    if (call.ArgCount() >= 2 && call.DescribeValue(call.Arg(1)) == "null") {
      call.ThrowTypeError(std::string(what) + ": options must be an object");
      return nil;
    }
    return NSDefaultRunLoopMode;
  }
  nacre::JsValue opts = call.Arg(1);
  if (!call.IsObjectValue(opts)) {
    call.ThrowTypeError(std::string(what) + ": options must be an object");
    return nil;
  }
  bool has_mode = false;
  std::string mode_name;
  if (!ReadStringFieldOpt(call, opts, "forMode", &has_mode, &mode_name)) return nil;
  if (!has_mode) return NSDefaultRunLoopMode;
  NSRunLoopMode mode = RunLoopModeFromName([NSString stringWithUTF8String:mode_name.c_str()]);
  if (mode == nil) {
    ThrowEnumError(call, what, NamesForRunLoopMode());
    return nil;
  }
  return mode;
}

static const void* kNacreDisplayLinkRunLoopsKey = &kNacreDisplayLinkRunLoopsKey;

static const char* RunLoopDisplayLinksGroup(NSRunLoopMode mode) {
  if ([mode isEqualToString:NSRunLoopCommonModes]) return "displayLinks:common";
  if ([mode isEqualToString:UITrackingRunLoopMode]) return "displayLinks:tracking";
  return "displayLinks:default";
}

static void RememberDisplayLinkRunLoop(CADisplayLink* link, NSRunLoop* runLoop) {
  NSHashTable* table = objc_getAssociatedObject(link, kNacreDisplayLinkRunLoopsKey);
  if (table == nil) {
    table = [NSHashTable weakObjectsHashTable];
    objc_setAssociatedObject(link, kNacreDisplayLinkRunLoopsKey, table,
                             OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  }
  [table addObject:runLoop];
}

static void ReleaseDisplayLinkFromRunLoops(nacre::NativeCall& call, CADisplayLink* link) {
  NSHashTable* table = objc_getAssociatedObject(link, kNacreDisplayLinkRunLoopsKey);
  if (table == nil) return;
  for (NSRunLoop* runLoop in table.allObjects) {
    nacre::JsValue owner = call.WrapObject({NacreKeep(runLoop), "NSRunLoop"});
    call.DisownOn(owner, "displayLinks:default", call.Self());
    call.DisownOn(owner, "displayLinks:common", call.Self());
    call.DisownOn(owner, "displayLinks:tracking", call.Self());
  }
  [table removeAllObjects];
}

static void AnimCADisplayLink_AddToRunLoop(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("addToRunLoop: Illegal invocation"); return; }
  void* rl_ptr = nullptr;
  if (!call.AsNative(0, "NSRunLoop", false, "CADisplayLink.addToRunLoop: runLoop", &rl_ptr)) {
    return;
  }
  NSRunLoopMode mode = ParseRunLoopModeArg(call, "CADisplayLink.addToRunLoop");
  if (mode == nil) return;
  CADisplayLink* link = (__bridge CADisplayLink*)raw;
  NSRunLoop* rl = (__bridge NSRunLoop*)rl_ptr;
  [link addToRunLoop:rl forMode:mode];
  RememberDisplayLinkRunLoop(link, rl);
  call.OwnOneOn(call.Arg(0), RunLoopDisplayLinksGroup(mode), call.Self());
  call.ReturnUndefined();
}

static void AnimCADisplayLink_RemoveFromRunLoop(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("removeFromRunLoop: Illegal invocation"); return; }
  void* rl_ptr = nullptr;
  if (!call.AsNative(0, "NSRunLoop", false, "CADisplayLink.removeFromRunLoop: runLoop", &rl_ptr)) {
    return;
  }
  NSRunLoopMode mode = ParseRunLoopModeArg(call, "CADisplayLink.removeFromRunLoop");
  if (mode == nil) return;
  CADisplayLink* link = (__bridge CADisplayLink*)raw;
  [link removeFromRunLoop:(__bridge NSRunLoop*)rl_ptr forMode:mode];
  call.DisownOn(call.Arg(0), RunLoopDisplayLinksGroup(mode), call.Self());
  call.ReturnUndefined();
}

static void AnimCADisplayLink_Invalidate(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(call.IsInstance()
                            ? "invalidate: this object is not connected to a scene yet"
                            : "invalidate: Illegal invocation");
    return;
  }
  CADisplayLink* link = (__bridge CADisplayLink*)raw;
  [link invalidate];
  ReleaseDisplayLinkFromRunLoops(call, link);
  call.ReturnUndefined();
}

// ---- UICubicTimingParameters & UISpringTimingParameters ----

static void AnimTimingProvider_TimingCurveType_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("timingCurveType: Illegal invocation"); return; }
  id<UITimingCurveProvider> p = (__bridge id<UITimingCurveProvider>)raw;
  call.ReturnString(NameForTimingCurveType(p.timingCurveType));
}

static void AnimTimingProvider_CubicTimingParameters_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("cubicTimingParameters: Illegal invocation"); return; }
  id<UITimingCurveProvider> p = (__bridge id<UITimingCurveProvider>)raw;
  UICubicTimingParameters* c = p.cubicTimingParameters;
  if (c == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnNative({NacreKeep(c), "UICubicTimingParameters"});
}

static void AnimTimingProvider_SpringTimingParameters_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("springTimingParameters: Illegal invocation"); return; }
  id<UITimingCurveProvider> p = (__bridge id<UITimingCurveProvider>)raw;
  UISpringTimingParameters* s = p.springTimingParameters;
  if (s == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnNative({NacreKeep(s), "UISpringTimingParameters"});
}

static void AnimUICubicTimingParameters_AnimationCurve_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("animationCurve: Illegal invocation"); return; }
  UICubicTimingParameters* p = (__bridge UICubicTimingParameters*)raw;
  if (p.timingCurveType != UITimingCurveTypeBuiltin) {
    call.ReturnNull();
    return;
  }
  const char* name = NameForViewAnimationCurve(p.animationCurve);
  if (name == nullptr) {
    call.ReturnNull();
    return;
  }
  call.ReturnString(name);
}

static void AnimUISpringTimingParameters_InitialVelocity_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("initialVelocity: Illegal invocation"); return; }
  UISpringTimingParameters* p = (__bridge UISpringTimingParameters*)raw;
  CGVector v = p.initialVelocity;
  double fields[2] = {v.dx, v.dy};
  call.ReturnStruct("CGVector", fields, 2);
}

// ---- UIViewPropertyAnimator ----

static void AnimUIViewPropertyAnimator_TimingParameters_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("timingParameters: Illegal invocation"); return; }
  UIViewPropertyAnimator* a = (__bridge UIViewPropertyAnimator*)raw;
  id<UITimingCurveProvider> tp = a.timingParameters;
  if (tp == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnOwnedNative("timingParameters", {NacreKeep(tp), AnimTimingCurveProviderClassName(tp)});
}

static void AnimUIViewPropertyAnimator_UserInteractionEnabled_Get(nacre::NativeCall& call,
                                                                    void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("isUserInteractionEnabled: Illegal invocation"); return; }
  UIViewPropertyAnimator* a = (__bridge UIViewPropertyAnimator*)raw;
  call.ReturnBool(a.isUserInteractionEnabled);
}

static void AnimUIViewPropertyAnimator_UserInteractionEnabled_Set(nacre::NativeCall& call,
                                                                    void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("isUserInteractionEnabled: Illegal invocation"); return; }
  bool v = false;
  if (!call.AsBool(0, &v)) return;
  UIViewPropertyAnimator* a = (__bridge UIViewPropertyAnimator*)raw;
  if (a.state != UIViewAnimatingStateInactive) {
    call.ThrowError("InvalidStateError",
                    "UIViewPropertyAnimator.isUserInteractionEnabled can only be changed while "
                    "state is inactive");
    return;
  }
  a.userInteractionEnabled = v;
}

static void AnimUIViewPropertyAnimator_Interruptible_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("isInterruptible: Illegal invocation"); return; }
  UIViewPropertyAnimator* a = (__bridge UIViewPropertyAnimator*)raw;
  call.ReturnBool(a.isInterruptible);
}

static void AnimUIViewPropertyAnimator_Interruptible_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("isInterruptible: Illegal invocation"); return; }
  bool v = false;
  if (!call.AsBool(0, &v)) return;
  UIViewPropertyAnimator* a = (__bridge UIViewPropertyAnimator*)raw;
  if (a.state != UIViewAnimatingStateInactive) {
    call.ThrowError("InvalidStateError",
                    "UIViewPropertyAnimator.isInterruptible can only be changed while state is "
                    "inactive");
    return;
  }
  a.interruptible = v;
}

static void AnimUIViewPropertyAnimator_State_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("state: Illegal invocation"); return; }
  UIViewPropertyAnimator* a = (__bridge UIViewPropertyAnimator*)raw;
  call.ReturnString(NameForAnimatingState(a.state));
}

static void AnimUIViewPropertyAnimator_IsRunning_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("isRunning: Illegal invocation"); return; }
  UIViewPropertyAnimator* a = (__bridge UIViewPropertyAnimator*)raw;
  call.ReturnBool(a.isRunning);
}

static void AnimUIViewPropertyAnimator_IsReversed_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("isReversed: Illegal invocation"); return; }
  UIViewPropertyAnimator* a = (__bridge UIViewPropertyAnimator*)raw;
  call.ReturnBool(a.isReversed);
}

static void AnimUIViewPropertyAnimator_IsReversed_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("isReversed: Illegal invocation"); return; }
  bool v = false;
  if (!call.AsBool(0, &v)) return;
  UIViewPropertyAnimator* a = (__bridge UIViewPropertyAnimator*)raw;
  if (a.state == UIViewAnimatingStateStopped ||
      (a.state == UIViewAnimatingStateActive && !a.isInterruptible)) {
    call.ThrowError("InvalidStateError",
                    "UIViewPropertyAnimator.isReversed cannot be changed in this state");
    return;
  }
  @try {
    a.reversed = v;
  } @catch (NSException* ex) {
    call.ThrowError("InvalidStateError", ex.reason.UTF8String ?: "Cannot set isReversed");
  }
}

static void AnimUIViewPropertyAnimator_FractionComplete_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("fractionComplete: Illegal invocation"); return; }
  UIViewPropertyAnimator* a = (__bridge UIViewPropertyAnimator*)raw;
  call.ReturnNumber(static_cast<double>(a.fractionComplete));
}

static void AnimUIViewPropertyAnimator_FractionComplete_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("fractionComplete: Illegal invocation"); return; }
  double v = 0.0;
  if (!call.AsDouble(0, "fractionComplete", &v)) return;
  UIViewPropertyAnimator* a = (__bridge UIViewPropertyAnimator*)raw;
  if (a.state == UIViewAnimatingStateStopped) {
    call.ThrowError("InvalidStateError",
                    "UIViewPropertyAnimator.fractionComplete cannot be changed after stop");
    return;
  }
  ArmAnimator(a);
  @try {
    a.fractionComplete = v;
  } @catch (NSException* ex) {
    call.ThrowError("InvalidStateError", ex.reason.UTF8String ?: "Cannot set fractionComplete");
  }
}

static void AnimUIViewPropertyAnimator_StartAnimation(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("startAnimation: Illegal invocation"); return; }
  UIViewPropertyAnimator* a = (__bridge UIViewPropertyAnimator*)raw;
  if (a.state == UIViewAnimatingStateStopped) {
    call.ThrowError("InvalidStateError",
                    "UIViewPropertyAnimator.startAnimation cannot be called when stopped");
    return;
  }
  bool has_delay = false;
  double delay = 0.0;
  if (call.ArgCount() >= 1 && !call.IsNullOrUndefined(0)) {
    nacre::JsValue opts = call.Arg(0);
    if (!call.IsObjectValue(opts)) {
      call.ThrowTypeError("UIViewPropertyAnimator.startAnimation: options must be an object");
      return;
    }
    if (HasDefinedField(call, opts, "afterDelay")) {
      if (!call.ReadDoubleField(opts, "afterDelay", "startAnimation afterDelay", &delay)) return;
      if (delay < 0.0) {
        call.ThrowError("RangeError",
                        "UIViewPropertyAnimator.startAnimation: afterDelay must be >= 0");
        return;
      }
      has_delay = true;
    }
  } else if (call.ArgCount() >= 1 && call.DescribeValue(call.Arg(0)) == "null") {
    call.ThrowTypeError("UIViewPropertyAnimator.startAnimation: options must be an object");
    return;
  }
  ArmAnimator(a);
  @try {
    if (has_delay) {
      [a startAnimationAfterDelay:delay];
    } else {
      [a startAnimation];
    }
  } @catch (NSException* ex) {
    call.ThrowError("InvalidStateError", ex.reason.UTF8String ?: "startAnimation failed");
    return;
  }
  call.ReturnUndefined();
}

static void AnimUIViewPropertyAnimator_StartAnimationAfterDelay(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("startAnimationAfterDelay: Illegal invocation"); return; }
  double delay = 0.0;
  if (!call.AsDouble(0, "delay", &delay)) return;
  if (delay < 0.0) {
    call.ThrowError("RangeError",
                    "UIViewPropertyAnimator.startAnimationAfterDelay: delay must be >= 0");
    return;
  }
  UIViewPropertyAnimator* a = (__bridge UIViewPropertyAnimator*)raw;
  if (a.state == UIViewAnimatingStateStopped) {
    call.ThrowError(
        "InvalidStateError",
        "UIViewPropertyAnimator.startAnimationAfterDelay cannot be called when stopped");
    return;
  }
  ArmAnimator(a);
  @try {
    [a startAnimationAfterDelay:delay];
  } @catch (NSException* ex) {
    call.ThrowError("InvalidStateError",
                    ex.reason.UTF8String ?: "startAnimationAfterDelay failed");
    return;
  }
  call.ReturnUndefined();
}

static void AnimUIViewPropertyAnimator_PauseAnimation(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("pauseAnimation: Illegal invocation"); return; }
  UIViewPropertyAnimator* a = (__bridge UIViewPropertyAnimator*)raw;
  if (a.state == UIViewAnimatingStateStopped ||
      (a.state == UIViewAnimatingStateActive && !a.isInterruptible)) {
    call.ThrowError("InvalidStateError",
                    "UIViewPropertyAnimator.pauseAnimation cannot be called in this state");
    return;
  }
  ArmAnimator(a);
  @try {
    [a pauseAnimation];
  } @catch (NSException* ex) {
    call.ThrowError("InvalidStateError", ex.reason.UTF8String ?: "pauseAnimation failed");
    return;
  }
  call.ReturnUndefined();
}

static void AnimUIViewPropertyAnimator_StopAnimation(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("stopAnimation: Illegal invocation"); return; }
  bool without_finishing = false;
  if (!call.AsBool(0, &without_finishing)) return;
  UIViewPropertyAnimator* a = (__bridge UIViewPropertyAnimator*)raw;
  if (a.state == UIViewAnimatingStateStopped) {
    call.ThrowError("InvalidStateError",
                    "UIViewPropertyAnimator.stopAnimation cannot be called when already stopped");
    return;
  }
  ArmAnimator(a);
  @try {
    [a stopAnimation:without_finishing];
  } @catch (NSException* ex) {
    call.ThrowError("InvalidStateError", ex.reason.UTF8String ?: "stopAnimation failed");
    return;
  }
  call.ReturnUndefined();
}

static void AnimUIViewPropertyAnimator_FinishAnimationAtPosition(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("finishAnimationAtPosition: Illegal invocation"); return; }
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  NSString* ns = NSStringFromUtf16(u16);
  UIViewAnimatingPosition pos = UIViewAnimatingPositionEnd;
  if (!AnimatingPositionFromName(ns.UTF8String ? ns.UTF8String : "", &pos)) {
    call.ThrowTypeError(
        "UIViewPropertyAnimator.finishAnimationAtPosition: expected 'end', 'start', or 'current'");
    return;
  }
  UIViewPropertyAnimator* a = (__bridge UIViewPropertyAnimator*)raw;
  if (a.state != UIViewAnimatingStateStopped) {
    call.ThrowError("InvalidStateError",
                    "UIViewPropertyAnimator.finishAnimationAtPosition requires stopped state");
    return;
  }
  @try {
    [a finishAnimationAtPosition:pos];
  } @catch (NSException* ex) {
    call.ThrowError("InvalidStateError",
                    ex.reason.UTF8String ?: "finishAnimationAtPosition failed");
    return;
  }
  call.ReturnUndefined();
}

static void AnimUIViewPropertyAnimator_AddAnimations(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("addAnimations: Illegal invocation"); return; }
  UIViewPropertyAnimator* a = (__bridge UIViewPropertyAnimator*)raw;
  if (a.state == UIViewAnimatingStateStopped) {
    call.ThrowError("InvalidStateError",
                    "UIViewPropertyAnimator.addAnimations cannot be called when stopped");
    return;
  }
  // Supports native batching via optional { delayFactor?: number, tag?: number } (paired with the
  // @animate sync dispatch in 50-property-animator.js) or direct numeric blockId/delayFactor.
  double delay_factor = 0.0;
  bool has_delay = false;
  int64_t tag = -1;
  if (call.ArgCount() >= 1 && !call.IsNullOrUndefined(0)) {
    nacre::JsValue arg0 = call.Arg(0);
    if (call.IsNumberValue(arg0)) {
      if (!call.AsDouble(0, "delayFactor", &delay_factor)) return;
      has_delay = true;
    } else if (call.IsObjectValue(arg0)) {
      if (HasDefinedField(call, arg0, "delayFactor")) {
        if (!call.ReadDoubleField(arg0, "delayFactor", "addAnimations delayFactor",
                                  &delay_factor)) {
          return;
        }
        has_delay = true;
      }
      if (HasDefinedField(call, arg0, "tag")) {
        double tag_d = 0.0;
        if (!call.ReadDoubleField(arg0, "tag", "addAnimations tag", &tag_d)) return;
        tag = static_cast<int64_t>(tag_d);
      }
    } else {
      call.ThrowTypeError(
          "UIViewPropertyAnimator.addAnimations: expected options or animation callback");
      return;
    }
  }
  if (has_delay && (delay_factor < 0.0 || delay_factor > 1.0)) {
    call.ThrowError("RangeError",
                    "UIViewPropertyAnimator.addAnimations: delayFactor must be in [0, 1]");
    return;
  }
  ArmAnimator(a);
  __weak UIViewPropertyAnimator* weakAnim = a;
  NSString* json = tag >= 0 ? [NSString stringWithFormat:@"{\"tag\":%lld}", tag] : nil;
  void (^block)(void) = ^{
    UIViewPropertyAnimator* strong = weakAnim;
    if (strong != nil) {
      NacreEmitEventSync(strong, "UIViewPropertyAnimator", @"@animate", json, nullptr);
    }
  };
  @try {
    if (has_delay) {
      [a addAnimations:block delayFactor:delay_factor];
    } else {
      [a addAnimations:block];
    }
  } @catch (NSException* ex) {
    call.ThrowError("InvalidStateError", ex.reason.UTF8String ?: "addAnimations failed");
    return;
  }
  call.ReturnUndefined();
}

static void AnimUIViewPropertyAnimator_ContinueAnimation(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError("continueAnimationWithTimingParameters: Illegal invocation");
    return;
  }
  void* tp_ptr = nullptr;
  if (!call.AsNative(0, "NSObject", true,
                     "UIViewPropertyAnimator.continueAnimationWithTimingParameters: "
                     "timingParameters",
                     &tp_ptr)) {
    return;
  }
  id<UITimingCurveProvider> tp = nil;
  if (tp_ptr != nullptr) {
    id obj = (__bridge id)tp_ptr;
    if (![obj conformsToProtocol:@protocol(UITimingCurveProvider)]) {
      call.ThrowTypeError(
          "UIViewPropertyAnimator.continueAnimationWithTimingParameters: timingParameters must be "
          "a UICubicTimingParameters or UISpringTimingParameters");
      return;
    }
    tp = obj;
  }
  double duration_factor = 1.0;
  if (call.ArgCount() < 2 || !call.IsObjectValue(call.Arg(1)) ||
      !HasDefinedField(call, call.Arg(1), "durationFactor")) {
    call.ThrowTypeError(
        "UIViewPropertyAnimator.continueAnimationWithTimingParameters needs { durationFactor }");
    return;
  }
  {
    nacre::JsValue opts = call.Arg(1);
    if (!call.ReadDoubleField(opts, "durationFactor", "continueAnimation durationFactor",
                              &duration_factor)) {
      return;
    }
    if (duration_factor < 0.0) {
      call.ThrowError("RangeError",
                      "UIViewPropertyAnimator.continueAnimationWithTimingParameters: "
                      "durationFactor must be >= 0");
      return;
    }
  }

  UIViewPropertyAnimator* a = (__bridge UIViewPropertyAnimator*)raw;
  if (a.state != UIViewAnimatingStateActive) {
    call.ThrowError("InvalidStateError",
                    "UIViewPropertyAnimator.continueAnimationWithTimingParameters requires active "
                    "state");
    return;
  }
  ArmAnimator(a);
  @try {
    [a continueAnimationWithTimingParameters:tp durationFactor:duration_factor];
  } @catch (NSException* ex) {
    call.ThrowError("InvalidStateError",
                    ex.reason.UTF8String ?: "continueAnimationWithTimingParameters failed");
    return;
  }
  call.ReturnUndefined();
}

static void AnimUIViewPropertyAnimator_RunningPropertyAnimator(nacre::NativeCall& call, void*) {
  double duration = 0.0;
  if (!call.AsDouble(0, "duration", &duration)) return;
  if (duration < 0.0) {
    call.ThrowError("RangeError",
                    "UIViewPropertyAnimator.runningPropertyAnimatorWithDuration: duration must be "
                    ">= 0");
    return;
  }
  if (call.ArgCount() < 2 || !call.IsObjectValue(call.Arg(1))) {
    call.ThrowTypeError(
        "UIViewPropertyAnimator.runningPropertyAnimatorWithDuration: options must be an object");
    return;
  }
  nacre::JsValue opts = call.Arg(1);

  nacre::JsValue anim_val = call.Field(opts, "animations");
  if (!call.IsNumberValue(anim_val)) {
    call.ThrowTypeError(
        "UIViewPropertyAnimator.runningPropertyAnimatorWithDuration: animations must be a "
        "function");
    return;
  }
  double anim_block_d = 0.0;
  if (!call.AsDoubleValue(anim_val, "animations", &anim_block_d)) return;
  NSInteger anim_block = static_cast<NSInteger>(anim_block_d);

  double delay = 0.0;
  if (HasDefinedField(call, opts, "delay")) {
    if (!call.ReadDoubleField(opts, "delay", "delay", &delay)) return;
    if (delay < 0.0) {
      call.ThrowError("RangeError",
                      "UIViewPropertyAnimator.runningPropertyAnimatorWithDuration: delay must be "
                      ">= 0");
      return;
    }
  }

  UIViewAnimationOptions anim_opts = 0;
  if (HasDefinedField(call, opts, "options")) {
    std::vector<std::string> opt_names;
    if (!call.ReadStringArrayField(opts, "options", "options", &opt_names)) return;
    for (const std::string& name : opt_names) {
      UIViewAnimationOptions bit = 0;
      if (!ViewAnimationOptionFromName(name, &bit)) {
        call.ThrowTypeError(
            "UIViewPropertyAnimator.runningPropertyAnimatorWithDuration: invalid "
            "UIViewAnimationOptions value \"" +
            name +
            "\"; expected one of: layoutSubviews, allowUserInteraction, beginFromCurrentState, "
            "repeat, autoreverse, overrideInheritedDuration, overrideInheritedCurve, "
            "allowAnimatedContent, overrideInheritedOptions, curveEaseInOut, curveEaseIn, "
            "curveEaseOut, curveLinear");
        return;
      }
      anim_opts |= bit;
    }
  }

  bool has_completion = false;
  NSInteger completion_block = 0;
  if (HasDefinedField(call, opts, "completion")) {
    double comp_d = 0.0;
    if (!call.ReadDoubleField(opts, "completion", "completion", &comp_d)) return;
    completion_block = static_cast<NSInteger>(comp_d);
    has_completion = true;
  }

  UIViewPropertyAnimator* animator = [UIViewPropertyAnimator
      runningPropertyAnimatorWithDuration:duration
                                    delay:delay
                                  options:anim_opts
                               animations:^{
                                 NacreCallBlock(anim_block, @"[]");
                               }
                               completion:^(UIViewAnimatingPosition finalPosition) {
                                 if (has_completion) {
                                   NSString* arg = [NSString
                                       stringWithFormat:@"[\"%s\"]",
                                                        NameForAnimatingPosition(finalPosition)];
                                   NacreCallBlockLater(completion_block, arg);
                                 }
                               }];
  ArmAnimator(animator);
  call.ReturnNative({NacreKeep(animator), "UIViewPropertyAnimator"});
}

// ---- NacreDomain event subscription ----

static NacreSubscribed AnimSetSubscription(id object, NSString* type, BOOL on,
                                           std::string* error) {
  (void)error;
  if ([object isKindOfClass:CAAnimation.class]) {
    BOOL is_start = [type isEqualToString:@"start"];
    BOOL is_stop = [type isEqualToString:@"stop"];
    if (!is_start && !is_stop) return NacreSubscribed::UnknownEvent;

    CAAnimation* anim = (CAAnimation*)object;
    NacreAnimDelegate* delegate = objc_getAssociatedObject(anim, kNacreAnimDelegateKey);
    if (delegate == nil) {
      if (!on) return true;
      delegate = [[NacreAnimDelegate alloc] init];
      delegate.origin = anim;
      objc_setAssociatedObject(anim, kNacreAnimDelegateKey, delegate,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
      anim.delegate = delegate;
    }
    if (is_start) delegate.wantStart = on;
    if (is_stop) delegate.wantStop = on;
    return true;
  }

  if ([object isKindOfClass:CADisplayLink.class]) {
    if (![type isEqualToString:@"tick"]) return NacreSubscribed::UnknownEvent;
    CADisplayLink* link = (CADisplayLink*)object;
    NacreAnimDisplayLinkTarget* target =
        objc_getAssociatedObject(link, kNacreAnimDisplayLinkTargetKey);
    if (target != nil) {
      target.subscribed = on;
    }
    return true;
  }

  if ([object isKindOfClass:UIViewPropertyAnimator.class]) {
    if ([type isEqualToString:@"finish"]) return true;
    if (![type isEqualToString:@"runningchange"]) return NacreSubscribed::UnknownEvent;

    UIViewPropertyAnimator* animator = (UIViewPropertyAnimator*)object;
    static dispatch_once_t deallocOnce;
    dispatch_once(&deallocOnce, ^{
      Method m = class_getInstanceMethod(UIViewPropertyAnimator.class, sel_registerName("dealloc"));
      if (!m) return;
      __block IMP orig = NULL;
      IMP hooked = imp_implementationWithBlock(^(__unsafe_unretained id selfObj) {
        id obs = objc_getAssociatedObject(selfObj, kNacreAnimRunningObserverKey);
        if (obs != nil) {
          [selfObj removeObserver:obs
                       forKeyPath:@"running"
                          context:kNacreAnimRunningContext];
          objc_setAssociatedObject(selfObj, kNacreAnimRunningObserverKey, nil,
                                   OBJC_ASSOCIATION_RETAIN_NONATOMIC);
        }
        if (orig) ((void (*)(id, SEL))orig)(selfObj, sel_registerName("dealloc"));
      });
      orig = method_setImplementation(m, hooked);
    });
    NacreAnimRunningObserver* observer =
        objc_getAssociatedObject(animator, kNacreAnimRunningObserverKey);
    if (on && observer == nil) {
      observer = [[NacreAnimRunningObserver alloc] init];
      objc_setAssociatedObject(animator, kNacreAnimRunningObserverKey, observer,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
      [animator addObserver:observer
                 forKeyPath:@"running"
                    options:0
                    context:kNacreAnimRunningContext];
    } else if (!on && observer != nil) {
      [animator removeObserver:observer
                    forKeyPath:@"running"
                       context:kNacreAnimRunningContext];
      objc_setAssociatedObject(animator, kNacreAnimRunningObserverKey, nil,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
    return true;
  }

  return false;
}

}  // namespace

// ---- Custom constructors referenced by NacreAnimGen.mm ----

void NacreAnim_CADisplayLink_Ctor(nacre::NativeCall& call, void*) {
  NacreAnimDisplayLinkTarget* target = [[NacreAnimDisplayLinkTarget alloc] init];
  CADisplayLink* link = [CADisplayLink displayLinkWithTarget:target selector:@selector(tick:)];
  objc_setAssociatedObject(link, kNacreAnimDisplayLinkTargetKey, target,
                           OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  call.BindSelf({NacreKeep(link), "CADisplayLink"});
}

void NacreAnim_UICubicTimingParameters_Ctor(nacre::NativeCall& call, void*) {
  if (call.ArgCount() == 0 || call.DescribeValue(call.Arg(0)) == "undefined") {
    UICubicTimingParameters* obj = [[UICubicTimingParameters alloc] init];
    call.BindSelf({NacreKeep(obj), "UICubicTimingParameters"});
    return;
  }
  nacre::JsValue opts = call.Arg(0);
  if (!call.IsObjectValue(opts)) {
    call.ThrowTypeError("UICubicTimingParameters: options must be an object");
    return;
  }
  bool has_curve = HasDefinedField(call, opts, "animationCurve");
  bool has_cp1 = HasDefinedField(call, opts, "controlPoint1");
  bool has_cp2 = HasDefinedField(call, opts, "controlPoint2");

  if (has_curve && (has_cp1 || has_cp2)) {
    call.ThrowTypeError(
        "UICubicTimingParameters: pass either animationCurve or controlPoint1/controlPoint2, not "
        "both");
    return;
  }
  if (has_cp1 != has_cp2) {
    call.ThrowTypeError(
        "UICubicTimingParameters: controlPoint1 and controlPoint2 must be passed together");
    return;
  }

  UICubicTimingParameters* obj = nil;
  if (has_curve) {
    bool dummy = false;
    std::string curve_name;
    if (!ReadStringFieldOpt(call, opts, "animationCurve", &dummy, &curve_name)) return;
    UIViewAnimationCurve curve = UIViewAnimationCurveEaseInOut;
    if (!ViewAnimationCurveFromName(curve_name, &curve)) {
      call.ThrowTypeError(
          "UICubicTimingParameters: animationCurve must be 'easeInOut', 'easeIn', 'easeOut', or "
          "'linear'");
      return;
    }
    obj = [[UICubicTimingParameters alloc] initWithAnimationCurve:curve];
  } else if (has_cp1) {
    CGPoint p1 = CGPointZero;
    CGPoint p2 = CGPointZero;
    if (!ReadCGPointValue(call, call.Field(opts, "controlPoint1"),
                          "UICubicTimingParameters.controlPoint1", &p1)) {
      return;
    }
    if (!ReadCGPointValue(call, call.Field(opts, "controlPoint2"),
                          "UICubicTimingParameters.controlPoint2", &p2)) {
      return;
    }
    obj = [[UICubicTimingParameters alloc] initWithControlPoint1:p1 controlPoint2:p2];
  } else {
    obj = [[UICubicTimingParameters alloc] init];
  }
  call.BindSelf({NacreKeep(obj), "UICubicTimingParameters"});
}

void NacreAnim_UISpringTimingParameters_Ctor(nacre::NativeCall& call, void*) {
  if (call.ArgCount() == 0 || call.DescribeValue(call.Arg(0)) == "undefined") {
    UISpringTimingParameters* obj = [[UISpringTimingParameters alloc] init];
    call.BindSelf({NacreKeep(obj), "UISpringTimingParameters"});
    return;
  }
  nacre::JsValue opts = call.Arg(0);
  if (!call.IsObjectValue(opts)) {
    call.ThrowTypeError("UISpringTimingParameters: options must be an object");
    return;
  }

  bool has_ratio = HasDefinedField(call, opts, "dampingRatio");
  bool has_mass = HasDefinedField(call, opts, "mass");
  bool has_stiffness = HasDefinedField(call, opts, "stiffness");
  bool has_damping = HasDefinedField(call, opts, "damping");
  bool has_duration = HasDefinedField(call, opts, "duration");
  bool has_bounce = HasDefinedField(call, opts, "bounce");
  bool has_vel = HasDefinedField(call, opts, "initialVelocity");

  bool any_msd = has_mass || has_stiffness || has_damping;
  bool all_msd = has_mass && has_stiffness && has_damping;
  bool any_db = has_duration || has_bounce;
  bool all_db = has_duration && has_bounce;

  int groups = (has_ratio ? 1 : 0) + (any_msd ? 1 : 0) + (any_db ? 1 : 0);
  if (groups > 1) {
    call.ThrowTypeError(
        "UISpringTimingParameters: pass one of dampingRatio, mass/stiffness/damping, or "
        "duration/bounce");
    return;
  }
  if (any_msd && !all_msd) {
    call.ThrowTypeError(
        "UISpringTimingParameters: mass, stiffness, and damping must all be provided");
    return;
  }
  if (any_db && !all_db) {
    call.ThrowTypeError(
        "UISpringTimingParameters: duration and bounce must both be provided");
    return;
  }
  if (groups == 0 && has_vel) {
    call.ThrowTypeError(
        "UISpringTimingParameters: initialVelocity requires dampingRatio, mass/stiffness/damping, "
        "or duration/bounce");
    return;
  }

  CGVector vel = CGVectorMake(0.0, 0.0);
  if (has_vel) {
    if (!ReadCGVectorValue(call, call.Field(opts, "initialVelocity"),
                           "UISpringTimingParameters.initialVelocity", &vel)) {
      return;
    }
  }

  UISpringTimingParameters* obj = nil;
  if (has_ratio) {
    double ratio = 0.0;
    if (!call.ReadDoubleField(opts, "dampingRatio", "UISpringTimingParameters.dampingRatio",
                              &ratio)) {
      return;
    }
    obj = [[UISpringTimingParameters alloc] initWithDampingRatio:ratio initialVelocity:vel];
  } else if (all_msd) {
    double mass = 0.0, stiffness = 0.0, damping = 0.0;
    if (!call.ReadDoubleField(opts, "mass", "UISpringTimingParameters.mass", &mass)) return;
    if (!call.ReadDoubleField(opts, "stiffness", "UISpringTimingParameters.stiffness", &stiffness)) {
      return;
    }
    if (!call.ReadDoubleField(opts, "damping", "UISpringTimingParameters.damping", &damping)) {
      return;
    }
    obj = [[UISpringTimingParameters alloc] initWithMass:mass
                                               stiffness:stiffness
                                                 damping:damping
                                         initialVelocity:vel];
  } else if (all_db) {
    double duration = 0.0, bounce = 0.0;
    if (!call.ReadDoubleField(opts, "duration", "UISpringTimingParameters.duration", &duration)) {
      return;
    }
    if (!call.ReadDoubleField(opts, "bounce", "UISpringTimingParameters.bounce", &bounce)) return;
    if (@available(iOS 17.0, *)) {
      obj = [[UISpringTimingParameters alloc] initWithDuration:duration
                                                        bounce:bounce
                                               initialVelocity:vel];
    } else {
      call.ThrowTypeError(
          "UISpringTimingParameters: duration and bounce require iOS 17 or newer");
      return;
    }
  } else {
    obj = [[UISpringTimingParameters alloc] init];
  }
  call.BindSelf({NacreKeep(obj), "UISpringTimingParameters"});
}

void NacreAnim_UIViewPropertyAnimator_Ctor(nacre::NativeCall& call, void*) {
  double duration = 0.0;
  if (!call.AsDouble(0, "duration", &duration)) return;
  if (duration < 0.0) {
    call.ThrowError("RangeError", "UIViewPropertyAnimator: duration must be >= 0");
    return;
  }

  if (call.ArgCount() < 2 || call.DescribeValue(call.Arg(1)) == "undefined") {
    UIViewPropertyAnimator* obj =
        [[UIViewPropertyAnimator alloc] initWithDuration:duration
                                                   curve:UIViewAnimationCurveEaseInOut
                                              animations:nil];
    ArmAnimator(obj);
    call.BindSelf({NacreKeep(obj), "UIViewPropertyAnimator"});
    return;
  }

  nacre::JsValue opts = call.Arg(1);
  if (!call.IsObjectValue(opts)) {
    call.ThrowTypeError("UIViewPropertyAnimator: options must be an object");
    return;
  }

  bool has_tp = HasDefinedField(call, opts, "timingParameters");
  bool has_curve = HasDefinedField(call, opts, "curve");
  bool has_cp1 = HasDefinedField(call, opts, "controlPoint1");
  bool has_cp2 = HasDefinedField(call, opts, "controlPoint2");
  bool has_damping = HasDefinedField(call, opts, "dampingRatio");

  int modes = (has_tp ? 1 : 0) + (has_curve ? 1 : 0) + ((has_cp1 || has_cp2) ? 1 : 0) +
              (has_damping ? 1 : 0);
  if (modes > 1) {
    call.ThrowTypeError(
        "UIViewPropertyAnimator: pass at most one of timingParameters, curve, "
        "controlPoint1/controlPoint2, or dampingRatio");
    return;
  }
  if (has_cp1 != has_cp2) {
    call.ThrowTypeError(
        "UIViewPropertyAnimator: controlPoint1 and controlPoint2 must be passed together");
    return;
  }

  UIViewPropertyAnimator* obj = nil;
  nacre::JsValue tp_js{};
  if (has_tp) {
    tp_js = call.Field(opts, "timingParameters");
    void* tp_ptr = nullptr;
    if (!call.AsNativeValue(tp_js, "NSObject", false, "UIViewPropertyAnimator.timingParameters",
                            &tp_ptr)) {
      return;
    }
    id tp_obj = (__bridge id)tp_ptr;
    if (![tp_obj conformsToProtocol:@protocol(UITimingCurveProvider)]) {
      call.ThrowTypeError(
          "UIViewPropertyAnimator: timingParameters must be a UICubicTimingParameters or "
          "UISpringTimingParameters");
      return;
    }
    obj = [[UIViewPropertyAnimator alloc] initWithDuration:duration timingParameters:tp_obj];
  } else if (has_curve) {
    bool dummy = false;
    std::string curve_name;
    if (!ReadStringFieldOpt(call, opts, "curve", &dummy, &curve_name)) return;
    UIViewAnimationCurve curve = UIViewAnimationCurveEaseInOut;
    if (!ViewAnimationCurveFromName(curve_name, &curve)) {
      call.ThrowTypeError(
          "UIViewPropertyAnimator: curve must be 'easeInOut', 'easeIn', 'easeOut', or 'linear'");
      return;
    }
    obj = [[UIViewPropertyAnimator alloc] initWithDuration:duration curve:curve animations:nil];
  } else if (has_cp1) {
    CGPoint p1 = CGPointZero;
    CGPoint p2 = CGPointZero;
    if (!ReadCGPointValue(call, call.Field(opts, "controlPoint1"),
                          "UIViewPropertyAnimator.controlPoint1", &p1)) {
      return;
    }
    if (!ReadCGPointValue(call, call.Field(opts, "controlPoint2"),
                          "UIViewPropertyAnimator.controlPoint2", &p2)) {
      return;
    }
    obj = [[UIViewPropertyAnimator alloc] initWithDuration:duration
                                             controlPoint1:p1
                                             controlPoint2:p2
                                                animations:nil];
  } else if (has_damping) {
    double ratio = 0.0;
    if (!call.ReadDoubleField(opts, "dampingRatio", "UIViewPropertyAnimator.dampingRatio",
                              &ratio)) {
      return;
    }
    obj = [[UIViewPropertyAnimator alloc] initWithDuration:duration
                                              dampingRatio:ratio
                                                animations:nil];
  } else {
    obj = [[UIViewPropertyAnimator alloc] initWithDuration:duration
                                                   curve:UIViewAnimationCurveEaseInOut
                                              animations:nil];
  }

  ArmAnimator(obj);
  call.BindSelf({NacreKeep(obj), "UIViewPropertyAnimator"});
  if (has_tp) {
    call.Own("timingParameters", tp_js);
  }
}

const char* AnimationClassName(CAAnimation* anim) {
  if ([anim isKindOfClass:CASpringAnimation.class]) return "CASpringAnimation";
  if ([anim isKindOfClass:CABasicAnimation.class]) return "CABasicAnimation";
  if ([anim isKindOfClass:CAKeyframeAnimation.class]) return "CAKeyframeAnimation";
  if ([anim isKindOfClass:CAPropertyAnimation.class]) return "CAPropertyAnimation";
  if ([anim isKindOfClass:CAAnimationGroup.class]) return "CAAnimationGroup";
  return "CAAnimation";
}

namespace {

static void AnimCALayer_AddAnimation(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError("addAnimation: Illegal invocation");
    return;
  }
  CALayer* layer = (__bridge CALayer*)raw;
  void* anim_ptr = nullptr;
  if (!call.AsNativeValue(call.Arg(0), "CAAnimation", false, "CALayer.addAnimation", &anim_ptr)) {
    return;
  }
  NSString* key = nil;
  if (call.ArgCount() > 1) {
    nacre::JsValue opts = call.Arg(1);
    std::string opts_desc = call.DescribeValue(opts);
    if (opts_desc != "undefined" && opts_desc != "null") {
      if (!call.IsObjectValue(opts)) {
        call.ThrowTypeError("CALayer.addAnimation: options must be an object");
        return;
      }
      nacre::JsValue fk = call.Field(opts, "forKey");
      std::string fk_desc = call.DescribeValue(fk);
      if (fk_desc != "undefined" && fk_desc != "null") {
        std::u16string u16;
        if (!call.AsUtf16Value(fk, &u16)) return;
        key = NSStringFromUtf16(u16);
      }
    }
  }
  [layer addAnimation:(__bridge CAAnimation*)anim_ptr forKey:key];
  call.ReturnUndefined();
}

static void AnimCALayer_AnimationKeys(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError("animationKeys: Illegal invocation");
    return;
  }
  CALayer* layer = (__bridge CALayer*)raw;
  call.ReturnJson(EncodeJSON(layer.animationKeys ?: @[]));
}

static void AnimCATransaction_Begin(nacre::NativeCall& call, void*) {
  [CATransaction begin];
  call.ReturnUndefined();
}

static void AnimCATransaction_Commit(nacre::NativeCall& call, void*) {
  @try {
    [CATransaction commit];
  } @catch (NSException* e) {
    NSString* msg = [NSString stringWithFormat:@"CATransaction.commit: %@", e.reason];
    call.ThrowTypeError(msg.UTF8String);
    return;
  }
  call.ReturnUndefined();
}

static void AnimCATransaction_Flush(nacre::NativeCall& call, void*) {
  [CATransaction flush];
  call.ReturnUndefined();
}

static void AnimCATransaction_DisableActions(nacre::NativeCall& call, void*) {
  call.ReturnBool([CATransaction disableActions]);
}

static void AnimCATransaction_SetDisableActions(nacre::NativeCall& call, void*) {
  bool val = false;
  if (!call.AsBool(0, &val)) return;
  [CATransaction setDisableActions:val];
  call.ReturnUndefined();
}

static void AnimCATransaction_AnimationDuration(nacre::NativeCall& call, void*) {
  call.ReturnNumber([CATransaction animationDuration]);
}

static void AnimCATransaction_SetAnimationDuration(nacre::NativeCall& call, void*) {
  double val = 0.0;
  if (!call.AsDouble(0, "CATransaction.setAnimationDuration", &val)) return;
  [CATransaction setAnimationDuration:val];
  call.ReturnUndefined();
}

static void AnimCATransaction_AnimationTimingFunction(nacre::NativeCall& call, void*) {
  CAMediaTimingFunction* fn = [CATransaction animationTimingFunction];
  call.ReturnNative({NacreKeep(fn), "CAMediaTimingFunction"});
}

static void AnimCATransaction_SetAnimationTimingFunction(nacre::NativeCall& call, void*) {
  void* fn_ptr = nullptr;
  if (!call.AsNativeSetter(0, "CAMediaTimingFunction", true,
                           "CATransaction.setAnimationTimingFunction", &fn_ptr)) {
    return;
  }
  [CATransaction setAnimationTimingFunction:(__bridge CAMediaTimingFunction*)fn_ptr];
  call.ReturnUndefined();
}

}  // namespace

}  // namespace nacre_bridge

@interface NacreAnimBridgeRegistration : NSObject
@end

@implementation NacreAnimBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;

  {
    NacreDomain d;
    d.name = "anim";
    d.classes = {
        CAAnimation.class,
        CADisplayLink.class,
        UIViewPropertyAnimator.class,
    };
    d.subscribe = AnimSetSubscription;
    NacreRegisterDomain(std::move(d));
  }

  NacreExtendNativeClass(
      "CAMediaTimingFunction", {},
      {
          {"controlPointAtIndex", AnimMediaTimingFunction_ControlPointAtIndex, nullptr},
      },
      {},
      {
          {"functionWithName", AnimMediaTimingFunction_FunctionWithName, nullptr},
          {"functionWithControlPoints", AnimMediaTimingFunction_FunctionWithControlPoints, nullptr},
      });

  NacreExtendNativeClass(
      "CAAnimation",
      {
          {"repeatCount", AnimCAAnimation_RepeatCount_Get, AnimCAAnimation_RepeatCount_Set, nullptr},
          {"repeatDuration", AnimCAAnimation_RepeatDuration_Get, AnimCAAnimation_RepeatDuration_Set,
           nullptr},
          {"fillMode", AnimCAAnimation_FillMode_Get, AnimCAAnimation_FillMode_Set, nullptr},
          {"removedOnCompletion", AnimCAAnimation_RemovedOnCompletion_Get,
           AnimCAAnimation_RemovedOnCompletion_Set, nullptr},
      },
      {}, {}, {});

  NacreExtendNativeClass(
      "CAPropertyAnimation",
      {
          {"keyPath", AnimCAPropertyAnimation_KeyPath_Get, AnimCAPropertyAnimation_KeyPath_Set,
           nullptr},
      },
      {}, {}, {});

  NacreExtendNativeClass(
      "CABasicAnimation",
      {
          {"fromValue", AnimCABasicAnimation_FromValue_Get, AnimCABasicAnimation_FromValue_Set,
           nullptr},
          {"toValue", AnimCABasicAnimation_ToValue_Get, AnimCABasicAnimation_ToValue_Set, nullptr},
          {"byValue", AnimCABasicAnimation_ByValue_Get, AnimCABasicAnimation_ByValue_Set, nullptr},
      },
      {}, {},
      {
          {"animationWithKeyPath", AnimCABasicAnimation_AnimationWithKeyPath, nullptr},
      });

  NacreExtendNativeClass(
      "CAKeyframeAnimation",
      {
          {"values", AnimCAKeyframeAnimation_Values_Get, AnimCAKeyframeAnimation_Values_Set,
           nullptr},
          {"path", AnimCAKeyframeAnimation_Path_Get, AnimCAKeyframeAnimation_Path_Set, nullptr},
          {"keyTimes", AnimCAKeyframeAnimation_KeyTimes_Get, AnimCAKeyframeAnimation_KeyTimes_Set,
           nullptr},
          {"timingFunctions", AnimCAKeyframeAnimation_TimingFunctions_Get,
           AnimCAKeyframeAnimation_TimingFunctions_Set, nullptr},
          {"calculationMode", AnimCAKeyframeAnimation_CalculationMode_Get,
           AnimCAKeyframeAnimation_CalculationMode_Set, nullptr},
          {"tensionValues", AnimCAKeyframeAnimation_TensionValues_Get,
           AnimCAKeyframeAnimation_TensionValues_Set, nullptr},
          {"continuityValues", AnimCAKeyframeAnimation_ContinuityValues_Get,
           AnimCAKeyframeAnimation_ContinuityValues_Set, nullptr},
          {"biasValues", AnimCAKeyframeAnimation_BiasValues_Get,
           AnimCAKeyframeAnimation_BiasValues_Set, nullptr},
          {"rotationMode", AnimCAKeyframeAnimation_RotationMode_Get,
           AnimCAKeyframeAnimation_RotationMode_Set, nullptr},
      },
      {}, {},
      {
          {"animationWithKeyPath", AnimCAKeyframeAnimation_AnimationWithKeyPath, nullptr},
      });

  NacreExtendNativeClass(
      "CASpringAnimation", {}, {}, {},
      {
          {"animationWithKeyPath", AnimCASpringAnimation_AnimationWithKeyPath, nullptr},
      });

  NacreExtendNativeClass(
      "CAAnimationGroup",
      {
          {"animations", AnimCAAnimationGroup_Animations_Get, AnimCAAnimationGroup_Animations_Set,
           nullptr},
      },
      {}, {}, {});

  NacreExtendNativeClass(
      "CADisplayLink", {},
      {
          {"addToRunLoop", AnimCADisplayLink_AddToRunLoop, nullptr},
          {"removeFromRunLoop", AnimCADisplayLink_RemoveFromRunLoop, nullptr},
          {"invalidate", AnimCADisplayLink_Invalidate, nullptr},
      },
      {}, {});

  NacreExtendNativeClass(
      "UICubicTimingParameters",
      {
          {"animationCurve", AnimUICubicTimingParameters_AnimationCurve_Get, nullptr, nullptr},
          {"timingCurveType", AnimTimingProvider_TimingCurveType_Get, nullptr, nullptr},
          {"cubicTimingParameters", AnimTimingProvider_CubicTimingParameters_Get, nullptr, nullptr},
          {"springTimingParameters", AnimTimingProvider_SpringTimingParameters_Get, nullptr,
           nullptr},
      },
      {}, {}, {});

  NacreExtendNativeClass(
      "UISpringTimingParameters",
      {
          {"initialVelocity", AnimUISpringTimingParameters_InitialVelocity_Get, nullptr, nullptr},
          {"timingCurveType", AnimTimingProvider_TimingCurveType_Get, nullptr, nullptr},
          {"cubicTimingParameters", AnimTimingProvider_CubicTimingParameters_Get, nullptr, nullptr},
          {"springTimingParameters", AnimTimingProvider_SpringTimingParameters_Get, nullptr,
           nullptr},
      },
      {}, {}, {});

  NacreExtendNativeClass(
      "UIViewPropertyAnimator",
      {
          {"timingParameters", AnimUIViewPropertyAnimator_TimingParameters_Get, nullptr, nullptr},
          {"isUserInteractionEnabled", AnimUIViewPropertyAnimator_UserInteractionEnabled_Get,
           AnimUIViewPropertyAnimator_UserInteractionEnabled_Set, nullptr},
          {"isInterruptible", AnimUIViewPropertyAnimator_Interruptible_Get,
           AnimUIViewPropertyAnimator_Interruptible_Set, nullptr},
          {"state", AnimUIViewPropertyAnimator_State_Get, nullptr, nullptr},
          {"isRunning", AnimUIViewPropertyAnimator_IsRunning_Get, nullptr, nullptr},
          {"isReversed", AnimUIViewPropertyAnimator_IsReversed_Get,
           AnimUIViewPropertyAnimator_IsReversed_Set, nullptr},
          {"fractionComplete", AnimUIViewPropertyAnimator_FractionComplete_Get,
           AnimUIViewPropertyAnimator_FractionComplete_Set, nullptr},
      },
      {
          {"startAnimation", AnimUIViewPropertyAnimator_StartAnimation, nullptr},
          {"startAnimationAfterDelay", AnimUIViewPropertyAnimator_StartAnimationAfterDelay,
           nullptr},
          {"pauseAnimation", AnimUIViewPropertyAnimator_PauseAnimation, nullptr},
          {"stopAnimation", AnimUIViewPropertyAnimator_StopAnimation, nullptr},
          {"finishAnimationAtPosition", AnimUIViewPropertyAnimator_FinishAnimationAtPosition,
           nullptr},
          {"addAnimations", AnimUIViewPropertyAnimator_AddAnimations, nullptr},
          {"continueAnimationWithTimingParameters", AnimUIViewPropertyAnimator_ContinueAnimation,
           nullptr},
      },
      {},
      {
          {"runningPropertyAnimatorWithDuration",
           AnimUIViewPropertyAnimator_RunningPropertyAnimator, nullptr},
      });

  NacreExtendNativeClass(
      "CALayer", {},
      {
          {"addAnimation", AnimCALayer_AddAnimation, nullptr},
          {"animationKeys", AnimCALayer_AnimationKeys, nullptr},
      },
      {}, {});

  {
    nacre::NativeClassDef d;
    d.name = "CATransaction";
    d.super_name = "NSObject";
    d.constructable = false;
    d.static_methods = {
        {"begin", AnimCATransaction_Begin, nullptr},
        {"commit", AnimCATransaction_Commit, nullptr},
        {"flush", AnimCATransaction_Flush, nullptr},
        {"disableActions", AnimCATransaction_DisableActions, nullptr},
        {"setDisableActions", AnimCATransaction_SetDisableActions, nullptr},
        {"animationDuration", AnimCATransaction_AnimationDuration, nullptr},
        {"setAnimationDuration", AnimCATransaction_SetAnimationDuration, nullptr},
        {"animationTimingFunction", AnimCATransaction_AnimationTimingFunction, nullptr},
        {"setAnimationTimingFunction", AnimCATransaction_SetAnimationTimingFunction, nullptr},
    };
    NacreRegisterNativeClass(std::move(d));
  }
}
@end
