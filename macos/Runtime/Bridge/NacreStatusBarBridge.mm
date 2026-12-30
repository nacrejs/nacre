// Handwritten extensions for NSStatusBar and NSStatusItem on macOS.
#import "NacreBridge.h"

namespace nacre_bridge {

static void StatusBar_Static_systemStatusBar_Get(nacre::NativeCall& call, void*) {
  call.ReturnNative({NacreKeep(NSStatusBar.systemStatusBar), "NSStatusBar"});
}

static void StatusBar_Static_variableLength_Get(nacre::NativeCall& call, void*) {
  call.ReturnNumber(static_cast<double>(NSVariableStatusItemLength));
}

static void StatusBar_Static_squareLength_Get(nacre::NativeCall& call, void*) {
  call.ReturnNumber(static_cast<double>(NSSquareStatusItemLength));
}

static void StatusBar_statusItemWithLength(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "statusItemWithLength");
  if (!raw) return;
  double length = 0.0;
  if (!call.AsDouble(0, "length", &length)) return;
  NSStatusItem* item = [(__bridge NSStatusBar*)raw statusItemWithLength:length];
  nacre::JsValue itemVal = call.WrapObject({NacreKeep(item), "NSStatusItem"});
  call.OwnOne("statusItems", itemVal);
  call.ReturnValue(itemVal);
}

}  // namespace nacre_bridge

@interface NacreStatusBarBridgeRegistration : NSObject
@end
@implementation NacreStatusBarBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "NSStatusBar", {},
      {{"statusItemWithLength", StatusBar_statusItemWithLength, nullptr}},
      {
          {"systemStatusBar", StatusBar_Static_systemStatusBar_Get, nullptr, nullptr},
          {"variableLength", StatusBar_Static_variableLength_Get, nullptr, nullptr},
          {"squareLength", StatusBar_Static_squareLength_Get, nullptr, nullptr},
      },
      {});
}
@end
