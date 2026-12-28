// NSFont handwritten extensions (overloaded selectors + weight enum).
#import "NacreBridge.h"

namespace nacre_bridge {

static bool FontWeightFromArg(nacre::NativeCall& call, nacre::JsValue v, NSFontWeight* out) {
  if (call.IsNumberValue(v)) {
    double num = 0.0;
    if (!call.AsDoubleValue(v, "weight", &num)) return false;
    *out = static_cast<NSFontWeight>(num);
    return true;
  }
  if (call.IsStringValue(v)) {
    std::u16string u16;
    if (!call.AsUtf16Value(v, &u16)) return false;
    NSString* name = NSStringFromUtf16(u16);
    static NSDictionary<NSString*, NSNumber*>* table;
    static dispatch_once_t once;
    dispatch_once(&once, ^{
      table = @{
        @"ultraLight": @(NSFontWeightUltraLight),
        @"thin": @(NSFontWeightThin),
        @"light": @(NSFontWeightLight),
        @"regular": @(NSFontWeightRegular),
        @"medium": @(NSFontWeightMedium),
        @"semibold": @(NSFontWeightSemibold),
        @"bold": @(NSFontWeightBold),
        @"heavy": @(NSFontWeightHeavy),
        @"black": @(NSFontWeightBlack),
      };
    });
    NSNumber* found = table[name];
    if (found == nil) {
      call.ThrowTypeError("unknown NSFontWeight: " + std::string(name.UTF8String));
      return false;
    }
    *out = static_cast<NSFontWeight>(found.doubleValue);
    return true;
  }
  call.ThrowTypeError("weight must be a number or font weight name");
  return false;
}

static void Font_Static_systemFontOfSize(nacre::NativeCall& call, void*) {
  double size = 0.0;
  if (!call.AsDouble(0, "size", &size)) return;
  if (call.ArgCount() > 1 && !call.IsNullOrUndefined(1) && call.HasField(1, "weight")) {
    nacre::JsValue wv = call.Field(call.Arg(1), "weight");
    if (call.DescribeValue(wv) != "undefined") {
      NSFontWeight weight = NSFontWeightRegular;
      if (!FontWeightFromArg(call, wv, &weight)) return;
      call.ReturnNative({NacreKeep([NSFont systemFontOfSize:size weight:weight]), "NSFont"});
      return;
    }
  }
  call.ReturnNative({NacreKeep([NSFont systemFontOfSize:size]), "NSFont"});
}

static void Font_Static_fontWithName(nacre::NativeCall& call, void*) {
  std::u16string name_u16;
  if (!call.AsUtf16(0, &name_u16)) return;
  if (!call.HasField(1, "size")) {
    call.ThrowTypeError("fontWithName needs { size }");
    return;
  }
  double size = 0.0;
  if (!call.ReadDoubleField(call.Arg(1), "size", "size", &size)) return;
  NSFont* font = [NSFont fontWithName:NSStringFromUtf16(name_u16) size:size];
  call.ReturnNative({NacreKeep(font), "NSFont"});
}

static void Font_Static_monospacedSystemFontOfSize(nacre::NativeCall& call, void*) {
  double size = 0.0;
  if (!call.AsDouble(0, "size", &size)) return;
  if (!call.HasField(1, "weight")) {
    call.ThrowTypeError("monospacedSystemFontOfSize needs { weight }");
    return;
  }
  NSFontWeight weight = NSFontWeightRegular;
  if (!FontWeightFromArg(call, call.Field(call.Arg(1), "weight"), &weight)) return;
  NSFont* font = [NSFont monospacedSystemFontOfSize:size weight:weight];
  call.ReturnNative({NacreKeep(font), "NSFont"});
}

}  // namespace nacre_bridge

@interface NacreFontBridgeRegistration : NSObject
@end
@implementation NacreFontBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "NSFont", {}, {}, {},
      {
          {"systemFontOfSize", Font_Static_systemFontOfSize, nullptr},
          {"fontWithName", Font_Static_fontWithName, nullptr},
          {"monospacedSystemFontOfSize", Font_Static_monospacedSystemFontOfSize, nullptr},
      });
}
@end
