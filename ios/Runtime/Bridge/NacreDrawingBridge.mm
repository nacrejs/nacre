// Handwritten C++ native bindings and extensions for the drawing domain:
//   - UIBezierPath.bezierPathWithRoundedRect (static, overloaded options)
//   - CAGradientLayer.colors (pure UIColor[] | null), locations (number[] | null), type (string enum)
//   - CAShapeLayer.path (CGPathRef <-> UIBezierPath with JS identity mirror),
//     fillRule / lineCap / lineJoin (string enums), lineDashPattern (number[] | null)
#import "NacreBridge.h"

namespace nacre_bridge {

static void* RequireDrawingSelf(nacre::NativeCall& call, const char* what) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(call.IsInstance()
        ? std::string(what) + ": this object is not connected to a scene yet"
        : std::string(what) + ": Illegal invocation");
    return nullptr;
  }
  return raw;
}

static UIView* DrawingOwningView(CALayer* layer) {
  for (CALayer* up = layer; up != nil; up = up.superlayer) {
    id delegate = up.delegate;
    if ([delegate isKindOfClass:UIView.class]) return (UIView*)delegate;
  }
  return nil;
}

static CGColorRef ResolvedDrawingCGColor(UIColor* color, CALayer* layer) {
  if (color == nil) return NULL;
  UIView* view = DrawingOwningView(layer);
  if (view != nil) color = [color resolvedColorWithTraitCollection:view.traitCollection];
  return color.CGColor;
}

static void ReturnNumberArrayOrNull(nacre::NativeCall& call, NSArray<NSNumber*>* values) {
  if (values == nil) {
    call.ReturnNull();
    return;
  }
  std::vector<double> out;
  out.reserve(values.count);
  for (NSNumber* n in values) out.push_back(n.doubleValue);
  call.ReturnDoubleArray(out);
}

static bool ReadNumberArrayOrNull(nacre::NativeCall& call, const char* name, bool* is_null,
                                  NSArray<NSNumber*>* __strong* out) {
  std::vector<double> vals;
  if (!call.AsDoubleArray(0, name, true, is_null, &vals)) return false;
  if (*is_null) {
    *out = nil;
    return true;
  }
  NSMutableArray<NSNumber*>* arr = [NSMutableArray arrayWithCapacity:vals.size()];
  for (double v : vals) [arr addObject:@(v)];
  *out = [arr copy];
  return true;
}

static void ReturnStringEnum(nacre::NativeCall& call, NSString* name) {
  if (name == nil) call.ReturnNull();
  else call.ReturnString(name.UTF8String);
}

static NSString* ParseStringEnumOrWarn(nacre::NativeCall& call, const char* prop_name,
                                       NSString* (*from_name)(NSString*),
                                       NSString* (*expected_names)(void)) {
  std::string val_name;
  if (!call.AsString(0, &val_name)) return nil;
  NSString* resolved = from_name(@(val_name.c_str()));
  if (resolved == nil) {
    call.Warn("unknown enum value '" + val_name + "' for " + std::string(prop_name) +
              "; expected one of " + std::string(expected_names().UTF8String) + ", ignored");
    return nil;
  }
  return resolved;
}

// ---- UIBezierPath ----

static void BezierPath_Static_bezierPathWithRoundedRect(nacre::NativeCall& call, void*) {
  nacre::JsValue rect_obj = call.Arg(0);
  double rx = 0.0;
  double ry = 0.0;
  double rw = 0.0;
  double rh = 0.0;
  if (!call.ReadDoubleField(rect_obj, "x", "bezierPathWithRoundedRect.x", &rx)) return;
  if (!call.ReadDoubleField(rect_obj, "y", "bezierPathWithRoundedRect.y", &ry)) return;
  if (!call.ReadDoubleField(rect_obj, "width", "bezierPathWithRoundedRect.width", &rw)) return;
  if (!call.ReadDoubleField(rect_obj, "height", "bezierPathWithRoundedRect.height", &rh)) return;
  CGRect rect = CGRectMake(rx, ry, rw, rh);

  if (call.HasField(1, "byRoundingCorners")) {
    std::vector<std::string> corner_names;
    if (!call.ReadStringArrayField(call.Arg(1), "byRoundingCorners", "byRoundingCorners",
                                   &corner_names)) {
      return;
    }
    NSMutableArray<NSString*>* arr = [NSMutableArray arrayWithCapacity:corner_names.size()];
    for (const std::string& n : corner_names) [arr addObject:@(n.c_str())];
    UIRectCorner corners = 0;
    id bad = nil;
    if (!RectCornerFromNames(arr, &corners, &bad)) {
      std::string err = bad != nil
          ? EnumError(@"byRoundingCorners", bad, NamesForRectCorner())
          : [NSString stringWithFormat:@"byRoundingCorners needs an array of names; expected any of: %@",
                                       NamesForRectCorner()].UTF8String;
      call.ThrowTypeError(err);
      return;
    }
    if (!call.HasField(1, "cornerRadii")) {
      call.ThrowTypeError("bezierPathWithRoundedRect needs { byRoundingCorners, cornerRadii }");
      return;
    }
    nacre::JsValue radii_obj = call.Field(call.Arg(1), "cornerRadii");
    double rad_w = 0.0;
    double rad_h = 0.0;
    if (!call.ReadDoubleField(radii_obj, "width", "cornerRadii.width", &rad_w)) return;
    if (!call.ReadDoubleField(radii_obj, "height", "cornerRadii.height", &rad_h)) return;
    UIBezierPath* path = [UIBezierPath bezierPathWithRoundedRect:rect
                                               byRoundingCorners:corners
                                                     cornerRadii:CGSizeMake(rad_w, rad_h)];
    call.ReturnNative({NacreKeep(path), "UIBezierPath"});
    return;
  }

  if (call.HasField(1, "cornerRadius")) {
    double radius = 0.0;
    if (!call.ReadDoubleField(call.Arg(1), "cornerRadius", "cornerRadius", &radius)) return;
    UIBezierPath* path = [UIBezierPath bezierPathWithRoundedRect:rect
                                                    cornerRadius:static_cast<CGFloat>(radius)];
    call.ReturnNative({NacreKeep(path), "UIBezierPath"});
    return;
  }

  call.ThrowTypeError("bezierPathWithRoundedRect needs { cornerRadius } or { byRoundingCorners, cornerRadii }");
}

// ---- CAGradientLayer ----

static void GradientLayer_colors_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDrawingSelf(call, "colors");
  if (!raw) return;
  CAGradientLayer* layer = (__bridge CAGradientLayer*)raw;
  NSArray* native_colors = layer.colors;
  if (native_colors == nil) {
    call.ReturnNull();
    return;
  }
  std::vector<nacre::NativeObjectRef> refs;
  refs.reserve(native_colors.count);
  for (id c in native_colors) {
    CGColorRef cg = (__bridge CGColorRef)c;
    refs.push_back({NacreKeep([UIColor colorWithCGColor:cg]), "UIColor"});
  }
  call.ReturnNativeArray(refs);
}

static void GradientLayer_colors_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireDrawingSelf(call, "colors");
  if (!raw) return;
  CAGradientLayer* layer = (__bridge CAGradientLayer*)raw;
  bool is_null = false;
  std::vector<nacre::JsValue> items;
  if (!call.AsJsArray(0, "colors", true, &is_null, &items)) return;
  if (is_null) {
    layer.colors = nil;
    call.OwnAll("colors", {});
    return;
  }
  NSMutableArray* list = [NSMutableArray arrayWithCapacity:items.size()];
  for (size_t i = 0; i < items.size(); ++i) {
    void* color_ptr = nullptr;
    std::string what = "colors[" + std::to_string(i) + "]";
    if (!call.AsNativeValue(items[i], "UIColor", false, what.c_str(), &color_ptr)) return;
    UIColor* color = (__bridge UIColor*)color_ptr;
    [list addObject:(__bridge id)ResolvedDrawingCGColor(color, layer)];
  }
  layer.colors = list;
  call.OwnAll("colors", items);
}

static void GradientLayer_locations_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDrawingSelf(call, "locations");
  if (!raw) return;
  CAGradientLayer* layer = (__bridge CAGradientLayer*)raw;
  ReturnNumberArrayOrNull(call, layer.locations);
}

static void GradientLayer_locations_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireDrawingSelf(call, "locations");
  if (!raw) return;
  CAGradientLayer* layer = (__bridge CAGradientLayer*)raw;
  bool is_null = false;
  NSArray<NSNumber*>* arr = nil;
  if (!ReadNumberArrayOrNull(call, "locations", &is_null, &arr)) return;
  layer.locations = arr;
}

static void GradientLayer_type_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDrawingSelf(call, "type");
  if (!raw) return;
  CAGradientLayer* layer = (__bridge CAGradientLayer*)raw;
  ReturnStringEnum(call, NameForGradientType(layer.type));
}

static void GradientLayer_type_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireDrawingSelf(call, "type");
  if (!raw) return;
  CAGradientLayer* layer = (__bridge CAGradientLayer*)raw;
  NSString* val = ParseStringEnumOrWarn(call, "type", GradientTypeFromName, NamesForGradientType);
  if (val != nil) layer.type = val;
}

// ---- CAShapeLayer ----

static void ShapeLayer_path_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDrawingSelf(call, "path");
  if (!raw) return;
  nacre::JsValue owned = call.OwnedValue("path");
  if (owned.opaque != nullptr) {
    call.ReturnValue(owned);
    return;
  }
  CAShapeLayer* shape = (__bridge CAShapeLayer*)raw;
  CGPathRef cg = shape.path;
  if (cg == NULL) {
    call.ReturnNull();
    return;
  }
  call.ReturnOwnedNative("path", {NacreKeep([UIBezierPath bezierPathWithCGPath:cg]), "UIBezierPath"});
}

static void ShapeLayer_path_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireDrawingSelf(call, "path");
  if (!raw) return;
  CAShapeLayer* shape = (__bridge CAShapeLayer*)raw;
  void* path_ptr = nullptr;
  if (!call.AsNativeSetter(0, "UIBezierPath", true, "path", &path_ptr)) return;
  UIBezierPath* path = (__bridge UIBezierPath*)path_ptr;
  shape.path = path.CGPath;
  call.Own("path", call.Arg(0));
}

static void ShapeLayer_fillRule_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDrawingSelf(call, "fillRule");
  if (!raw) return;
  CAShapeLayer* shape = (__bridge CAShapeLayer*)raw;
  ReturnStringEnum(call, NameForFillRule(shape.fillRule));
}

static void ShapeLayer_fillRule_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireDrawingSelf(call, "fillRule");
  if (!raw) return;
  CAShapeLayer* shape = (__bridge CAShapeLayer*)raw;
  NSString* val = ParseStringEnumOrWarn(call, "fillRule", FillRuleFromName, NamesForFillRule);
  if (val != nil) shape.fillRule = val;
}

static void ShapeLayer_lineCap_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDrawingSelf(call, "lineCap");
  if (!raw) return;
  CAShapeLayer* shape = (__bridge CAShapeLayer*)raw;
  ReturnStringEnum(call, NameForLineCap(shape.lineCap));
}

static void ShapeLayer_lineCap_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireDrawingSelf(call, "lineCap");
  if (!raw) return;
  CAShapeLayer* shape = (__bridge CAShapeLayer*)raw;
  NSString* val = ParseStringEnumOrWarn(call, "lineCap", LineCapFromName, NamesForLineCap);
  if (val != nil) shape.lineCap = val;
}

static void ShapeLayer_lineJoin_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDrawingSelf(call, "lineJoin");
  if (!raw) return;
  CAShapeLayer* shape = (__bridge CAShapeLayer*)raw;
  ReturnStringEnum(call, NameForLineJoin(shape.lineJoin));
}

static void ShapeLayer_lineJoin_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireDrawingSelf(call, "lineJoin");
  if (!raw) return;
  CAShapeLayer* shape = (__bridge CAShapeLayer*)raw;
  NSString* val = ParseStringEnumOrWarn(call, "lineJoin", LineJoinFromName, NamesForLineJoin);
  if (val != nil) shape.lineJoin = val;
}

static void ShapeLayer_lineDashPattern_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDrawingSelf(call, "lineDashPattern");
  if (!raw) return;
  CAShapeLayer* shape = (__bridge CAShapeLayer*)raw;
  ReturnNumberArrayOrNull(call, shape.lineDashPattern);
}

static void ShapeLayer_lineDashPattern_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireDrawingSelf(call, "lineDashPattern");
  if (!raw) return;
  CAShapeLayer* shape = (__bridge CAShapeLayer*)raw;
  bool is_null = false;
  NSArray<NSNumber*>* arr = nil;
  if (!ReadNumberArrayOrNull(call, "lineDashPattern", &is_null, &arr)) return;
  shape.lineDashPattern = arr;
}

}  // namespace nacre_bridge

@interface NacreDrawingBridgeRegistration : NSObject
@end
@implementation NacreDrawingBridgeRegistration
+ (void)load {
  nacre_bridge::NacreExtendNativeClass(
      "UIBezierPath",
      {},
      {},
      {},
      {
          {"bezierPathWithRoundedRect",
           nacre_bridge::BezierPath_Static_bezierPathWithRoundedRect, nullptr},
      });

  nacre_bridge::NacreExtendNativeClass(
      "CAGradientLayer",
      {
          {"colors", nacre_bridge::GradientLayer_colors_Get,
           nacre_bridge::GradientLayer_colors_Set, nullptr},
          {"locations", nacre_bridge::GradientLayer_locations_Get,
           nacre_bridge::GradientLayer_locations_Set, nullptr},
          {"type", nacre_bridge::GradientLayer_type_Get,
           nacre_bridge::GradientLayer_type_Set, nullptr},
      },
      {}, {}, {});

  nacre_bridge::NacreExtendNativeClass(
      "CAShapeLayer",
      {
          {"path", nacre_bridge::ShapeLayer_path_Get,
           nacre_bridge::ShapeLayer_path_Set, nullptr},
          {"fillRule", nacre_bridge::ShapeLayer_fillRule_Get,
           nacre_bridge::ShapeLayer_fillRule_Set, nullptr},
          {"lineCap", nacre_bridge::ShapeLayer_lineCap_Get,
           nacre_bridge::ShapeLayer_lineCap_Set, nullptr},
          {"lineJoin", nacre_bridge::ShapeLayer_lineJoin_Get,
           nacre_bridge::ShapeLayer_lineJoin_Set, nullptr},
          {"lineDashPattern", nacre_bridge::ShapeLayer_lineDashPattern_Get,
           nacre_bridge::ShapeLayer_lineDashPattern_Set, nullptr},
      },
      {}, {}, {});
}
@end
