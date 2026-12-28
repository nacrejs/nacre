// Handwritten extensions for CALayer on macOS.
#import "NacreBridge.h"
#import <objc/runtime.h>

namespace nacre_bridge {

static const void* kNacreLayerContentsImageKey = &kNacreLayerContentsImageKey;

static NSString* ContentsGravityFromName(const std::string& s) {
  if (s == "center") return kCAGravityCenter;
  if (s == "top") return kCAGravityTop;
  if (s == "bottom") return kCAGravityBottom;
  if (s == "left") return kCAGravityLeft;
  if (s == "right") return kCAGravityRight;
  if (s == "topLeft") return kCAGravityTopLeft;
  if (s == "topRight") return kCAGravityTopRight;
  if (s == "bottomLeft") return kCAGravityBottomLeft;
  if (s == "bottomRight") return kCAGravityBottomRight;
  if (s == "resize") return kCAGravityResize;
  if (s == "resizeAspect") return kCAGravityResizeAspect;
  if (s == "resizeAspectFill") return kCAGravityResizeAspectFill;
  return nil;
}

static const char* NameForContentsGravity(CALayerContentsGravity g) {
  if ([g isEqualToString:kCAGravityCenter]) return "center";
  if ([g isEqualToString:kCAGravityTop]) return "top";
  if ([g isEqualToString:kCAGravityBottom]) return "bottom";
  if ([g isEqualToString:kCAGravityLeft]) return "left";
  if ([g isEqualToString:kCAGravityRight]) return "right";
  if ([g isEqualToString:kCAGravityTopLeft]) return "topLeft";
  if ([g isEqualToString:kCAGravityTopRight]) return "topRight";
  if ([g isEqualToString:kCAGravityBottomLeft]) return "bottomLeft";
  if ([g isEqualToString:kCAGravityBottomRight]) return "bottomRight";
  if ([g isEqualToString:kCAGravityResize]) return "resize";
  if ([g isEqualToString:kCAGravityResizeAspect]) return "resizeAspect";
  if ([g isEqualToString:kCAGravityResizeAspectFill]) return "resizeAspectFill";
  return "resize";
}

static NSString* CornerCurveFromName(const std::string& s) {
  if (s == "circular") return kCACornerCurveCircular;
  if (s == "continuous") return kCACornerCurveContinuous;
  return nil;
}

static const char* NameForCornerCurve(CALayerCornerCurve c) {
  if ([c isEqualToString:kCACornerCurveContinuous]) return "continuous";
  return "circular";
}

static void ReturnTransform3D(nacre::NativeCall& call, CATransform3D t) {
  double fields[16] = {
      t.m11, t.m12, t.m13, t.m14, t.m21, t.m22, t.m23, t.m24,
      t.m31, t.m32, t.m33, t.m34, t.m41, t.m42, t.m43, t.m44,
  };
  call.ReturnStruct("CATransform3D", fields, 16);
}

static bool ReadTransform3D(nacre::NativeCall& call, nacre::JsValue obj, const char* what,
                            CATransform3D* out) {
  if (!call.IsObjectValue(obj)) {
    call.ThrowTypeError(std::string(what) + " must be a CATransform3D");
    return false;
  }
  static const char* kKeys[16] = {
      "m11", "m12", "m13", "m14", "m21", "m22", "m23", "m24",
      "m31", "m32", "m33", "m34", "m41", "m42", "m43", "m44",
  };
  double v[16] = {};
  for (int i = 0; i < 16; i++) {
    std::string fieldWhat = std::string(what) + "." + kKeys[i];
    if (!call.ReadDoubleField(obj, kKeys[i], fieldWhat.c_str(), &v[i])) return false;
  }
  CATransform3D t;
  t.m11 = v[0];  t.m12 = v[1];  t.m13 = v[2];  t.m14 = v[3];
  t.m21 = v[4];  t.m22 = v[5];  t.m23 = v[6];  t.m24 = v[7];
  t.m31 = v[8];  t.m32 = v[9];  t.m33 = v[10]; t.m34 = v[11];
  t.m41 = v[12]; t.m42 = v[13]; t.m43 = v[14]; t.m44 = v[15];
  *out = t;
  return true;
}

static void Layer_transform_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "transform");
  if (!raw) return;
  ReturnTransform3D(call, ((__bridge CALayer*)raw).transform);
}

static void Layer_transform_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "transform");
  if (!raw) return;
  CATransform3D t;
  if (!ReadTransform3D(call, call.Arg(0), "transform", &t)) return;
  ((__bridge CALayer*)raw).transform = t;
}

static void Layer_sublayerTransform_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "sublayerTransform");
  if (!raw) return;
  ReturnTransform3D(call, ((__bridge CALayer*)raw).sublayerTransform);
}

static void Layer_sublayerTransform_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "sublayerTransform");
  if (!raw) return;
  CATransform3D t;
  if (!ReadTransform3D(call, call.Arg(0), "sublayerTransform", &t)) return;
  ((__bridge CALayer*)raw).sublayerTransform = t;
}

static void Layer_sublayers_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "sublayers");
  if (!raw) return;
  NSArray<CALayer*>* list = ((__bridge CALayer*)raw).sublayers ?: @[];
  std::vector<nacre::NativeObjectRef> refs;
  refs.reserve(list.count);
  for (CALayer* sub in list) refs.push_back({NacreKeep(sub), LayerClassName(sub)});
  call.ReturnNativeArray(refs);
}

static void Layer_contents_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "contents");
  if (!raw) return;
  CALayer* layer = (__bridge CALayer*)raw;
  id c = layer.contents;
  if (c == nil) {
    call.ReturnNull();
    return;
  }
  NSImage* associated = objc_getAssociatedObject(layer, kNacreLayerContentsImageKey);
  if (associated != nil) {
    call.ReturnNative({NacreKeep(associated), "NSImage"});
    return;
  }
  if (CFGetTypeID((__bridge CFTypeRef)c) == CGImageGetTypeID()) {
    NSImage* img = [[NSImage alloc] initWithCGImage:(CGImageRef)c size:NSZeroSize];
    call.ReturnNative({NacreKeep(img), "NSImage"});
    return;
  }
  call.ReturnNull();
}

static void Layer_contents_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "contents");
  if (!raw) return;
  CALayer* layer = (__bridge CALayer*)raw;
  void* imgPtr = nullptr;
  if (!call.AsNativeSetter(0, "NSImage", true, "contents", &imgPtr)) return;
  NSImage* img = (__bridge NSImage*)imgPtr;
  if (img == nil) {
    layer.contents = nil;
    objc_setAssociatedObject(layer, kNacreLayerContentsImageKey, nil,
                             OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    return;
  }
  CGImageRef cg = [img CGImageForProposedRect:nil context:nil hints:nil];
  layer.contents = (__bridge id)cg;
  objc_setAssociatedObject(layer, kNacreLayerContentsImageKey, img,
                           OBJC_ASSOCIATION_RETAIN_NONATOMIC);
}

static void Layer_contentsGravity_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "contentsGravity");
  if (!raw) return;
  call.ReturnString(NameForContentsGravity(((__bridge CALayer*)raw).contentsGravity));
}

static void Layer_contentsGravity_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "contentsGravity");
  if (!raw) return;
  std::string name;
  if (!call.AsString(0, &name)) return;
  NSString* g = ContentsGravityFromName(name);
  if (g == nil) {
    call.Warn("unknown CALayerContentsGravity '" + name + "', ignored");
    return;
  }
  ((__bridge CALayer*)raw).contentsGravity = g;
}

static void Layer_cornerCurve_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "cornerCurve");
  if (!raw) return;
  call.ReturnString(NameForCornerCurve(((__bridge CALayer*)raw).cornerCurve));
}

static void Layer_cornerCurve_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "cornerCurve");
  if (!raw) return;
  std::string name;
  if (!call.AsString(0, &name)) return;
  NSString* c = CornerCurveFromName(name);
  if (c == nil) {
    call.Warn("unknown CALayerCornerCurve '" + name + "', ignored");
    return;
  }
  ((__bridge CALayer*)raw).cornerCurve = c;
}

static void Layer_shadowPath_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "shadowPath");
  if (!raw) return;
  CGPathRef cg = ((__bridge CALayer*)raw).shadowPath;
  if (cg == nullptr) {
    call.ReturnNull();
    return;
  }
  NSBezierPath* bp = [NSBezierPath bezierPathWithCGPath:cg];
  call.ReturnNative({NacreKeep(bp), "NSBezierPath"});
}

static void Layer_shadowPath_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "shadowPath");
  if (!raw) return;
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "NSBezierPath", true, "shadowPath", &ptr)) return;
  NSBezierPath* bp = (__bridge NSBezierPath*)ptr;
  ((__bridge CALayer*)raw).shadowPath = bp != nil ? bp.CGPath : nullptr;
}

static void Layer_addSublayer(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "addSublayer");
  if (!raw) return;
  void* childPtr = nullptr;
  if (!call.AsNative(0, "CALayer", false, "addSublayer", &childPtr)) return;
  [(__bridge CALayer*)raw addSublayer:(__bridge CALayer*)childPtr];
  call.OwnOne("sublayers", call.Arg(0));
  call.ReturnUndefined();
}

static void Layer_insertSublayer(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "insertSublayer");
  if (!raw) return;
  CALayer* layer = (__bridge CALayer*)raw;
  void* childPtr = nullptr;
  if (!call.AsNative(0, "CALayer", false, "insertSublayer", &childPtr)) return;
  CALayer* child = (__bridge CALayer*)childPtr;
  if (call.ArgCount() < 2 || !call.IsObjectValue(call.Arg(1))) {
    call.ThrowTypeError("insertSublayer requires { atIndex } | { above } | { below }");
    return;
  }
  nacre::JsValue opts = call.Arg(1);
  if (call.HasField(1, "atIndex")) {
    double idxD = 0;
    if (!call.ReadDoubleField(opts, "atIndex", "atIndex", &idxD)) return;
    if (idxD < 0) {
      call.ThrowError("RangeError", "insertSublayer atIndex must be >= 0");
      return;
    }
    [layer insertSublayer:child atIndex:static_cast<unsigned>(idxD)];
  } else if (call.HasField(1, "above")) {
    void* siblingPtr = nullptr;
    if (!call.AsNativeValue(call.Field(opts, "above"), "CALayer", false, "above", &siblingPtr)) return;
    [layer insertSublayer:child above:(__bridge CALayer*)siblingPtr];
  } else if (call.HasField(1, "below")) {
    void* siblingPtr = nullptr;
    if (!call.AsNativeValue(call.Field(opts, "below"), "CALayer", false, "below", &siblingPtr)) return;
    [layer insertSublayer:child below:(__bridge CALayer*)siblingPtr];
  } else {
    call.ThrowTypeError("insertSublayer requires { atIndex } | { above } | { below }");
    return;
  }
  call.OwnOne("sublayers", call.Arg(0));
  call.ReturnUndefined();
}

static void Layer_replaceSublayer(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "replaceSublayer");
  if (!raw) return;
  CALayer* layer = (__bridge CALayer*)raw;
  void* oldPtr = nullptr;
  if (!call.AsNative(0, "CALayer", false, "replaceSublayer", &oldPtr)) return;
  if (call.ArgCount() < 2 || !call.HasField(1, "with")) {
    call.ThrowTypeError("replaceSublayer requires { with }");
    return;
  }
  nacre::JsValue newVal = call.Field(call.Arg(1), "with");
  void* newPtr = nullptr;
  if (!call.AsNativeValue(newVal, "CALayer", false, "with", &newPtr)) return;
  [layer replaceSublayer:(__bridge CALayer*)oldPtr with:(__bridge CALayer*)newPtr];
  call.Disown("sublayers", call.Arg(0));
  call.OwnOne("sublayers", newVal);
  call.ReturnUndefined();
}

static void Layer_convertPoint(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "convertPoint");
  if (!raw) return;
  CALayer* layer = (__bridge CALayer*)raw;
  CGPoint pt = CGPointZero;
  if (!ReadBridgeCGPointValue(call, call.Arg(0), "convertPoint", &pt, true)) return;
  if (call.ArgCount() < 2 || !call.IsObjectValue(call.Arg(1))) {
    call.ThrowTypeError("convertPoint requires { fromLayer } or { toLayer }");
    return;
  }
  nacre::JsValue opts = call.Arg(1);
  CGPoint out = CGPointZero;
  if (call.HasField(1, "fromLayer")) {
    void* otherPtr = nullptr;
    if (!call.AsNativeValue(call.Field(opts, "fromLayer"), "CALayer", true, "fromLayer", &otherPtr)) return;
    out = [layer convertPoint:pt fromLayer:(__bridge CALayer*)otherPtr];
  } else if (call.HasField(1, "toLayer")) {
    void* otherPtr = nullptr;
    if (!call.AsNativeValue(call.Field(opts, "toLayer"), "CALayer", true, "toLayer", &otherPtr)) return;
    out = [layer convertPoint:pt toLayer:(__bridge CALayer*)otherPtr];
  } else {
    call.ThrowTypeError("convertPoint requires { fromLayer } or { toLayer }");
    return;
  }
  double fields[] = {out.x, out.y};
  call.ReturnStruct("CGPoint", fields, 2);
}

static void Layer_convertRect(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "convertRect");
  if (!raw) return;
  CALayer* layer = (__bridge CALayer*)raw;
  nacre::JsValue rObj = call.Arg(0);
  if (!call.IsObjectValue(rObj)) {
    call.ThrowTypeError("convertRect requires a CGRect");
    return;
  }
  double x = 0, y = 0, w = 0, h = 0;
  if (!call.ReadDoubleField(rObj, "x", "convertRect.x", &x)) return;
  if (!call.ReadDoubleField(rObj, "y", "convertRect.y", &y)) return;
  if (!call.ReadDoubleField(rObj, "width", "convertRect.width", &w)) return;
  if (!call.ReadDoubleField(rObj, "height", "convertRect.height", &h)) return;
  CGRect rect = CGRectMake(x, y, w, h);
  if (call.ArgCount() < 2 || !call.IsObjectValue(call.Arg(1))) {
    call.ThrowTypeError("convertRect requires { fromLayer } or { toLayer }");
    return;
  }
  nacre::JsValue opts = call.Arg(1);
  CGRect out = CGRectZero;
  if (call.HasField(1, "fromLayer")) {
    void* otherPtr = nullptr;
    if (!call.AsNativeValue(call.Field(opts, "fromLayer"), "CALayer", true, "fromLayer", &otherPtr)) return;
    out = [layer convertRect:rect fromLayer:(__bridge CALayer*)otherPtr];
  } else if (call.HasField(1, "toLayer")) {
    void* otherPtr = nullptr;
    if (!call.AsNativeValue(call.Field(opts, "toLayer"), "CALayer", true, "toLayer", &otherPtr)) return;
    out = [layer convertRect:rect toLayer:(__bridge CALayer*)otherPtr];
  } else {
    call.ThrowTypeError("convertRect requires { fromLayer } or { toLayer }");
    return;
  }
  double fields[] = {out.origin.x, out.origin.y, out.size.width, out.size.height};
  call.ReturnStruct("CGRect", fields, 4);
}

static void Layer_addAnimation(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "addAnimation");
  if (!raw) return;
  CALayer* layer = (__bridge CALayer*)raw;
  void* animPtr = nullptr;
  if (!call.AsNative(0, "CAAnimation", false, "addAnimation", &animPtr)) return;
  NSString* key = nil;
  if (call.ArgCount() >= 2 && !call.IsNullOrUndefined(1)) {
    if (!call.IsObjectValue(call.Arg(1))) {
      call.ThrowTypeError("addAnimation options must be an object");
      return;
    }
    if (call.HasField(1, "forKey")) {
      nacre::JsValue kv = call.Field(call.Arg(1), "forKey");
      if (call.DescribeValue(kv) != "null" && call.DescribeValue(kv) != "undefined") {
        std::u16string u16;
        if (!call.AsUtf16Value(kv, &u16)) return;
        key = NSStringFromUtf16(u16);
      }
    }
  }
  [layer addAnimation:(__bridge CAAnimation*)animPtr forKey:key];
  call.ReturnUndefined();
}

static void Layer_animationKeys(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "animationKeys");
  if (!raw) return;
  NSArray<NSString*>* keys = ((__bridge CALayer*)raw).animationKeys ?: @[];
  std::vector<std::string> out;
  out.reserve(keys.count);
  for (NSString* k in keys) out.push_back(k.UTF8String);
  call.ReturnStringArray(out);
}

static void Layer_presentationLayer(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "presentationLayer");
  if (!raw) return;
  CALayer* p = [(__bridge CALayer*)raw presentationLayer];
  if (p == nil) call.ReturnNull();
  else call.ReturnNative({NacreKeep(p), LayerClassName(p)});
}

static void Layer_modelLayer(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "modelLayer");
  if (!raw) return;
  CALayer* m = [(__bridge CALayer*)raw modelLayer];
  call.ReturnNative({NacreKeep(m), LayerClassName(m)});
}

}  // namespace nacre_bridge

@interface NacreCaLayerBridgeRegistration : NSObject
@end
@implementation NacreCaLayerBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "CALayer",
      {
          {"transform", Layer_transform_Get, Layer_transform_Set, nullptr},
          {"sublayerTransform", Layer_sublayerTransform_Get, Layer_sublayerTransform_Set, nullptr},
          {"sublayers", Layer_sublayers_Get, nullptr, nullptr},
          {"contents", Layer_contents_Get, Layer_contents_Set, nullptr},
          {"contentsGravity", Layer_contentsGravity_Get, Layer_contentsGravity_Set, nullptr},
          {"cornerCurve", Layer_cornerCurve_Get, Layer_cornerCurve_Set, nullptr},
          {"shadowPath", Layer_shadowPath_Get, Layer_shadowPath_Set, nullptr},
      },
      {
          {"addSublayer", Layer_addSublayer, nullptr},
          {"insertSublayer", Layer_insertSublayer, nullptr},
          {"replaceSublayer", Layer_replaceSublayer, nullptr},
          {"convertPoint", Layer_convertPoint, nullptr},
          {"convertRect", Layer_convertRect, nullptr},
          {"addAnimation", Layer_addAnimation, nullptr},
          {"animationKeys", Layer_animationKeys, nullptr},
          {"presentationLayer", Layer_presentationLayer, nullptr},
          {"modelLayer", Layer_modelLayer, nullptr},
      });
}
@end
