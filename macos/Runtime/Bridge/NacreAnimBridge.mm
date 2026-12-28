// Handwritten bridges for CoreAnimation, NSAnimationContext, and CADisplayLink on macOS.
#import "NacreBridge.h"
#import <objc/runtime.h>

static const void* kNacreAnimDelegateKey = &kNacreAnimDelegateKey;
static const void* kNacreAnimDisplayLinkTargetKey = &kNacreAnimDisplayLinkTargetKey;

namespace nacre_bridge {
const char* AnimationClassName(CAAnimation* _Nullable anim) {
  if ([anim isKindOfClass:CASpringAnimation.class]) return "CASpringAnimation";
  if ([anim isKindOfClass:CABasicAnimation.class]) return "CABasicAnimation";
  if ([anim isKindOfClass:CAKeyframeAnimation.class]) return "CAKeyframeAnimation";
  if ([anim isKindOfClass:CAAnimationGroup.class]) return "CAAnimationGroup";
  return "CAAnimation";
}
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
  nacre_bridge::NacreEmitEvent(target, nacre_bridge::AnimationClassName(target), @"start");
}

- (void)animationDidStop:(CAAnimation*)anim finished:(BOOL)flag {
  (void)anim;
  if (!self.wantStop) return;
  CAAnimation* target = self.origin;
  if (target == nil) return;
  NSString* json = [NSString stringWithFormat:@"{\"finished\":%s}", flag ? "true" : "false"];
  nacre_bridge::NacreEmitEventWithJSON(target, nacre_bridge::AnimationClassName(target), @"stop",
                                       json, "CAAnimationEvent");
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
      stringWithFormat:@"{\"frame\":{\"timestamp\":%.17g,\"duration\":%.17g,\"targetTimestamp\":%.17g}}",
                       link.timestamp, link.duration, link.targetTimestamp];
  nacre_bridge::NacreEmitEventWithJSON(link, "CADisplayLink", @"tick", json, "CADisplayLinkEvent");
}
@end

namespace nacre_bridge {

CADisplayLink* NacreCreateDisplayLink(id owner) {
  NacreAnimDisplayLinkTarget* target = [NacreAnimDisplayLinkTarget new];
  CADisplayLink* link = [owner displayLinkWithTarget:target selector:@selector(tick:)];
  objc_setAssociatedObject(link, kNacreAnimDisplayLinkTargetKey, target,
                           OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  return link;
}

// ---- Enum helpers ----

static CAMediaTimingFunctionName TimingNameFromJS(const std::string& s, bool* ok) {
  *ok = true;
  if (s == "linear") return kCAMediaTimingFunctionLinear;
  if (s == "easeIn") return kCAMediaTimingFunctionEaseIn;
  if (s == "easeOut") return kCAMediaTimingFunctionEaseOut;
  if (s == "easeInEaseOut") return kCAMediaTimingFunctionEaseInEaseOut;
  if (s == "default") return kCAMediaTimingFunctionDefault;
  *ok = false;
  return kCAMediaTimingFunctionDefault;
}

static CAMediaTimingFillMode FillModeFromJS(const std::string& s, bool* ok) {
  *ok = true;
  if (s == "forwards") return kCAFillModeForwards;
  if (s == "backwards") return kCAFillModeBackwards;
  if (s == "both") return kCAFillModeBoth;
  if (s == "removed") return kCAFillModeRemoved;
  *ok = false;
  return kCAFillModeRemoved;
}

static const char* NameForFillMode(CAMediaTimingFillMode f) {
  if ([f isEqualToString:kCAFillModeForwards]) return "forwards";
  if ([f isEqualToString:kCAFillModeBackwards]) return "backwards";
  if ([f isEqualToString:kCAFillModeBoth]) return "both";
  return "removed";
}

static CAAnimationCalculationMode CalculationModeFromJS(const std::string& s, bool* ok) {
  *ok = true;
  if (s == "linear") return kCAAnimationLinear;
  if (s == "discrete") return kCAAnimationDiscrete;
  if (s == "paced") return kCAAnimationPaced;
  if (s == "cubic") return kCAAnimationCubic;
  if (s == "cubicPaced") return kCAAnimationCubicPaced;
  *ok = false;
  return kCAAnimationLinear;
}

static const char* NameForCalculationMode(CAAnimationCalculationMode m) {
  if ([m isEqualToString:kCAAnimationDiscrete]) return "discrete";
  if ([m isEqualToString:kCAAnimationPaced]) return "paced";
  if ([m isEqualToString:kCAAnimationCubic]) return "cubic";
  if ([m isEqualToString:kCAAnimationCubicPaced]) return "cubicPaced";
  return "linear";
}

static CAAnimationRotationMode RotationModeFromJS(const std::string& s, bool* ok) {
  *ok = true;
  if (s == "auto") return kCAAnimationRotateAuto;
  if (s == "autoReverse") return kCAAnimationRotateAutoReverse;
  *ok = false;
  return nil;
}

static const char* NameForRotationMode(CAAnimationRotationMode m) {
  if ([m isEqualToString:kCAAnimationRotateAuto]) return "auto";
  if ([m isEqualToString:kCAAnimationRotateAutoReverse]) return "autoReverse";
  return nullptr;
}

// ---- Animation values ----

static id ReadAnimValue(nacre::NativeCall& call, nacre::JsValue v, const char* what, bool* ok) {
  *ok = true;
  std::string desc = call.DescribeValue(v);
  if (desc == "null" || desc == "undefined") return nil;
  if (call.IsNumberValue(v)) {
    double d = 0;
    if (!call.AsDoubleValue(v, what, &d)) { *ok = false; return nil; }
    return @(d);
  }
  if (call.IsObjectValue(v)) {
    void* ptr = call.RawNativePtr(v);
    if (ptr != nullptr) {
      id obj = (__bridge id)ptr;
      if ([obj isKindOfClass:NSColor.class]) return (__bridge id)((NSColor*)obj).CGColor;
      if ([obj isKindOfClass:NSBezierPath.class]) return (__bridge id)((NSBezierPath*)obj).CGPath;
      if ([obj isKindOfClass:NSImage.class]) {
        CGImageRef cg = [(NSImage*)obj CGImageForProposedRect:nil context:nil hints:nil];
        return (__bridge id)cg;
      }
      call.ThrowTypeError(std::string(what) + ": unsupported native animation value");
      *ok = false;
      return nil;
    }
    if (call.IsNumberValue(call.Field(v, "m11"))) {
      static const char* kKeys[16] = {
          "m11", "m12", "m13", "m14", "m21", "m22", "m23", "m24",
          "m31", "m32", "m33", "m34", "m41", "m42", "m43", "m44",
      };
      double f[16] = {};
      for (int i = 0; i < 16; i++) {
        if (!call.ReadDoubleField(v, kKeys[i], what, &f[i])) { *ok = false; return nil; }
      }
      CATransform3D t = {f[0], f[1], f[2], f[3], f[4], f[5], f[6], f[7],
                         f[8], f[9], f[10], f[11], f[12], f[13], f[14], f[15]};
      return [NSValue valueWithCATransform3D:t];
    }
    if (call.IsNumberValue(call.Field(v, "width")) && call.IsNumberValue(call.Field(v, "x"))) {
      double x = 0, y = 0, w = 0, h = 0;
      if (!call.ReadDoubleField(v, "x", what, &x) || !call.ReadDoubleField(v, "y", what, &y) ||
          !call.ReadDoubleField(v, "width", what, &w) || !call.ReadDoubleField(v, "height", what, &h)) {
        *ok = false;
        return nil;
      }
      return [NSValue valueWithRect:NSMakeRect(x, y, w, h)];
    }
    if (call.IsNumberValue(call.Field(v, "width"))) {
      double w = 0, h = 0;
      if (!call.ReadDoubleField(v, "width", what, &w) || !call.ReadDoubleField(v, "height", what, &h)) {
        *ok = false;
        return nil;
      }
      return [NSValue valueWithSize:NSMakeSize(w, h)];
    }
    if (call.IsNumberValue(call.Field(v, "x"))) {
      double x = 0, y = 0;
      if (!call.ReadDoubleField(v, "x", what, &x) || !call.ReadDoubleField(v, "y", what, &y)) {
        *ok = false;
        return nil;
      }
      return [NSValue valueWithPoint:NSMakePoint(x, y)];
    }
  }
  call.ThrowTypeError(std::string(what) + ": invalid CAAnimationValue");
  *ok = false;
  return nil;
}

static void ReturnAnimValue(nacre::NativeCall& call, id val) {
  if (val == nil) { call.ReturnNull(); return; }
  if ([val isKindOfClass:NSNumber.class]) {
    call.ReturnNumber(((NSNumber*)val).doubleValue);
    return;
  }
  if ([val isKindOfClass:NSValue.class]) {
    NSValue* nv = (NSValue*)val;
    const char* enc = nv.objCType;
    if (strcmp(enc, @encode(CATransform3D)) == 0) {
      CATransform3D t = nv.CATransform3DValue;
      double f[16] = {t.m11, t.m12, t.m13, t.m14, t.m21, t.m22, t.m23, t.m24,
                      t.m31, t.m32, t.m33, t.m34, t.m41, t.m42, t.m43, t.m44};
      call.ReturnStruct("CATransform3D", f, 16);
      return;
    }
    if (strcmp(enc, @encode(NSRect)) == 0 || strcmp(enc, @encode(CGRect)) == 0) {
      NSRect r = nv.rectValue;
      double f[] = {r.origin.x, r.origin.y, r.size.width, r.size.height};
      call.ReturnStruct("CGRect", f, 4);
      return;
    }
    if (strcmp(enc, @encode(NSSize)) == 0 || strcmp(enc, @encode(CGSize)) == 0) {
      NSSize z = nv.sizeValue;
      double f[] = {z.width, z.height};
      call.ReturnStruct("CGSize", f, 2);
      return;
    }
    if (strcmp(enc, @encode(NSPoint)) == 0 || strcmp(enc, @encode(CGPoint)) == 0) {
      NSPoint p = nv.pointValue;
      double f[] = {p.x, p.y};
      call.ReturnStruct("CGPoint", f, 2);
      return;
    }
  }
  CFTypeID tid = CFGetTypeID((__bridge CFTypeRef)val);
  if (tid == CGColorGetTypeID()) {
    call.ReturnNative({NacreKeep([NSColor colorWithCGColor:(CGColorRef)val]), "NSColor"});
    return;
  }
  if (tid == CGPathGetTypeID()) {
    call.ReturnNative({NacreKeep([NSBezierPath bezierPathWithCGPath:(CGPathRef)val]), "NSBezierPath"});
    return;
  }
  if (tid == CGImageGetTypeID()) {
    call.ReturnNative({NacreKeep([[NSImage alloc] initWithCGImage:(CGImageRef)val size:NSZeroSize]), "NSImage"});
    return;
  }
  call.ReturnNull();
}

// ---- CAMediaTimingFunction ----

static void TimingFunction_Static_functionWithName(nacre::NativeCall& call, void*) {
  std::string s;
  if (!call.AsString(0, &s)) return;
  bool ok = false;
  CAMediaTimingFunctionName name = TimingNameFromJS(s, &ok);
  if (!ok) {
    call.ThrowTypeError("unknown CAMediaTimingFunctionName '" + s + "'");
    return;
  }
  call.ReturnNative({NacreKeep([CAMediaTimingFunction functionWithName:name]), "CAMediaTimingFunction"});
}

static void TimingFunction_Static_functionWithControlPoints(nacre::NativeCall& call, void*) {
  double c1x = 0, c1y = 0, c2x = 0, c2y = 0;
  if (!call.AsDouble(0, "c1x", &c1x) || !call.AsDouble(1, "c1y", &c1y) ||
      !call.AsDouble(2, "c2x", &c2x) || !call.AsDouble(3, "c2y", &c2y)) {
    return;
  }
  CAMediaTimingFunction* fn = [CAMediaTimingFunction
      functionWithControlPoints:static_cast<float>(c1x)
                               :static_cast<float>(c1y)
                               :static_cast<float>(c2x)
                               :static_cast<float>(c2y)];
  call.ReturnNative({NacreKeep(fn), "CAMediaTimingFunction"});
}

static void TimingFunction_controlPointAtIndex(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "controlPointAtIndex");
  if (!raw) return;
  int64_t idx = 0;
  if (!call.AsInt64(0, "index", &idx)) return;
  if (idx < 0 || idx > 3) {
    call.ThrowError("RangeError", "controlPointAtIndex index must be between 0 and 3");
    return;
  }
  float pt[2] = {0, 0};
  [(__bridge CAMediaTimingFunction*)raw getControlPointAtIndex:static_cast<size_t>(idx) values:pt];
  call.ReturnDoubleArray({static_cast<double>(pt[0]), static_cast<double>(pt[1])});
}

// ---- CAAnimation / Subclasses ----

static void Animation_fillMode_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "fillMode");
  if (!raw) return;
  call.ReturnString(NameForFillMode(((__bridge CAAnimation*)raw).fillMode));
}

static void Animation_fillMode_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "fillMode");
  if (!raw) return;
  std::string s;
  if (!call.AsString(0, &s)) return;
  bool ok = false;
  CAMediaTimingFillMode m = FillModeFromJS(s, &ok);
  if (!ok) { call.Warn("unknown CAMediaTimingFillMode '" + s + "', ignored"); return; }
  ((__bridge CAAnimation*)raw).fillMode = m;
}

template <typename Cls>
static void PropertyAnimCtor(nacre::NativeCall& call, const char* clsName) {
  NSString* keyPath = nil;
  if (call.ArgCount() >= 1 && !call.IsNullOrUndefined(0)) {
    std::u16string u16;
    if (!call.AsUtf16(0, &u16)) return;
    keyPath = NSStringFromUtf16(u16);
  }
  Cls* anim = [Cls animationWithKeyPath:keyPath];
  call.BindSelf({NacreKeep(anim), clsName});
}

template <typename Cls>
static void PropertyAnimStaticFactory(nacre::NativeCall& call, const char* clsName) {
  NSString* keyPath = nil;
  if (call.ArgCount() >= 1 && !call.IsNullOrUndefined(0)) {
    std::u16string u16;
    if (!call.AsUtf16(0, &u16)) return;
    keyPath = NSStringFromUtf16(u16);
  }
  Cls* anim = [Cls animationWithKeyPath:keyPath];
  call.ReturnNative({NacreKeep(anim), clsName});
}

void NacreAnim_CABasicAnimation_Ctor(nacre::NativeCall& call, void*) {
  PropertyAnimCtor<CABasicAnimation>(call, "CABasicAnimation");
}
void NacreAnim_CASpringAnimation_Ctor(nacre::NativeCall& call, void*) {
  PropertyAnimCtor<CASpringAnimation>(call, "CASpringAnimation");
}
void NacreAnim_CAKeyframeAnimation_Ctor(nacre::NativeCall& call, void*) {
  PropertyAnimCtor<CAKeyframeAnimation>(call, "CAKeyframeAnimation");
}

static void Basic_Static_animationWithKeyPath(nacre::NativeCall& call, void*) {
  PropertyAnimStaticFactory<CABasicAnimation>(call, "CABasicAnimation");
}
static void Spring_Static_animationWithKeyPath(nacre::NativeCall& call, void*) {
  PropertyAnimStaticFactory<CASpringAnimation>(call, "CASpringAnimation");
}
static void Keyframe_Static_animationWithKeyPath(nacre::NativeCall& call, void*) {
  PropertyAnimStaticFactory<CAKeyframeAnimation>(call, "CAKeyframeAnimation");
}

static void Spring_Static_animationWithPerceptualDuration(nacre::NativeCall& call, void*) {
  double d = 0;
  if (!call.AsDouble(0, "perceptualDuration", &d)) return;
  double bounce = 0;
  if (call.ArgCount() >= 2 && !call.IsNullOrUndefined(1) && call.HasField(1, "bounce")) {
    if (!call.ReadDoubleField(call.Arg(1), "bounce", "bounce", &bounce)) return;
  }
  CASpringAnimation* anim = [[CASpringAnimation alloc] initWithPerceptualDuration:d bounce:bounce];
  call.ReturnNative({NacreKeep(anim), "CASpringAnimation"});
}

static void Basic_fromValue_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "fromValue");
  if (!raw) return;
  ReturnAnimValue(call, ((__bridge CABasicAnimation*)raw).fromValue);
}
static void Basic_fromValue_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "fromValue");
  if (!raw) return;
  bool ok = false;
  id val = ReadAnimValue(call, call.Arg(0), "fromValue", &ok);
  if (!ok) return;
  ((__bridge CABasicAnimation*)raw).fromValue = val;
}
static void Basic_toValue_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "toValue");
  if (!raw) return;
  ReturnAnimValue(call, ((__bridge CABasicAnimation*)raw).toValue);
}
static void Basic_toValue_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "toValue");
  if (!raw) return;
  bool ok = false;
  id val = ReadAnimValue(call, call.Arg(0), "toValue", &ok);
  if (!ok) return;
  ((__bridge CABasicAnimation*)raw).toValue = val;
}
static void Basic_byValue_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "byValue");
  if (!raw) return;
  ReturnAnimValue(call, ((__bridge CABasicAnimation*)raw).byValue);
}
static void Basic_byValue_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "byValue");
  if (!raw) return;
  bool ok = false;
  id val = ReadAnimValue(call, call.Arg(0), "byValue", &ok);
  if (!ok) return;
  ((__bridge CABasicAnimation*)raw).byValue = val;
}

static void Keyframe_values_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "values");
  if (!raw) return;
  NSArray* vals = ((__bridge CAKeyframeAnimation*)raw).values;
  if (vals == nil) {
    call.ReturnNull();
    return;
  }
  nacre::JsValue owned = call.OwnedValue("valuesRaw");
  if (owned.opaque != nullptr) {
    call.ReturnValue(owned);
    return;
  }
  call.ReturnNull();
}

static void Keyframe_values_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "values");
  if (!raw) return;
  CAKeyframeAnimation* kf = (__bridge CAKeyframeAnimation*)raw;
  bool isNull = false;
  std::vector<nacre::JsValue> items;
  if (!call.AsJsArray(0, "values", true, &isNull, &items)) return;
  if (isNull) {
    kf.values = nil;
    call.Own("valuesRaw", call.Arg(0));
    return;
  }
  NSMutableArray* arr = [NSMutableArray arrayWithCapacity:items.size()];
  for (const auto& item : items) {
    bool ok = false;
    id obj = ReadAnimValue(call, item, "values item", &ok);
    if (!ok) return;
    if (obj != nil) [arr addObject:obj];
  }
  kf.values = [arr copy];
  call.Own("valuesRaw", call.Arg(0));
}

static void Keyframe_path_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "path");
  if (!raw) return;
  CGPathRef cg = ((__bridge CAKeyframeAnimation*)raw).path;
  if (cg == nullptr) call.ReturnNull();
  else call.ReturnNative({NacreKeep([NSBezierPath bezierPathWithCGPath:cg]), "NSBezierPath"});
}

static void Keyframe_path_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "path");
  if (!raw) return;
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "NSBezierPath", true, "path", &ptr)) return;
  NSBezierPath* bp = (__bridge NSBezierPath*)ptr;
  ((__bridge CAKeyframeAnimation*)raw).path = bp != nil ? bp.CGPath : nullptr;
}

static void Keyframe_keyTimes_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "keyTimes");
  if (!raw) return;
  NSArray<NSNumber*>* list = ((__bridge CAKeyframeAnimation*)raw).keyTimes;
  if (list == nil) { call.ReturnNull(); return; }
  std::vector<double> out;
  out.reserve(list.count);
  for (NSNumber* n in list) out.push_back(n.doubleValue);
  call.ReturnDoubleArray(out);
}

static void Keyframe_keyTimes_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "keyTimes");
  if (!raw) return;
  bool isNull = false;
  std::vector<double> vals;
  if (!call.AsDoubleArray(0, "keyTimes", true, &isNull, &vals)) return;
  if (isNull) { ((__bridge CAKeyframeAnimation*)raw).keyTimes = nil; return; }
  NSMutableArray<NSNumber*>* arr = [NSMutableArray arrayWithCapacity:vals.size()];
  for (double d : vals) [arr addObject:@(d)];
  ((__bridge CAKeyframeAnimation*)raw).keyTimes = [arr copy];
}

static void Keyframe_timingFunctions_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "timingFunctions");
  if (!raw) return;
  NSArray<CAMediaTimingFunction*>* list = ((__bridge CAKeyframeAnimation*)raw).timingFunctions;
  if (list == nil) { call.ReturnNull(); return; }
  std::vector<nacre::NativeObjectRef> refs;
  refs.reserve(list.count);
  for (CAMediaTimingFunction* f in list) refs.push_back({NacreKeep(f), "CAMediaTimingFunction"});
  call.ReturnNativeArray(refs);
}

static void Keyframe_timingFunctions_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "timingFunctions");
  if (!raw) return;
  if (call.IsNullOrUndefined(0)) {
    ((__bridge CAKeyframeAnimation*)raw).timingFunctions = nil;
    return;
  }
  std::vector<void*> ptrs;
  if (!call.AsNativeArray(0, "CAMediaTimingFunction", "timingFunctions", &ptrs)) return;
  NSMutableArray<CAMediaTimingFunction*>* arr = [NSMutableArray arrayWithCapacity:ptrs.size()];
  for (void* p : ptrs) [arr addObject:(__bridge CAMediaTimingFunction*)p];
  ((__bridge CAKeyframeAnimation*)raw).timingFunctions = [arr copy];
}

static void Keyframe_calculationMode_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "calculationMode");
  if (!raw) return;
  call.ReturnString(NameForCalculationMode(((__bridge CAKeyframeAnimation*)raw).calculationMode));
}

static void Keyframe_calculationMode_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "calculationMode");
  if (!raw) return;
  std::string s;
  if (!call.AsString(0, &s)) return;
  bool ok = false;
  CAAnimationCalculationMode m = CalculationModeFromJS(s, &ok);
  if (!ok) { call.Warn("unknown CAAnimationCalculationMode '" + s + "', ignored"); return; }
  ((__bridge CAKeyframeAnimation*)raw).calculationMode = m;
}

static void Keyframe_rotationMode_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "rotationMode");
  if (!raw) return;
  const char* name = NameForRotationMode(((__bridge CAKeyframeAnimation*)raw).rotationMode);
  if (name == nullptr) call.ReturnNull();
  else call.ReturnString(name);
}

static void Keyframe_rotationMode_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "rotationMode");
  if (!raw) return;
  if (call.IsNullOrUndefined(0)) {
    ((__bridge CAKeyframeAnimation*)raw).rotationMode = nil;
    return;
  }
  std::string s;
  if (!call.AsString(0, &s)) return;
  bool ok = false;
  CAAnimationRotationMode m = RotationModeFromJS(s, &ok);
  if (!ok) { call.Warn("unknown CAAnimationRotationMode '" + s + "', ignored"); return; }
  ((__bridge CAKeyframeAnimation*)raw).rotationMode = m;
}

static void Group_animations_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "animations");
  if (!raw) return;
  NSArray<CAAnimation*>* list = ((__bridge CAAnimationGroup*)raw).animations;
  if (list == nil) { call.ReturnNull(); return; }
  std::vector<nacre::NativeObjectRef> refs;
  refs.reserve(list.count);
  for (CAAnimation* a in list) refs.push_back({NacreKeep(a), AnimationClassName(a)});
  call.ReturnNativeArray(refs);
}

static void Group_animations_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "animations");
  if (!raw) return;
  if (call.IsNullOrUndefined(0)) {
    ((__bridge CAAnimationGroup*)raw).animations = nil;
    call.OwnAll("animations", {});
    return;
  }
  std::vector<void*> ptrs;
  if (!call.AsNativeArray(0, "CAAnimation", "animations", &ptrs)) return;
  std::vector<nacre::JsValue> jsItems;
  bool isNull = false;
  call.AsJsArray(0, "animations", true, &isNull, &jsItems);
  NSMutableArray<CAAnimation*>* arr = [NSMutableArray arrayWithCapacity:ptrs.size()];
  for (void* p : ptrs) [arr addObject:(__bridge CAAnimation*)p];
  ((__bridge CAAnimationGroup*)raw).animations = [arr copy];
  call.OwnAll("animations", jsItems);
}

// ---- CATransaction ----

static void Transaction_Static_begin(nacre::NativeCall& call, void*) {
  [CATransaction begin];
  call.ReturnUndefined();
}
static void Transaction_Static_commit(nacre::NativeCall& call, void*) {
  [CATransaction commit];
  call.ReturnUndefined();
}
static void Transaction_Static_flush(nacre::NativeCall& call, void*) {
  [CATransaction flush];
  call.ReturnUndefined();
}
static void Transaction_Static_disableActions(nacre::NativeCall& call, void*) {
  call.ReturnBool([CATransaction disableActions] == YES);
}
static void Transaction_Static_setDisableActions(nacre::NativeCall& call, void*) {
  bool v = false;
  if (!call.AsBool(0, &v)) return;
  [CATransaction setDisableActions:v ? YES : NO];
  call.ReturnUndefined();
}
static void Transaction_Static_animationDuration(nacre::NativeCall& call, void*) {
  call.ReturnNumber([CATransaction animationDuration]);
}
static void Transaction_Static_setAnimationDuration(nacre::NativeCall& call, void*) {
  double d = 0;
  if (!call.AsDouble(0, "animationDuration", &d)) return;
  [CATransaction setAnimationDuration:d];
  call.ReturnUndefined();
}
static void Transaction_Static_animationTimingFunction(nacre::NativeCall& call, void*) {
  CAMediaTimingFunction* fn = [CATransaction animationTimingFunction];
  if (fn == nil) call.ReturnNull();
  else call.ReturnNative({NacreKeep(fn), "CAMediaTimingFunction"});
}
static void Transaction_Static_setAnimationTimingFunction(nacre::NativeCall& call, void*) {
  void* ptr = nullptr;
  if (!call.AsNative(0, "CAMediaTimingFunction", true, "setAnimationTimingFunction", &ptr)) return;
  [CATransaction setAnimationTimingFunction:(__bridge CAMediaTimingFunction*)ptr];
  call.ReturnUndefined();
}
static void Transaction_Static_setCompletionBlock(nacre::NativeCall& call, void*) {
  int64_t blockId = 0;
  if (!call.AsInt64(0, "blockId", &blockId)) return;
  if (blockId <= 0) {
    [CATransaction setCompletionBlock:nil];
  } else {
    [CATransaction setCompletionBlock:^{
      NacreCallBlockLater(static_cast<NSInteger>(blockId), @"[]");
    }];
  }
  call.ReturnUndefined();
}

// ---- NSAnimationContext ----

static void AnimationContext_Static_currentContext_Get(nacre::NativeCall& call, void*) {
  call.ReturnNative({NacreKeep(NSAnimationContext.currentContext), "NSAnimationContext"});
}
static void AnimationContext_Static_beginGrouping(nacre::NativeCall& call, void*) {
  [NSAnimationContext beginGrouping];
  call.ReturnUndefined();
}
static void AnimationContext_Static_endGrouping(nacre::NativeCall& call, void*) {
  [NSAnimationContext endGrouping];
  call.ReturnUndefined();
}
static void AnimationContext_Static_runAnimationGroup(nacre::NativeCall& call, void*) {
  int64_t changesId = 0;
  int64_t doneId = 0;
  if (!call.AsInt64(0, "changesId", &changesId) || !call.AsInt64(1, "doneId", &doneId)) return;
  [NSAnimationContext runAnimationGroup:^(NSAnimationContext* ctx) {
    (void)ctx;
    NacreCallBlock(static_cast<NSInteger>(changesId), @"[]");
  } completionHandler:^{
    NacreCallBlockLater(static_cast<NSInteger>(doneId), @"[]");
  }];
  call.ReturnUndefined();
}

// ---- CADisplayLink ----

static bool RunLoopModeFromCall(nacre::NativeCall& call, NSRunLoopMode* out, const char* what) {
  *out = NSDefaultRunLoopMode;
  if (call.ArgCount() < 2 || call.IsNullOrUndefined(1)) return true;
  if (!call.IsObjectValue(call.Arg(1))) {
    call.ThrowTypeError(std::string(what) + " options must be an object");
    return false;
  }
  if (!call.HasField(1, "forMode")) return true;
  nacre::JsValue mv = call.Field(call.Arg(1), "forMode");
  if (call.DescribeValue(mv) == "undefined" || call.DescribeValue(mv) == "null") return true;
  std::string modeName;
  if (!call.ReadStringField(call.Arg(1), "forMode", &modeName)) return false;
  if (modeName == "default") { *out = NSDefaultRunLoopMode; return true; }
  if (modeName == "common") { *out = NSRunLoopCommonModes; return true; }
  call.ThrowTypeError("unknown NSRunLoopMode '" + modeName + "'; expected default or common");
  return false;
}

static void DisplayLink_addToRunLoop(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "addToRunLoop");
  if (!raw) return;
  void* rlPtr = nullptr;
  if (!call.AsNative(0, "NSRunLoop", false, "addToRunLoop", &rlPtr)) return;
  NSRunLoopMode mode = NSDefaultRunLoopMode;
  if (!RunLoopModeFromCall(call, &mode, "addToRunLoop")) return;
  CADisplayLink* link = (__bridge CADisplayLink*)raw;
  [link addToRunLoop:(__bridge NSRunLoop*)rlPtr forMode:mode];
  call.OwnOneOn(call.Arg(0), "displayLinks", call.Self());
  call.ReturnUndefined();
}

static void DisplayLink_removeFromRunLoop(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "removeFromRunLoop");
  if (!raw) return;
  void* rlPtr = nullptr;
  if (!call.AsNative(0, "NSRunLoop", false, "removeFromRunLoop", &rlPtr)) return;
  NSRunLoopMode mode = NSDefaultRunLoopMode;
  if (!RunLoopModeFromCall(call, &mode, "removeFromRunLoop")) return;
  CADisplayLink* link = (__bridge CADisplayLink*)raw;
  [link removeFromRunLoop:(__bridge NSRunLoop*)rlPtr forMode:mode];
  call.DisownOn(call.Arg(0), "displayLinks", call.Self());
  call.ReturnUndefined();
}

static void DisplayLink_invalidate(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "invalidate");
  if (!raw) return;
  [(__bridge CADisplayLink*)raw invalidate];
  call.ReturnUndefined();
}

// ---- Events subscribe ----

static NacreSubscribed AnimSubscribe(id object, NSString* type, BOOL on, std::string* error) {
  (void)error;
  if ([object isKindOfClass:CAAnimation.class]) {
    BOOL isStart = [type isEqualToString:@"start"];
    BOOL isStop = [type isEqualToString:@"stop"];
    if (!isStart && !isStop) return NacreSubscribed::UnknownEvent;
    CAAnimation* anim = (CAAnimation*)object;
    NacreAnimDelegate* del = objc_getAssociatedObject(anim, kNacreAnimDelegateKey);
    if (del == nil && on) {
      del = [NacreAnimDelegate new];
      del.origin = anim;
      anim.delegate = del;
      objc_setAssociatedObject(anim, kNacreAnimDelegateKey, del, OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
    if (del != nil) {
      if (isStart) del.wantStart = on;
      if (isStop) del.wantStop = on;
      if (!del.wantStart && !del.wantStop) {
        if (anim.delegate == del) anim.delegate = nil;
        objc_setAssociatedObject(anim, kNacreAnimDelegateKey, nil, OBJC_ASSOCIATION_RETAIN_NONATOMIC);
      }
    }
    return NacreSubscribed::Handled;
  }
  if ([object isKindOfClass:CADisplayLink.class]) {
    if (![type isEqualToString:@"tick"]) return NacreSubscribed::UnknownEvent;
    NacreAnimDisplayLinkTarget* target = objc_getAssociatedObject(object, kNacreAnimDisplayLinkTargetKey);
    if (target != nil) target.subscribed = on;
    return NacreSubscribed::Handled;
  }
  return NacreSubscribed::NotMine;
}

}  // namespace nacre_bridge

@interface NacreAnimBridgeRegistration : NSObject
@end
@implementation NacreAnimBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "CAMediaTimingFunction", {},
      {{"controlPointAtIndex", TimingFunction_controlPointAtIndex, nullptr}}, {},
      {
          {"functionWithName", TimingFunction_Static_functionWithName, nullptr},
          {"functionWithControlPoints", TimingFunction_Static_functionWithControlPoints, nullptr},
      });

  NacreExtendNativeClass(
      "CAAnimation",
      {{"fillMode", Animation_fillMode_Get, Animation_fillMode_Set, nullptr}},
      {});

  NacreExtendNativeClass(
      "CABasicAnimation",
      {
          {"fromValue", Basic_fromValue_Get, Basic_fromValue_Set, nullptr},
          {"toValue", Basic_toValue_Get, Basic_toValue_Set, nullptr},
          {"byValue", Basic_byValue_Get, Basic_byValue_Set, nullptr},
      },
      {}, {},
      {{"animationWithKeyPath", Basic_Static_animationWithKeyPath, nullptr}});

  NacreExtendNativeClass(
      "CASpringAnimation", {}, {}, {},
      {
          {"animationWithKeyPath", Spring_Static_animationWithKeyPath, nullptr},
          {"animationWithPerceptualDuration", Spring_Static_animationWithPerceptualDuration, nullptr},
      });

  NacreExtendNativeClass(
      "CAKeyframeAnimation",
      {
          {"values", Keyframe_values_Get, Keyframe_values_Set, nullptr},
          {"path", Keyframe_path_Get, Keyframe_path_Set, nullptr},
          {"keyTimes", Keyframe_keyTimes_Get, Keyframe_keyTimes_Set, nullptr},
          {"timingFunctions", Keyframe_timingFunctions_Get, Keyframe_timingFunctions_Set, nullptr},
          {"calculationMode", Keyframe_calculationMode_Get, Keyframe_calculationMode_Set, nullptr},
          {"rotationMode", Keyframe_rotationMode_Get, Keyframe_rotationMode_Set, nullptr},
      },
      {}, {},
      {{"animationWithKeyPath", Keyframe_Static_animationWithKeyPath, nullptr}});

  NacreExtendNativeClass(
      "CAAnimationGroup",
      {{"animations", Group_animations_Get, Group_animations_Set, nullptr}},
      {});

  NacreExtendNativeClass(
      "CATransaction", {}, {}, {},
      {
          {"begin", Transaction_Static_begin, nullptr},
          {"commit", Transaction_Static_commit, nullptr},
          {"flush", Transaction_Static_flush, nullptr},
          {"disableActions", Transaction_Static_disableActions, nullptr},
          {"setDisableActions", Transaction_Static_setDisableActions, nullptr},
          {"animationDuration", Transaction_Static_animationDuration, nullptr},
          {"setAnimationDuration", Transaction_Static_setAnimationDuration, nullptr},
          {"animationTimingFunction", Transaction_Static_animationTimingFunction, nullptr},
          {"setAnimationTimingFunction", Transaction_Static_setAnimationTimingFunction, nullptr},
          {"setCompletionBlock", Transaction_Static_setCompletionBlock, nullptr},
      });

  NacreExtendNativeClass(
      "NSAnimationContext", {}, {},
      {{"currentContext", AnimationContext_Static_currentContext_Get, nullptr, nullptr}},
      {
          {"beginGrouping", AnimationContext_Static_beginGrouping, nullptr},
          {"endGrouping", AnimationContext_Static_endGrouping, nullptr},
          {"runAnimationGroup", AnimationContext_Static_runAnimationGroup, nullptr},
      });

  NacreExtendNativeClass(
      "CADisplayLink", {},
      {
          {"addToRunLoop", DisplayLink_addToRunLoop, nullptr},
          {"removeFromRunLoop", DisplayLink_removeFromRunLoop, nullptr},
          {"invalidate", DisplayLink_invalidate, nullptr},
      });

  NacreDomain d;
  d.name = "anim";
  d.classes = {CAAnimation.class, CADisplayLink.class};
  d.subscribe = AnimSubscribe;
  NacreRegisterDomain(d);
}
@end
