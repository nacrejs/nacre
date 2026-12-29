// Handwritten C++ native extensions for NSView and CALayer on macOS.
#import "NacreBridge.h"

namespace nacre_bridge {

const char* LayerClassName(CALayer* layer) {
  if ([layer isKindOfClass:CAShapeLayer.class]) return "CAShapeLayer";
  if ([layer isKindOfClass:CAGradientLayer.class]) return "CAGradientLayer";
  if ([layer isKindOfClass:CATextLayer.class]) return "CATextLayer";
  return "CALayer";
}

static bool ReadRectArg(nacre::NativeCall& call, int index, const char* what, CGRect* out) {
  nacre::JsValue v = call.Arg(index);
  if (!call.IsObjectValue(v)) {
    call.ThrowTypeError(std::string(what) + " must be a CGRect");
    return false;
  }
  double x = 0, y = 0, w = 0, h = 0;
  if (!call.ReadDoubleField(v, "x", (std::string(what) + ".x").c_str(), &x)) return false;
  if (!call.ReadDoubleField(v, "y", (std::string(what) + ".y").c_str(), &y)) return false;
  if (!call.ReadDoubleField(v, "width", (std::string(what) + ".width").c_str(), &w)) return false;
  if (!call.ReadDoubleField(v, "height", (std::string(what) + ".height").c_str(), &h)) return false;
  *out = CGRectMake(x, y, w, h);
  return true;
}

void NacreView_Ctor(nacre::NativeCall& call, void*) {
  NSView* view = nil;
  if (call.ArgCount() == 0 || call.IsNullOrUndefined(0)) {
    view = [[NSView alloc] initWithFrame:NSZeroRect];
  } else {
    CGRect frame;
    if (!ReadRectArg(call, 0, "NSView frame", &frame)) return;
    view = [[NSView alloc] initWithFrame:frame];
  }
  call.BindSelf({NacreKeep(view), "NSView"});
}

static void View_subviews_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "subviews");
  if (!raw) return;
  NSView* view = (__bridge NSView*)raw;
  std::vector<nacre::NativeObjectRef> refs;
  refs.reserve(view.subviews.count);
  for (NSView* sub in view.subviews) refs.push_back({NacreKeep(sub), "NSView"});
  call.ReturnNativeArray(refs);
}

static void View_layoutGuides_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "layoutGuides");
  if (!raw) return;
  NSView* view = (__bridge NSView*)raw;
  std::vector<nacre::NativeObjectRef> refs;
  refs.reserve(view.layoutGuides.count);
  for (NSLayoutGuide* g in view.layoutGuides) refs.push_back({NacreKeep(g), "NSLayoutGuide"});
  call.ReturnNativeArray(refs);
}

static bool OrderingModeFromName(const std::string& name, NSWindowOrderingMode* out) {
  if (name == "above") { *out = NSWindowAbove; return true; }
  if (name == "below") { *out = NSWindowBelow; return true; }
  if (name == "out") { *out = NSWindowOut; return true; }
  return false;
}

static void View_addSubview(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "addSubview");
  if (!raw) return;
  NSView* view = (__bridge NSView*)raw;
  void* childPtr = nullptr;
  if (!call.AsNative(0, "NSView", false, "addSubview", &childPtr)) return;
  NSView* child = (__bridge NSView*)childPtr;
  if (call.ArgCount() < 2 || call.IsNullOrUndefined(1)) {
    [view addSubview:child];
    call.OwnOne("subviews", call.Arg(0));
    call.ReturnUndefined();
    return;
  }
  if (!call.HasField(1, "positioned") || !call.HasField(1, "relativeTo")) {
    call.ThrowTypeError("addSubview options require { positioned, relativeTo }");
    return;
  }
  std::string posName;
  if (!call.ReadStringField(call.Arg(1), "positioned", &posName)) return;
  NSWindowOrderingMode mode = NSWindowAbove;
  if (!OrderingModeFromName(posName, &mode)) {
    call.ThrowTypeError("unknown NSWindowOrderingMode '" + posName + "'; expected above, below, or out");
    return;
  }
  void* otherPtr = nullptr;
  if (!call.AsNativeValue(call.Field(call.Arg(1), "relativeTo"), "NSView", true, "relativeTo", &otherPtr)) {
    return;
  }
  [view addSubview:child positioned:mode relativeTo:(__bridge NSView*)otherPtr];
  call.OwnOne("subviews", call.Arg(0));
  call.ReturnUndefined();
}

static void View_addLayoutGuide(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "addLayoutGuide");
  if (!raw) return;
  NSView* view = (__bridge NSView*)raw;
  void* guidePtr = nullptr;
  if (!call.AsNative(0, "NSLayoutGuide", false, "addLayoutGuide", &guidePtr)) return;
  [view addLayoutGuide:(__bridge NSLayoutGuide*)guidePtr];
  call.OwnOne("layoutGuides", call.Arg(0));
  call.ReturnUndefined();
}

static void View_removeLayoutGuide(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "removeLayoutGuide");
  if (!raw) return;
  NSView* view = (__bridge NSView*)raw;
  void* guidePtr = nullptr;
  if (!call.AsNative(0, "NSLayoutGuide", false, "removeLayoutGuide", &guidePtr)) return;
  [view removeLayoutGuide:(__bridge NSLayoutGuide*)guidePtr];
  call.Disown("layoutGuides", call.Arg(0));
  call.ReturnUndefined();
}

static void View_convertPoint(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "convertPoint");
  if (!raw) return;
  NSView* view = (__bridge NSView*)raw;
  CGPoint pt;
  if (!ReadBridgeCGPointValue(call, call.Arg(0), "convertPoint", &pt, true)) return;
  bool hasTo = call.HasField(1, "toView");
  bool hasFrom = call.HasField(1, "fromView");
  if (hasTo == hasFrom) {
    call.ThrowTypeError("convertPoint needs { toView } or { fromView }");
    return;
  }
  void* otherPtr = nullptr;
  if (!call.AsNativeValue(call.Field(call.Arg(1), hasTo ? "toView" : "fromView"),
                          "NSView", true, hasTo ? "toView" : "fromView", &otherPtr)) {
    return;
  }
  NSView* other = (__bridge NSView*)otherPtr;
  CGPoint out = hasTo ? [view convertPoint:pt toView:other] : [view convertPoint:pt fromView:other];
  double fields[] = {out.x, out.y};
  call.ReturnStruct("CGPoint", fields, 2);
}

static void View_convertRect(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "convertRect");
  if (!raw) return;
  NSView* view = (__bridge NSView*)raw;
  CGRect rect;
  if (!ReadRectArg(call, 0, "convertRect", &rect)) return;
  bool hasTo = call.HasField(1, "toView");
  bool hasFrom = call.HasField(1, "fromView");
  if (hasTo == hasFrom) {
    call.ThrowTypeError("convertRect needs { toView } or { fromView }");
    return;
  }
  void* otherPtr = nullptr;
  if (!call.AsNativeValue(call.Field(call.Arg(1), hasTo ? "toView" : "fromView"),
                          "NSView", true, hasTo ? "toView" : "fromView", &otherPtr)) {
    return;
  }
  NSView* other = (__bridge NSView*)otherPtr;
  CGRect out = hasTo ? [view convertRect:rect toView:other] : [view convertRect:rect fromView:other];
  double fields[] = {out.origin.x, out.origin.y, out.size.width, out.size.height};
  call.ReturnStruct("CGRect", fields, 4);
}

static void View_trackingAreas_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "trackingAreas");
  if (!raw) return;
  NSView* view = (__bridge NSView*)raw;
  std::vector<nacre::NativeObjectRef> refs;
  refs.reserve(view.trackingAreas.count);
  for (NSTrackingArea* area in view.trackingAreas) {
    refs.push_back({NacreKeep(area), "NSTrackingArea"});
  }
  call.ReturnNativeArray(refs);
}

static void View_addTrackingArea(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "addTrackingArea");
  if (!raw) return;
  NSView* view = (__bridge NSView*)raw;
  void* areaPtr = nullptr;
  if (!call.AsNative(0, "NSTrackingArea", false, "addTrackingArea", &areaPtr)) return;
  [view addTrackingArea:(__bridge NSTrackingArea*)areaPtr];
  call.OwnOne("trackingAreas", call.Arg(0));
  call.ReturnUndefined();
}

static void View_removeTrackingArea(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "removeTrackingArea");
  if (!raw) return;
  NSView* view = (__bridge NSView*)raw;
  void* areaPtr = nullptr;
  if (!call.AsNative(0, "NSTrackingArea", false, "removeTrackingArea", &areaPtr)) return;
  [view removeTrackingArea:(__bridge NSTrackingArea*)areaPtr];
  call.Disown("trackingAreas", call.Arg(0));
  call.ReturnUndefined();
}

static void View_gestureRecognizers_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "gestureRecognizers");
  if (!raw) return;
  NSView* view = (__bridge NSView*)raw;
  std::vector<nacre::NativeObjectRef> refs;
  refs.reserve(view.gestureRecognizers.count);
  for (NSGestureRecognizer* g in view.gestureRecognizers) {
    refs.push_back({NacreKeep(g), GestureRecognizerClassName(g)});
  }
  call.ReturnNativeArray(refs);
}

static void View_addGestureRecognizer(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "addGestureRecognizer");
  if (!raw) return;
  NSView* view = (__bridge NSView*)raw;
  void* gPtr = nullptr;
  if (!call.AsNative(0, "NSGestureRecognizer", false, "addGestureRecognizer", &gPtr)) return;
  NSGestureRecognizer* g = (__bridge NSGestureRecognizer*)gPtr;
  [view addGestureRecognizer:g];
  call.OwnOne("gestureRecognizers", call.Arg(0));
  call.ReturnUndefined();
}

static void View_removeGestureRecognizer(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "removeGestureRecognizer");
  if (!raw) return;
  NSView* view = (__bridge NSView*)raw;
  void* gPtr = nullptr;
  if (!call.AsNative(0, "NSGestureRecognizer", false, "removeGestureRecognizer", &gPtr)) return;
  NSGestureRecognizer* g = (__bridge NSGestureRecognizer*)gPtr;
  [view removeGestureRecognizer:g];
  call.Disown("gestureRecognizers", call.Arg(0));
  call.ReturnUndefined();
}

static void View_displayLink(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "displayLink");
  if (!raw) return;
  NSView* view = (__bridge NSView*)raw;
  CADisplayLink* link = NacreCreateDisplayLink(view);
  call.ReturnNative({NacreKeep(link), "CADisplayLink"});
}

static void View_animator(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "animator");
  if (!raw) return;
  NSView* view = (__bridge NSView*)raw;
  call.ReturnNative({NacreKeep([view animator]), ResponderClassName(view)});
}

static void View_identifier_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "identifier");
  if (!raw) return;
  NSUserInterfaceItemIdentifier ident = ((__bridge NSView*)raw).identifier;
  if (ident == nil) call.ReturnNull();
  else call.ReturnUtf16(Utf16FromNSString(ident));
}

static void View_identifier_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "identifier");
  if (!raw) return;
  bool isNull = false;
  std::u16string u16;
  if (!call.AsUtf16OrNull(0, &isNull, &u16)) return;
  ((__bridge NSView*)raw).identifier = isNull ? nil : NSStringFromUtf16(u16);
}

}  // namespace nacre_bridge

@interface NacreViewBridgeRegistration : NSObject
@end
@implementation NacreViewBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "NSView",
      {
          {"identifier", View_identifier_Get, View_identifier_Set, nullptr},
          {"subviews", View_subviews_Get, nullptr, nullptr},
          {"layoutGuides", View_layoutGuides_Get, nullptr, nullptr},
          {"trackingAreas", View_trackingAreas_Get, nullptr, nullptr},
          {"gestureRecognizers", View_gestureRecognizers_Get, nullptr, nullptr},
      },
      {
          {"addSubview", View_addSubview, nullptr},
          {"addLayoutGuide", View_addLayoutGuide, nullptr},
          {"removeLayoutGuide", View_removeLayoutGuide, nullptr},
          {"convertPoint", View_convertPoint, nullptr},
          {"convertRect", View_convertRect, nullptr},
          {"addTrackingArea", View_addTrackingArea, nullptr},
          {"removeTrackingArea", View_removeTrackingArea, nullptr},
          {"addGestureRecognizer", View_addGestureRecognizer, nullptr},
          {"removeGestureRecognizer", View_removeGestureRecognizer, nullptr},
          {"displayLink", View_displayLink, nullptr},
          {"animator", View_animator, nullptr},
      });
}
@end
