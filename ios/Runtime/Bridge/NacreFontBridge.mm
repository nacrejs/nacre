// Handwritten C++ native bindings for UIFont static members that bindgen skips
// (string arrays, text-style enum validation, and options-object weight overloads).
#import "NacreBridge.h"

namespace nacre_bridge {

static bool ReadFontWeightOption(nacre::NativeCall& call, bool* has_weight,
                                 UIFontWeight* out_weight) {
  *has_weight = false;
  *out_weight = UIFontWeightRegular;
  if (!call.HasField(1, "weight")) return true;
  std::string weight_str;
  if (!call.ReadStringField(call.Arg(1), "weight", &weight_str)) return false;
  NSString* weight_name = @(weight_str.c_str());
  UIFontWeight weight = UIFontWeightRegular;
  if (!FontWeightFromName(weight_name, &weight)) {
    call.ThrowTypeError(EnumError(@"weight", weight_name, NamesForFontWeight()));
    return false;
  }
  *has_weight = true;
  *out_weight = weight;
  return true;
}

static void Font_Static_systemFontOfSize(nacre::NativeCall& call, void*) {
  double size = 0.0;
  if (!call.AsDouble(0, "size", &size)) return;
  bool has_weight = false;
  UIFontWeight weight = UIFontWeightRegular;
  if (!ReadFontWeightOption(call, &has_weight, &weight)) return;
  UIFont* font = has_weight ? [UIFont systemFontOfSize:(CGFloat)size weight:weight]
                            : [UIFont systemFontOfSize:(CGFloat)size];
  call.ReturnNative({NacreKeep(font), "UIFont"});
}

static void Font_Static_monospacedSystemFontOfSize(nacre::NativeCall& call, void*) {
  double size = 0.0;
  if (!call.AsDouble(0, "size", &size)) return;
  bool has_weight = false;
  UIFontWeight weight = UIFontWeightRegular;
  if (!ReadFontWeightOption(call, &has_weight, &weight)) return;
  UIFont* font = [UIFont monospacedSystemFontOfSize:(CGFloat)size weight:weight];
  call.ReturnNative({NacreKeep(font), "UIFont"});
}

static void Font_Static_monospacedDigitSystemFontOfSize(nacre::NativeCall& call, void*) {
  double size = 0.0;
  if (!call.AsDouble(0, "size", &size)) return;
  bool has_weight = false;
  UIFontWeight weight = UIFontWeightRegular;
  if (!ReadFontWeightOption(call, &has_weight, &weight)) return;
  UIFont* font = [UIFont monospacedDigitSystemFontOfSize:(CGFloat)size weight:weight];
  call.ReturnNative({NacreKeep(font), "UIFont"});
}

static void Font_Static_familyNames_Get(nacre::NativeCall& call, void*) {
  NSArray<NSString*>* names = UIFont.familyNames;
  std::vector<std::string> out;
  out.reserve(names.count);
  for (NSString* name in names) {
    out.push_back(name.UTF8String);
  }
  call.ReturnStringArray(out);
}

static void Font_Static_fontNamesForFamilyName(nacre::NativeCall& call, void*) {
  bool is_null = false;
  std::string family;
  if (!call.AsStringOrNull(0, &is_null, &family)) return;
  NSString* family_ns = is_null ? @"" : @(family.c_str());
  NSArray<NSString*>* names = [UIFont fontNamesForFamilyName:family_ns];
  std::vector<std::string> out;
  out.reserve(names.count);
  for (NSString* name in names) {
    out.push_back(name.UTF8String);
  }
  call.ReturnStringArray(out);
}

static void Font_Static_preferredFontForTextStyle(nacre::NativeCall& call, void*) {
  std::string style_str;
  if (!call.AsString(0, &style_str)) return;
  NSString* style_name = @(style_str.c_str());
  UIFontTextStyle style = TextStyleFromName(style_name);
  if (style == nil) {
    call.ThrowTypeError(EnumError(@"textStyle", style_name, NamesForTextStyle()));
    return;
  }
  UIFont* font = [UIFont preferredFontForTextStyle:style];
  call.ReturnNative({NacreKeep(font), "UIFont"});
}

}  // namespace nacre_bridge

@interface NacreFontBridgeRegistration : NSObject
@end
@implementation NacreFontBridgeRegistration
+ (void)load {
  nacre_bridge::NacreExtendNativeClass(
      "UIFont",
      {},
      {},
      {
          {"familyNames", nacre_bridge::Font_Static_familyNames_Get, nullptr, nullptr},
      },
      {
          {"systemFontOfSize", nacre_bridge::Font_Static_systemFontOfSize, nullptr},
          {"monospacedSystemFontOfSize", nacre_bridge::Font_Static_monospacedSystemFontOfSize, nullptr},
          {"monospacedDigitSystemFontOfSize", nacre_bridge::Font_Static_monospacedDigitSystemFontOfSize, nullptr},
          {"fontNamesForFamilyName", nacre_bridge::Font_Static_fontNamesForFamilyName, nullptr},
          {"preferredFontForTextStyle", nacre_bridge::Font_Static_preferredFontForTextStyle, nullptr},
      });
}
@end
