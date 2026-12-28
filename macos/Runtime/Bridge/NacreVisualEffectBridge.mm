// Handwritten constructor for NSVisualEffectView on macOS.
#import "NacreBridge.h"

namespace nacre_bridge {

void NacreVisualEffectView_Ctor(nacre::NativeCall& call, void*) {
  NSVisualEffectView* view = nil;
  if (call.ArgCount() == 0 || call.IsNullOrUndefined(0)) {
    view = [[NSVisualEffectView alloc] initWithFrame:NSZeroRect];
  } else {
    nacre::JsValue v = call.Arg(0);
    if (!call.IsObjectValue(v)) {
      call.ThrowTypeError("NSVisualEffectView frame must be a CGRect");
      return;
    }
    double x = 0, y = 0, w = 0, h = 0;
    if (!call.ReadDoubleField(v, "x", "frame.x", &x)) return;
    if (!call.ReadDoubleField(v, "y", "frame.y", &y)) return;
    if (!call.ReadDoubleField(v, "width", "frame.width", &w)) return;
    if (!call.ReadDoubleField(v, "height", "frame.height", &h)) return;
    view = [[NSVisualEffectView alloc] initWithFrame:CGRectMake(x, y, w, h)];
  }
  call.BindSelf({NacreKeep(view), "NSVisualEffectView"});
}

}  // namespace nacre_bridge
