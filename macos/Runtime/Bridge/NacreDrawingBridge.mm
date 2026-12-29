// Handwritten bridges for NSBezierPath, CAShapeLayer, CAGradientLayer, and CATextLayer on macOS.
#import "NacreBridge.h"
#import <CoreText/CoreText.h>

namespace nacre_bridge {

static bool ReadRectVal(nacre::NativeCall& call, nacre::JsValue obj, const char* what, CGRect* out) {
  if (!call.IsObjectValue(obj)) {
    call.ThrowTypeError(std::string(what) + " must be a CGRect");
    return false;
  }
  double x = 0, y = 0, w = 0, h = 0;
  if (!call.ReadDoubleField(obj, "x", (std::string(what) + ".x").c_str(), &x)) return false;
  if (!call.ReadDoubleField(obj, "y", (std::string(what) + ".y").c_str(), &y)) return false;
  if (!call.ReadDoubleField(obj, "width", (std::string(what) + ".width").c_str(), &w)) return false;
  if (!call.ReadDoubleField(obj, "height", (std::string(what) + ".height").c_str(), &h)) return false;
  *out = CGRectMake(x, y, w, h);
  return true;
}

// ---- NSBezierPath ----

static void BezierPath_Static_bezierPathWithRect(nacre::NativeCall& call, void*) {
  CGRect rect;
  if (!ReadRectVal(call, call.Arg(0), "bezierPathWithRect", &rect)) return;
  call.ReturnNative({NacreKeep([NSBezierPath bezierPathWithRect:rect]), "NSBezierPath"});
}

static void BezierPath_Static_bezierPathWithOvalInRect(nacre::NativeCall& call, void*) {
  CGRect rect;
  if (!ReadRectVal(call, call.Arg(0), "bezierPathWithOvalInRect", &rect)) return;
  call.ReturnNative({NacreKeep([NSBezierPath bezierPathWithOvalInRect:rect]), "NSBezierPath"});
}

static void BezierPath_Static_bezierPathWithRoundedRect(nacre::NativeCall& call, void*) {
  CGRect rect;
  if (!ReadRectVal(call, call.Arg(0), "bezierPathWithRoundedRect", &rect)) return;
  if (call.ArgCount() < 2 || !call.HasField(1, "xRadius") || !call.HasField(1, "yRadius")) {
    call.ThrowTypeError("bezierPathWithRoundedRect requires { xRadius, yRadius }");
    return;
  }
  double xr = 0, yr = 0;
  if (!call.ReadDoubleField(call.Arg(1), "xRadius", "xRadius", &xr)) return;
  if (!call.ReadDoubleField(call.Arg(1), "yRadius", "yRadius", &yr)) return;
  NSBezierPath* bp = [NSBezierPath bezierPathWithRoundedRect:rect xRadius:xr yRadius:yr];
  call.ReturnNative({NacreKeep(bp), "NSBezierPath"});
}

static void BezierPath_CurveImpl(nacre::NativeCall& call, bool relative, const char* what) {
  auto* raw = RequireBridgeSelf(call, what);
  if (!raw) return;
  NSBezierPath* bp = (__bridge NSBezierPath*)raw;
  CGPoint endPt = CGPointZero;
  if (!ReadBridgeCGPointValue(call, call.Arg(0), what, &endPt, true)) return;
  if (call.ArgCount() < 2 || !call.HasField(1, "controlPoint1") || !call.HasField(1, "controlPoint2")) {
    call.ThrowTypeError(std::string(what) + " requires { controlPoint1, controlPoint2 }");
    return;
  }
  CGPoint cp1 = CGPointZero, cp2 = CGPointZero;
  if (!ReadBridgeCGPointValue(call, call.Field(call.Arg(1), "controlPoint1"), "controlPoint1", &cp1, true)) return;
  if (!ReadBridgeCGPointValue(call, call.Field(call.Arg(1), "controlPoint2"), "controlPoint2", &cp2, true)) return;
  if (relative) [bp relativeCurveToPoint:endPt controlPoint1:cp1 controlPoint2:cp2];
  else [bp curveToPoint:endPt controlPoint1:cp1 controlPoint2:cp2];
  call.ReturnUndefined();
}

static void BezierPath_curveToPoint(nacre::NativeCall& call, void*) {
  BezierPath_CurveImpl(call, false, "curveToPoint");
}

static void BezierPath_relativeCurveToPoint(nacre::NativeCall& call, void*) {
  BezierPath_CurveImpl(call, true, "relativeCurveToPoint");
}

static void BezierPath_appendBezierPathWithRoundedRect(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "appendBezierPathWithRoundedRect");
  if (!raw) return;
  CGRect rect;
  if (!ReadRectVal(call, call.Arg(0), "appendBezierPathWithRoundedRect", &rect)) return;
  if (call.ArgCount() < 2 || !call.HasField(1, "xRadius") || !call.HasField(1, "yRadius")) {
    call.ThrowTypeError("appendBezierPathWithRoundedRect requires { xRadius, yRadius }");
    return;
  }
  double xr = 0, yr = 0;
  if (!call.ReadDoubleField(call.Arg(1), "xRadius", "xRadius", &xr)) return;
  if (!call.ReadDoubleField(call.Arg(1), "yRadius", "yRadius", &yr)) return;
  [(__bridge NSBezierPath*)raw appendBezierPathWithRoundedRect:rect xRadius:xr yRadius:yr];
  call.ReturnUndefined();
}

static void BezierPath_appendBezierPathWithArcWithCenter(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "appendBezierPathWithArcWithCenter");
  if (!raw) return;
  CGPoint center = CGPointZero;
  if (!ReadBridgeCGPointValue(call, call.Arg(0), "center", &center, true)) return;
  if (call.ArgCount() < 2 || !call.HasField(1, "radius") ||
      !call.HasField(1, "startAngle") || !call.HasField(1, "endAngle")) {
    call.ThrowTypeError("appendBezierPathWithArcWithCenter requires { radius, startAngle, endAngle }");
    return;
  }
  double radius = 0, startA = 0, endA = 0;
  bool clockwise = false;
  if (!call.ReadDoubleField(call.Arg(1), "radius", "radius", &radius)) return;
  if (!call.ReadDoubleField(call.Arg(1), "startAngle", "startAngle", &startA)) return;
  if (!call.ReadDoubleField(call.Arg(1), "endAngle", "endAngle", &endA)) return;
  call.ReadBoolField(call.Arg(1), "clockwise", false, &clockwise);
  [(__bridge NSBezierPath*)raw appendBezierPathWithArcWithCenter:center
                                                          radius:radius
                                                      startAngle:startA
                                                        endAngle:endA
                                                       clockwise:clockwise ? YES : NO];
  call.ReturnUndefined();
}

static void BezierPath_setLineDash(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "setLineDash");
  if (!raw) return;
  NSBezierPath* bp = (__bridge NSBezierPath*)raw;
  bool isNull = false;
  std::vector<double> pattern;
  if (!call.AsDoubleArray(0, "pattern", true, &isNull, &pattern)) return;
  double phase = 0.0;
  if (call.ArgCount() >= 2 && !call.IsNullOrUndefined(1) && call.HasField(1, "phase")) {
    if (!call.ReadDoubleField(call.Arg(1), "phase", "phase", &phase)) return;
  }
  if (isNull || pattern.empty()) {
    [bp setLineDash:nullptr count:0 phase:phase];
  } else {
    std::vector<CGFloat> cgPattern(pattern.begin(), pattern.end());
    [bp setLineDash:cgPattern.data() count:static_cast<NSInteger>(cgPattern.size()) phase:phase];
  }
  call.ReturnUndefined();
}

static void BezierPath_getLineDash(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "getLineDash");
  if (!raw) return;
  NSBezierPath* bp = (__bridge NSBezierPath*)raw;
  NSInteger count = 0;
  CGFloat phase = 0;
  [bp getLineDash:nullptr count:&count phase:&phase];
  NSMutableArray<NSNumber*>* arr = [NSMutableArray arrayWithCapacity:count > 0 ? count : 0];
  if (count > 0) {
    std::vector<CGFloat> buf(static_cast<size_t>(count));
    [bp getLineDash:buf.data() count:&count phase:&phase];
    for (NSInteger i = 0; i < count; i++) [arr addObject:@(buf[static_cast<size_t>(i)])];
  }
  call.ReturnJson(EncodeJSON(@{@"pattern": arr, @"phase": @(phase)}));
}

// ---- CAShapeLayer ----

static CAShapeLayerFillRule FillRuleFromName(const std::string& s, bool* ok) {
  *ok = true;
  if (s == "nonZero") return kCAFillRuleNonZero;
  if (s == "evenOdd") return kCAFillRuleEvenOdd;
  *ok = false;
  return kCAFillRuleNonZero;
}

static const char* NameForFillRule(CAShapeLayerFillRule r) {
  return [r isEqualToString:kCAFillRuleEvenOdd] ? "evenOdd" : "nonZero";
}

static CAShapeLayerLineCap LineCapFromName(const std::string& s, bool* ok) {
  *ok = true;
  if (s == "butt") return kCALineCapButt;
  if (s == "round") return kCALineCapRound;
  if (s == "square") return kCALineCapSquare;
  *ok = false;
  return kCALineCapButt;
}

static const char* NameForLineCap(CAShapeLayerLineCap c) {
  if ([c isEqualToString:kCALineCapRound]) return "round";
  if ([c isEqualToString:kCALineCapSquare]) return "square";
  return "butt";
}

static CAShapeLayerLineJoin LineJoinFromName(const std::string& s, bool* ok) {
  *ok = true;
  if (s == "miter") return kCALineJoinMiter;
  if (s == "round") return kCALineJoinRound;
  if (s == "bevel") return kCALineJoinBevel;
  *ok = false;
  return kCALineJoinMiter;
}

static const char* NameForLineJoin(CAShapeLayerLineJoin j) {
  if ([j isEqualToString:kCALineJoinRound]) return "round";
  if ([j isEqualToString:kCALineJoinBevel]) return "bevel";
  return "miter";
}

static void ShapeLayer_path_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "path");
  if (!raw) return;
  CGPathRef cg = ((__bridge CAShapeLayer*)raw).path;
  if (cg == nullptr) call.ReturnNull();
  else call.ReturnNative({NacreKeep([NSBezierPath bezierPathWithCGPath:cg]), "NSBezierPath"});
}

static void ShapeLayer_path_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "path");
  if (!raw) return;
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "NSBezierPath", true, "path", &ptr)) return;
  NSBezierPath* bp = (__bridge NSBezierPath*)ptr;
  ((__bridge CAShapeLayer*)raw).path = bp != nil ? bp.CGPath : nullptr;
}

static void ShapeLayer_fillRule_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "fillRule");
  if (!raw) return;
  call.ReturnString(NameForFillRule(((__bridge CAShapeLayer*)raw).fillRule));
}

static void ShapeLayer_fillRule_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "fillRule");
  if (!raw) return;
  std::string s;
  if (!call.AsString(0, &s)) return;
  bool ok = false;
  CAShapeLayerFillRule v = FillRuleFromName(s, &ok);
  if (!ok) { call.Warn("unknown CAShapeLayerFillRule '" + s + "', ignored"); return; }
  ((__bridge CAShapeLayer*)raw).fillRule = v;
}

static void ShapeLayer_lineCap_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "lineCap");
  if (!raw) return;
  call.ReturnString(NameForLineCap(((__bridge CAShapeLayer*)raw).lineCap));
}

static void ShapeLayer_lineCap_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "lineCap");
  if (!raw) return;
  std::string s;
  if (!call.AsString(0, &s)) return;
  bool ok = false;
  CAShapeLayerLineCap v = LineCapFromName(s, &ok);
  if (!ok) { call.Warn("unknown CAShapeLayerLineCap '" + s + "', ignored"); return; }
  ((__bridge CAShapeLayer*)raw).lineCap = v;
}

static void ShapeLayer_lineJoin_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "lineJoin");
  if (!raw) return;
  call.ReturnString(NameForLineJoin(((__bridge CAShapeLayer*)raw).lineJoin));
}

static void ShapeLayer_lineJoin_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "lineJoin");
  if (!raw) return;
  std::string s;
  if (!call.AsString(0, &s)) return;
  bool ok = false;
  CAShapeLayerLineJoin v = LineJoinFromName(s, &ok);
  if (!ok) { call.Warn("unknown CAShapeLayerLineJoin '" + s + "', ignored"); return; }
  ((__bridge CAShapeLayer*)raw).lineJoin = v;
}

static void ShapeLayer_lineDashPattern_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "lineDashPattern");
  if (!raw) return;
  NSArray<NSNumber*>* list = ((__bridge CAShapeLayer*)raw).lineDashPattern;
  if (list == nil) {
    call.ReturnNull();
    return;
  }
  std::vector<double> out;
  out.reserve(list.count);
  for (NSNumber* n in list) out.push_back(n.doubleValue);
  call.ReturnDoubleArray(out);
}

static void ShapeLayer_lineDashPattern_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "lineDashPattern");
  if (!raw) return;
  bool isNull = false;
  std::vector<double> vals;
  if (!call.AsDoubleArray(0, "lineDashPattern", true, &isNull, &vals)) return;
  if (isNull) {
    ((__bridge CAShapeLayer*)raw).lineDashPattern = nil;
    return;
  }
  NSMutableArray<NSNumber*>* arr = [NSMutableArray arrayWithCapacity:vals.size()];
  for (double d : vals) [arr addObject:@(d)];
  ((__bridge CAShapeLayer*)raw).lineDashPattern = [arr copy];
}

// ---- CAGradientLayer ----

static CAGradientLayerType GradientTypeFromName(const std::string& s, bool* ok) {
  *ok = true;
  if (s == "axial") return kCAGradientLayerAxial;
  if (s == "radial") return kCAGradientLayerRadial;
  if (s == "conic") return kCAGradientLayerConic;
  *ok = false;
  return kCAGradientLayerAxial;
}

static const char* NameForGradientType(CAGradientLayerType t) {
  if ([t isEqualToString:kCAGradientLayerRadial]) return "radial";
  if ([t isEqualToString:kCAGradientLayerConic]) return "conic";
  return "axial";
}

static void GradientLayer_colors_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "colors");
  if (!raw) return;
  NSArray* colors = ((__bridge CAGradientLayer*)raw).colors;
  if (colors == nil) {
    call.ReturnNull();
    return;
  }
  std::vector<nacre::NativeObjectRef> refs;
  refs.reserve(colors.count);
  for (id item in colors) {
    if (CFGetTypeID((__bridge CFTypeRef)item) == CGColorGetTypeID()) {
      refs.push_back({NacreKeep([NSColor colorWithCGColor:(CGColorRef)item]), "NSColor"});
    }
  }
  call.ReturnNativeArray(refs);
}

static void GradientLayer_colors_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "colors");
  if (!raw) return;
  if (call.IsNullOrUndefined(0)) {
    ((__bridge CAGradientLayer*)raw).colors = nil;
    return;
  }
  std::vector<void*> ptrs;
  if (!call.AsNativeArray(0, "NSColor", "colors", &ptrs)) return;
  NSMutableArray* arr = [NSMutableArray arrayWithCapacity:ptrs.size()];
  for (void* p : ptrs) {
    NSColor* c = (__bridge NSColor*)p;
    [arr addObject:(__bridge id)c.CGColor];
  }
  ((__bridge CAGradientLayer*)raw).colors = [arr copy];
}

static void GradientLayer_locations_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "locations");
  if (!raw) return;
  NSArray<NSNumber*>* list = ((__bridge CAGradientLayer*)raw).locations;
  if (list == nil) { call.ReturnNull(); return; }
  std::vector<double> out;
  out.reserve(list.count);
  for (NSNumber* n in list) out.push_back(n.doubleValue);
  call.ReturnDoubleArray(out);
}

static void GradientLayer_locations_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "locations");
  if (!raw) return;
  bool isNull = false;
  std::vector<double> vals;
  if (!call.AsDoubleArray(0, "locations", true, &isNull, &vals)) return;
  if (isNull) {
    ((__bridge CAGradientLayer*)raw).locations = nil;
    return;
  }
  NSMutableArray<NSNumber*>* arr = [NSMutableArray arrayWithCapacity:vals.size()];
  for (double d : vals) [arr addObject:@(d)];
  ((__bridge CAGradientLayer*)raw).locations = [arr copy];
}

static void GradientLayer_type_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "type");
  if (!raw) return;
  call.ReturnString(NameForGradientType(((__bridge CAGradientLayer*)raw).type));
}

static void GradientLayer_type_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "type");
  if (!raw) return;
  std::string s;
  if (!call.AsString(0, &s)) return;
  bool ok = false;
  CAGradientLayerType v = GradientTypeFromName(s, &ok);
  if (!ok) { call.Warn("unknown CAGradientLayerType '" + s + "', ignored"); return; }
  ((__bridge CAGradientLayer*)raw).type = v;
}

// ---- CATextLayer ----

static CATextLayerTruncationMode TruncationFromName(const std::string& s, bool* ok) {
  *ok = true;
  if (s == "none") return kCATruncationNone;
  if (s == "start") return kCATruncationStart;
  if (s == "end") return kCATruncationEnd;
  if (s == "middle") return kCATruncationMiddle;
  *ok = false;
  return kCATruncationNone;
}

static const char* NameForTruncation(CATextLayerTruncationMode m) {
  if ([m isEqualToString:kCATruncationStart]) return "start";
  if ([m isEqualToString:kCATruncationEnd]) return "end";
  if ([m isEqualToString:kCATruncationMiddle]) return "middle";
  return "none";
}

static CATextLayerAlignmentMode AlignmentFromName(const std::string& s, bool* ok) {
  *ok = true;
  if (s == "natural") return kCAAlignmentNatural;
  if (s == "left") return kCAAlignmentLeft;
  if (s == "right") return kCAAlignmentRight;
  if (s == "center") return kCAAlignmentCenter;
  if (s == "justified") return kCAAlignmentJustified;
  *ok = false;
  return kCAAlignmentNatural;
}

static const char* NameForAlignment(CATextLayerAlignmentMode m) {
  if ([m isEqualToString:kCAAlignmentLeft]) return "left";
  if ([m isEqualToString:kCAAlignmentRight]) return "right";
  if ([m isEqualToString:kCAAlignmentCenter]) return "center";
  if ([m isEqualToString:kCAAlignmentJustified]) return "justified";
  return "natural";
}

static void TextLayer_string_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "string");
  if (!raw) return;
  id val = ((__bridge CATextLayer*)raw).string;
  if (val == nil) {
    call.ReturnNull();
  } else if ([val isKindOfClass:NSAttributedString.class]) {
    call.ReturnNative({NacreKeep(val), "NSAttributedString"});
  } else if ([val isKindOfClass:NSString.class]) {
    call.ReturnUtf16(Utf16FromNSString((NSString*)val));
  } else {
    call.ReturnNull();
  }
}

static void TextLayer_string_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "string");
  if (!raw) return;
  CATextLayer* tl = (__bridge CATextLayer*)raw;
  if (call.IsNullOrUndefined(0)) {
    tl.string = nil;
    return;
  }
  nacre::JsValue v = call.Arg(0);
  if (call.IsStringValue(v)) {
    std::u16string u16;
    if (!call.AsUtf16Value(v, &u16)) return;
    tl.string = NSStringFromUtf16(u16);
    return;
  }
  void* attrPtr = nullptr;
  if (!call.AsNative(0, "NSAttributedString", false, "string", &attrPtr)) return;
  tl.string = (__bridge NSAttributedString*)attrPtr;
}

static void TextLayer_font_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "font");
  if (!raw) return;
  CFTypeRef f = ((__bridge CATextLayer*)raw).font;
  if (f == nullptr) { call.ReturnNull(); return; }
  if (CFGetTypeID(f) == CTFontGetTypeID()) {
    NSFont* font = (__bridge NSFont*)f;
    call.ReturnNative({NacreKeep(font), "NSFont"});
    return;
  }
  if (CFGetTypeID(f) == CFStringGetTypeID()) {
    NSFont* font = [NSFont fontWithName:(__bridge NSString*)f
                                   size:((__bridge CATextLayer*)raw).fontSize];
    if (font != nil) call.ReturnNative({NacreKeep(font), "NSFont"});
    else call.ReturnNull();
    return;
  }
  call.ReturnNull();
}

static void TextLayer_font_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "font");
  if (!raw) return;
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "NSFont", true, "font", &ptr)) return;
  ((__bridge CATextLayer*)raw).font = ptr != nullptr ? (__bridge CTFontRef)(__bridge NSFont*)ptr : nullptr;
}

static void TextLayer_truncationMode_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "truncationMode");
  if (!raw) return;
  call.ReturnString(NameForTruncation(((__bridge CATextLayer*)raw).truncationMode));
}

static void TextLayer_truncationMode_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "truncationMode");
  if (!raw) return;
  std::string s;
  if (!call.AsString(0, &s)) return;
  bool ok = false;
  CATextLayerTruncationMode v = TruncationFromName(s, &ok);
  if (!ok) { call.Warn("unknown CATextLayerTruncationMode '" + s + "', ignored"); return; }
  ((__bridge CATextLayer*)raw).truncationMode = v;
}

static void TextLayer_alignmentMode_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "alignmentMode");
  if (!raw) return;
  call.ReturnString(NameForAlignment(((__bridge CATextLayer*)raw).alignmentMode));
}

static void TextLayer_alignmentMode_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "alignmentMode");
  if (!raw) return;
  std::string s;
  if (!call.AsString(0, &s)) return;
  bool ok = false;
  CATextLayerAlignmentMode v = AlignmentFromName(s, &ok);
  if (!ok) { call.Warn("unknown CATextLayerAlignmentMode '" + s + "', ignored"); return; }
  ((__bridge CATextLayer*)raw).alignmentMode = v;
}

}  // namespace nacre_bridge

@interface NacreDrawingBridgeRegistration : NSObject
@end
@implementation NacreDrawingBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "NSBezierPath", {},
      {
          {"curveToPoint", BezierPath_curveToPoint, nullptr},
          {"relativeCurveToPoint", BezierPath_relativeCurveToPoint, nullptr},
          {"appendBezierPathWithRoundedRect", BezierPath_appendBezierPathWithRoundedRect, nullptr},
          {"appendBezierPathWithArcWithCenter", BezierPath_appendBezierPathWithArcWithCenter, nullptr},
          {"setLineDash", BezierPath_setLineDash, nullptr},
          {"getLineDash", BezierPath_getLineDash, nullptr},
      },
      {},
      {
          {"bezierPathWithRect", BezierPath_Static_bezierPathWithRect, nullptr},
          {"bezierPathWithOvalInRect", BezierPath_Static_bezierPathWithOvalInRect, nullptr},
          {"bezierPathWithRoundedRect", BezierPath_Static_bezierPathWithRoundedRect, nullptr},
      });

  NacreExtendNativeClass(
      "CAShapeLayer",
      {
          {"path", ShapeLayer_path_Get, ShapeLayer_path_Set, nullptr},
          {"fillRule", ShapeLayer_fillRule_Get, ShapeLayer_fillRule_Set, nullptr},
          {"lineCap", ShapeLayer_lineCap_Get, ShapeLayer_lineCap_Set, nullptr},
          {"lineJoin", ShapeLayer_lineJoin_Get, ShapeLayer_lineJoin_Set, nullptr},
          {"lineDashPattern", ShapeLayer_lineDashPattern_Get, ShapeLayer_lineDashPattern_Set, nullptr},
      },
      {});

  NacreExtendNativeClass(
      "CAGradientLayer",
      {
          {"colors", GradientLayer_colors_Get, GradientLayer_colors_Set, nullptr},
          {"locations", GradientLayer_locations_Get, GradientLayer_locations_Set, nullptr},
          {"type", GradientLayer_type_Get, GradientLayer_type_Set, nullptr},
      },
      {});

  NacreExtendNativeClass(
      "CATextLayer",
      {
          {"string", TextLayer_string_Get, TextLayer_string_Set, nullptr},
          {"font", TextLayer_font_Get, TextLayer_font_Set, nullptr},
          {"truncationMode", TextLayer_truncationMode_Get, TextLayer_truncationMode_Set, nullptr},
          {"alignmentMode", TextLayer_alignmentMode_Get, TextLayer_alignmentMode_Set, nullptr},
      },
      {});
}
@end
