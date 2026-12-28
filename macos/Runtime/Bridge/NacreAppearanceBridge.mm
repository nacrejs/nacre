// Handwritten extensions for NSAppearance, NSColorSpace, and appearance customization on macOS.
#import "NacreBridge.h"

namespace nacre_bridge {

static NSDictionary<NSString*, NSAppearanceName>* AppearanceNameTable(void) {
  static NSDictionary<NSString*, NSAppearanceName>* table;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    table = @{
      @"aqua": NSAppearanceNameAqua,
      @"darkAqua": NSAppearanceNameDarkAqua,
      @"vibrantLight": NSAppearanceNameVibrantLight,
      @"vibrantDark": NSAppearanceNameVibrantDark,
      @"accessibilityHighContrastAqua": NSAppearanceNameAccessibilityHighContrastAqua,
      @"accessibilityHighContrastDarkAqua": NSAppearanceNameAccessibilityHighContrastDarkAqua,
      @"accessibilityHighContrastVibrantLight": NSAppearanceNameAccessibilityHighContrastVibrantLight,
      @"accessibilityHighContrastVibrantDark": NSAppearanceNameAccessibilityHighContrastVibrantDark,
    };
  });
  return table;
}

static NSString* ShortNameForAppearanceName(NSAppearanceName full) {
  if (full == nil) return @"aqua";
  NSDictionary<NSString*, NSAppearanceName>* table = AppearanceNameTable();
  for (NSString* shortName in table) {
    if ([table[shortName] isEqualToString:full]) return shortName;
  }
  return full;
}

static void Appearance_name_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "name");
  if (!raw) return;
  NSAppearance* app = (__bridge NSAppearance*)raw;
  call.ReturnString(ShortNameForAppearanceName(app.name).UTF8String);
}

static void Appearance_Static_currentDrawingAppearance_Get(nacre::NativeCall& call, void*) {
  call.ReturnNative({NacreKeep(NSAppearance.currentDrawingAppearance), "NSAppearance"});
}

static void Appearance_Static_appearanceNamed(nacre::NativeCall& call, void*) {
  std::string shortName;
  if (!call.AsString(0, &shortName)) return;
  NSAppearanceName mapped = AppearanceNameTable()[@(shortName.c_str())];
  if (mapped == nil) {
    call.ThrowTypeError("unknown NSAppearanceName '" + shortName + "'");
    return;
  }
  NSAppearance* app = [NSAppearance appearanceNamed:mapped];
  if (app == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnNative({NacreKeep(app), "NSAppearance"});
}

static void Appearance_bestMatchFromAppearancesWithNames(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "bestMatchFromAppearancesWithNames");
  if (!raw) return;
  NSAppearance* app = (__bridge NSAppearance*)raw;
  nacre::JsValue arr = call.Arg(0);
  if (!call.IsObjectValue(arr)) {
    call.ThrowTypeError("bestMatchFromAppearancesWithNames requires an array");
    return;
  }
  nacre::JsValue lenVal = call.Field(arr, "length");
  if (!call.IsNumberValue(lenVal)) {
    call.ThrowTypeError("bestMatchFromAppearancesWithNames requires an array");
    return;
  }
  double lenD = 0;
  if (!call.AsDoubleValue(lenVal, "names.length", &lenD)) return;
  size_t len = static_cast<size_t>(lenD);
  NSMutableArray<NSAppearanceName>* list = [NSMutableArray arrayWithCapacity:len];
  NSDictionary<NSString*, NSAppearanceName>* table = AppearanceNameTable();
  for (size_t i = 0; i < len; i++) {
    char buf[32];
    snprintf(buf, sizeof(buf), "%zu", i);
    std::string item;
    if (!call.ReadStringField(arr, buf, &item)) return;
    NSAppearanceName mapped = table[@(item.c_str())];
    if (mapped == nil) {
      call.ThrowTypeError("unknown NSAppearanceName '" + item + "'");
      return;
    }
    [list addObject:mapped];
  }
  NSAppearanceName best = [app bestMatchFromAppearancesWithNames:list];
  if (best == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnString(ShortNameForAppearanceName(best).UTF8String);
}

#define NACRE_STATIC_COLOR_SPACE(Prop)                                          \
  static void ColorSpace_Static_##Prop##_Get(nacre::NativeCall& call, void*) {  \
    call.ReturnNative({NacreKeep(NSColorSpace.Prop), "NSColorSpace"});          \
  }

NACRE_STATIC_COLOR_SPACE(sRGBColorSpace)
NACRE_STATIC_COLOR_SPACE(displayP3ColorSpace)
NACRE_STATIC_COLOR_SPACE(genericRGBColorSpace)
NACRE_STATIC_COLOR_SPACE(deviceRGBColorSpace)

template <typename T>
static void Customization_appearance_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "appearance");
  if (!raw) return;
  T obj = (__bridge T)raw;
  NSAppearance* app = obj.appearance;
  if (app == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnNative({NacreKeep(app), "NSAppearance"});
}

template <typename T>
static void Customization_appearance_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "appearance");
  if (!raw) return;
  T obj = (__bridge T)raw;
  void* appPtr = nullptr;
  if (!call.AsNative(0, "NSAppearance", true, "appearance", &appPtr)) return;
  obj.appearance = (__bridge NSAppearance*)appPtr;
}

template <typename T>
static void Customization_effectiveAppearance_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "effectiveAppearance");
  if (!raw) return;
  T obj = (__bridge T)raw;
  call.ReturnNative({NacreKeep(obj.effectiveAppearance), "NSAppearance"});
}

}  // namespace nacre_bridge

@interface NacreAppearanceBridgeRegistration : NSObject
@end
@implementation NacreAppearanceBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "NSAppearance",
      {{"name", Appearance_name_Get, nullptr, nullptr}},
      {{"bestMatchFromAppearancesWithNames", Appearance_bestMatchFromAppearancesWithNames, nullptr}},
      {{"currentDrawingAppearance", Appearance_Static_currentDrawingAppearance_Get, nullptr, nullptr}},
      {{"appearanceNamed", Appearance_Static_appearanceNamed, nullptr}});

  NacreExtendNativeClass(
      "NSColorSpace", {}, {},
      {
          {"sRGBColorSpace", ColorSpace_Static_sRGBColorSpace_Get, nullptr, nullptr},
          {"displayP3ColorSpace", ColorSpace_Static_displayP3ColorSpace_Get, nullptr, nullptr},
          {"genericRGBColorSpace", ColorSpace_Static_genericRGBColorSpace_Get, nullptr, nullptr},
          {"deviceRGBColorSpace", ColorSpace_Static_deviceRGBColorSpace_Get, nullptr, nullptr},
      },
      {});

  NacreExtendNativeClass(
      "NSView",
      {
          {"appearance", Customization_appearance_Get<NSView*>, Customization_appearance_Set<NSView*>, nullptr},
          {"effectiveAppearance", Customization_effectiveAppearance_Get<NSView*>, nullptr, nullptr},
      },
      {});

  NacreExtendNativeClass(
      "NSWindow",
      {
          {"appearance", Customization_appearance_Get<NSWindow*>, Customization_appearance_Set<NSWindow*>, nullptr},
          {"effectiveAppearance", Customization_effectiveAppearance_Get<NSWindow*>, nullptr, nullptr},
      },
      {});

  NacreExtendNativeClass(
      "NSApplication",
      {
          {"appearance", Customization_appearance_Get<NSApplication*>, Customization_appearance_Set<NSApplication*>, nullptr},
          {"effectiveAppearance", Customization_effectiveAppearance_Get<NSApplication*>, nullptr, nullptr},
      },
      {});
}
@end
