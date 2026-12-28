// Handwritten extensions for NSColor on macOS (color spaces, components, blending, P3/white).
#import "NacreBridge.h"

namespace nacre_bridge {

static void Color_Static_colorWithDisplayP3Red(nacre::NativeCall& call, void*) {
  double r = 0.0, g = 0.0, b = 0.0, a = 1.0;
  if (!call.AsDouble(0, "red", &r)) return;
  if (call.ArgCount() < 2 || !call.HasField(1, "green") || !call.HasField(1, "blue") ||
      !call.HasField(1, "alpha")) {
    call.ThrowTypeError("colorWithDisplayP3Red requires { green, blue, alpha }");
    return;
  }
  nacre::JsValue opts = call.Arg(1);
  if (!call.ReadDoubleField(opts, "green", "green", &g)) return;
  if (!call.ReadDoubleField(opts, "blue", "blue", &b)) return;
  if (!call.ReadDoubleField(opts, "alpha", "alpha", &a)) return;
  call.ReturnNative({NacreKeep([NSColor colorWithDisplayP3Red:r green:g blue:b alpha:a]), "NSColor"});
}

static void Color_Static_colorWithWhite(nacre::NativeCall& call, void*) {
  double w = 0.0, a = 1.0;
  if (!call.AsDouble(0, "white", &w)) return;
  if (call.ArgCount() < 2 || !call.HasField(1, "alpha")) {
    call.ThrowTypeError("colorWithWhite requires { alpha }");
    return;
  }
  if (!call.ReadDoubleField(call.Arg(1), "alpha", "alpha", &a)) return;
  call.ReturnNative({NacreKeep([NSColor colorWithWhite:w alpha:a]), "NSColor"});
}

#define NACRE_COLOR_COMPONENT(Prop)                                           \
  static void Color_##Prop##_Get(nacre::NativeCall& call, void*) {            \
    auto* raw = RequireBridgeSelf(call, #Prop);                               \
    if (!raw) return;                                                         \
    NSColor* c = (__bridge NSColor*)raw;                                      \
    @try {                                                                    \
      call.ReturnNumber(static_cast<double>(c.Prop));                         \
    } @catch (NSException* e) {                                               \
      call.ThrowTypeError(                                                    \
          [NSString stringWithFormat:@"%s failed: %@", #Prop, e.reason]       \
              .UTF8String);                                                   \
    }                                                                         \
  }

NACRE_COLOR_COMPONENT(redComponent)
NACRE_COLOR_COMPONENT(greenComponent)
NACRE_COLOR_COMPONENT(blueComponent)
NACRE_COLOR_COMPONENT(alphaComponent)

static void Color_colorUsingColorSpace(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "colorUsingColorSpace");
  if (!raw) return;
  NSColor* c = (__bridge NSColor*)raw;
  void* spacePtr = nullptr;
  if (!call.AsNative(0, "NSColorSpace", false, "colorUsingColorSpace", &spacePtr)) return;
  NSColor* conv = [c colorUsingColorSpace:(__bridge NSColorSpace*)spacePtr];
  if (conv == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnNative({NacreKeep(conv), "NSColor"});
}

static void Color_blendedColorWithFraction(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "blendedColorWithFraction");
  if (!raw) return;
  NSColor* c = (__bridge NSColor*)raw;
  double frac = 0.0;
  if (!call.AsDouble(0, "fraction", &frac)) return;
  if (call.ArgCount() < 2 || !call.HasField(1, "ofColor")) {
    call.ThrowTypeError("blendedColorWithFraction requires { ofColor }");
    return;
  }
  void* otherPtr = nullptr;
  if (!call.AsNativeValue(call.Field(call.Arg(1), "ofColor"), "NSColor", false, "ofColor",
                          &otherPtr)) {
    return;
  }
  NSColor* res = [c blendedColorWithFraction:frac ofColor:(__bridge NSColor*)otherPtr];
  if (res == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnNative({NacreKeep(res), "NSColor"});
}

}  // namespace nacre_bridge

@interface NacreColorBridgeRegistration : NSObject
@end
@implementation NacreColorBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "NSColor",
      {
          {"redComponent", Color_redComponent_Get, nullptr, nullptr},
          {"greenComponent", Color_greenComponent_Get, nullptr, nullptr},
          {"blueComponent", Color_blueComponent_Get, nullptr, nullptr},
          {"alphaComponent", Color_alphaComponent_Get, nullptr, nullptr},
      },
      {
          {"colorUsingColorSpace", Color_colorUsingColorSpace, nullptr},
          {"blendedColorWithFraction", Color_blendedColorWithFraction, nullptr},
      },
      {},
      {
          {"colorWithDisplayP3Red", Color_Static_colorWithDisplayP3Red, nullptr},
          {"colorWithWhite", Color_Static_colorWithWhite, nullptr},
      });
}
@end
