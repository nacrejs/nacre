// Base NSObject registration for macOS runtime.
#import "NacreBridge.h"

namespace nacre_bridge {

static void Base_syncReturn(nacre::NativeCall& call, void*) {
  WriteActiveSyncResult(call);
  call.ReturnUndefined();
}

}  // namespace nacre_bridge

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
  d.static_methods = {{"__syncReturn", Base_syncReturn, nullptr}};
  NacreRegisterNativeClass(std::move(d));
}
@end
