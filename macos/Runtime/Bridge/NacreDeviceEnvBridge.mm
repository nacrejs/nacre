// NSUserDefaults handwritten extensions (standardUserDefaults, get, set, registerDefaults).
#import "NacreBridge.h"

namespace nacre_bridge {

static void Defaults_Static_standard_Get(nacre::NativeCall& call, void*) {
  call.ReturnNative({NacreKeep(NSUserDefaults.standardUserDefaults), "NSUserDefaults"});
}

static void Defaults_get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "get");
  if (!raw) return;
  NSUserDefaults* d = (__bridge NSUserDefaults*)raw;
  std::u16string key_u16;
  if (!call.AsUtf16(0, &key_u16)) return;
  id val = [d objectForKey:NSStringFromUtf16(key_u16)];
  call.ReturnJson(val != nil ? EncodeJSON(val) : "null");
}

static void Defaults_set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "set");
  if (!raw) return;
  NSUserDefaults* d = (__bridge NSUserDefaults*)raw;
  std::u16string key_u16;
  if (!call.AsUtf16(0, &key_u16)) return;
  NSString* key = NSStringFromUtf16(key_u16);
  if (call.IsNullOrUndefined(1)) {
    [d removeObjectForKey:key];
    call.ReturnUndefined();
    return;
  }
  std::string packed;
  if (!call.AsPacked(1, &packed)) return;
  id val = DecodeJSON(packed);
  if (val == nil) {
    [d removeObjectForKey:key];
  } else {
    [d setObject:val forKey:key];
  }
  call.ReturnUndefined();
}

static void Defaults_registerDefaults(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "registerDefaults");
  if (!raw) return;
  NSUserDefaults* d = (__bridge NSUserDefaults*)raw;
  std::string packed;
  if (!call.AsPacked(0, &packed)) return;
  id dict = DecodeJSON(packed);
  if (![dict isKindOfClass:NSDictionary.class]) {
    call.ThrowTypeError("registerDefaults needs a plain object");
    return;
  }
  [d registerDefaults:dict];
  call.ReturnUndefined();
}

static void RunLoop_Static_mainRunLoop_Get(nacre::NativeCall& call, void*) {
  call.ReturnNative({NacreKeep(NSRunLoop.mainRunLoop), "NSRunLoop"});
}

static void RunLoop_Static_currentRunLoop_Get(nacre::NativeCall& call, void*) {
  call.ReturnNative({NacreKeep(NSRunLoop.currentRunLoop), "NSRunLoop"});
}

}  // namespace nacre_bridge

@interface NacreDeviceEnvBridgeRegistration : NSObject
@end
@implementation NacreDeviceEnvBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "NSRunLoop", {}, {},
      {
          {"mainRunLoop", RunLoop_Static_mainRunLoop_Get, nullptr, nullptr},
          {"currentRunLoop", RunLoop_Static_currentRunLoop_Get, nullptr, nullptr},
      },
      {});
  NacreExtendNativeClass(
      "NSUserDefaults",
      {},
      {
          {"get", Defaults_get, nullptr},
          {"set", Defaults_set, nullptr},
          {"registerDefaults", Defaults_registerDefaults, nullptr},
      },
      {{"standardUserDefaults", Defaults_Static_standard_Get, nullptr, nullptr}},
      {});
}
@end
