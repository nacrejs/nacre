// Base NSObject registration for macOS runtime.
#import "NacreBridge.h"

namespace nacre_bridge {

static void Base_syncReturn(nacre::NativeCall& call, void*) {
  WriteActiveSyncResult(call);
  call.ReturnUndefined();
}

static void Base_takeEventAttachment(nacre::NativeCall& call, void*) {
  std::string field;
  if (!call.AsString(0, &field)) return;
  nacre::NativeObjectRef ref;
  if (!TakeActiveEventAttachment(field, &ref) || ref.class_name.empty()) {
    call.ReturnNull();
    return;
  }
  call.ReturnNative(ref);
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
  d.static_methods = {
      {"__syncReturn", Base_syncReturn, nullptr},
      {"__takeEventAttachment", Base_takeEventAttachment, nullptr},
  };
  NacreRegisterNativeClass(std::move(d));
}
@end
