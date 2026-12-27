// NSScreen handwritten extension (screens array).
#import "NacreBridge.h"

namespace nacre_bridge {

static void Screen_Static_screens_Get(nacre::NativeCall& call, void*) {
  NSArray<NSScreen*>* screens = NSScreen.screens;
  std::vector<nacre::NativeObjectRef> refs;
  refs.reserve(screens.count);
  for (NSScreen* screen in screens) {
    refs.push_back({NacreKeep(screen), "NSScreen"});
  }
  call.ReturnNativeArray(refs);
}

}  // namespace nacre_bridge

@interface NacreScreenBridgeRegistration : NSObject
@end
@implementation NacreScreenBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "NSScreen", {}, {},
      {{"screens", Screen_Static_screens_Get, nullptr, nullptr}}, {});
}
@end
