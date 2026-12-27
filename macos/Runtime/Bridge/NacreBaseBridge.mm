// Base NSObject registration for macOS runtime.
#import "NacreBridge.h"

@interface NacreBaseBridgeRegistration : NSObject
@end
@implementation NacreBaseBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  nacre::NativeClassDef d;
  d.name = "NSObject";
  d.super_name = "EventTarget";
  d.constructable = false;
  d.unconstructable_hint = "cannot be constructed";
  NacreRegisterNativeClass(std::move(d));
}
@end
