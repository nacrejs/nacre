// Handwritten C++ extensions for NSStackView and NSScrollView on macOS.
#import "NacreBridge.h"

namespace nacre_bridge {

static bool ReadOptionalRect(nacre::NativeCall& call, const char* clsName, CGRect* out, bool* hasRect) {
  if (call.ArgCount() == 0 || call.IsNullOrUndefined(0)) {
    *hasRect = false;
    *out = NSZeroRect;
    return true;
  }
  nacre::JsValue v = call.Arg(0);
  if (!call.IsObjectValue(v)) {
    call.ThrowTypeError(std::string(clsName) + " frame must be a CGRect");
    return false;
  }
  double x = 0, y = 0, w = 0, h = 0;
  if (!call.ReadDoubleField(v, "x", "frame.x", &x)) return false;
  if (!call.ReadDoubleField(v, "y", "frame.y", &y)) return false;
  if (!call.ReadDoubleField(v, "width", "frame.width", &w)) return false;
  if (!call.ReadDoubleField(v, "height", "frame.height", &h)) return false;
  *hasRect = true;
  *out = CGRectMake(x, y, w, h);
  return true;
}

void NacreStackView_Ctor(nacre::NativeCall& call, void*) {
  CGRect rect;
  bool hasRect = false;
  if (!ReadOptionalRect(call, "NSStackView", &rect, &hasRect)) return;
  NSStackView* stack = [[NSStackView alloc] initWithFrame:rect];
  call.BindSelf({NacreKeep(stack), "NSStackView"});
}

void NacreScrollView_Ctor(nacre::NativeCall& call, void*) {
  CGRect rect;
  bool hasRect = false;
  if (!ReadOptionalRect(call, "NSScrollView", &rect, &hasRect)) return;
  NSScrollView* scroll = [[NSScrollView alloc] initWithFrame:rect];
  call.BindSelf({NacreKeep(scroll), "NSScrollView"});
}

static void StackView_views_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "views");
  if (!raw) return;
  NSStackView* stack = (__bridge NSStackView*)raw;
  std::vector<nacre::NativeObjectRef> refs;
  refs.reserve(stack.views.count);
  for (NSView* v in stack.views) refs.push_back({NacreKeep(v), "NSView"});
  call.ReturnNativeArray(refs);
}

}  // namespace nacre_bridge

@interface NacreStackScrollBridgeRegistration : NSObject
@end
@implementation NacreStackScrollBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "NSStackView",
      {{"views", StackView_views_Get, nullptr, nullptr}},
      {});
}
@end
