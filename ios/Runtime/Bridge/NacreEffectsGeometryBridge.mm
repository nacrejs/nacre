// Handwritten C++ native extensions for effects-geometry:
//   - UIBlurEffect.effectWithStyle, UIVibrancyEffect.effectForBlurEffect
//   - UIGlassEffect.effectWithStyle, UIGlassContainerEffect.spacing (>= 0)
//   - UIVisualEffectView custom ctor & effect getter/setter (polymorphic class resolution)
//   - UIWindowSceneGeometryPreferencesIOS custom ctor & interfaceOrientations mask
//   - UIWindowScene effectiveGeometry & statusBarManager properties
#import "NacreBridge.h"

#include <string>
#include <vector>

namespace nacre_bridge {

static void* RequireEffectsGeometrySelf(nacre::NativeCall& call, const char* what) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(call.IsInstance()
        ? std::string(what) + ": this object is not connected to a scene yet"
        : std::string(what) + ": Illegal invocation");
    return nullptr;
  }
  return raw;
}

static bool ParseBlurStyle(NSString* name, UIBlurEffectStyle* out) {
  static NSDictionary<NSString*, NSNumber*>* map = nil;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    map = @{
      @"extraLight": @(UIBlurEffectStyleExtraLight),
      @"light": @(UIBlurEffectStyleLight),
      @"dark": @(UIBlurEffectStyleDark),
      @"regular": @(UIBlurEffectStyleRegular),
      @"prominent": @(UIBlurEffectStyleProminent),
      @"systemUltraThinMaterial": @(UIBlurEffectStyleSystemUltraThinMaterial),
      @"systemThinMaterial": @(UIBlurEffectStyleSystemThinMaterial),
      @"systemMaterial": @(UIBlurEffectStyleSystemMaterial),
      @"systemThickMaterial": @(UIBlurEffectStyleSystemThickMaterial),
      @"systemChromeMaterial": @(UIBlurEffectStyleSystemChromeMaterial),
      @"systemUltraThinMaterialLight": @(UIBlurEffectStyleSystemUltraThinMaterialLight),
      @"systemThinMaterialLight": @(UIBlurEffectStyleSystemThinMaterialLight),
      @"systemMaterialLight": @(UIBlurEffectStyleSystemMaterialLight),
      @"systemThickMaterialLight": @(UIBlurEffectStyleSystemThickMaterialLight),
      @"systemChromeMaterialLight": @(UIBlurEffectStyleSystemChromeMaterialLight),
      @"systemUltraThinMaterialDark": @(UIBlurEffectStyleSystemUltraThinMaterialDark),
      @"systemThinMaterialDark": @(UIBlurEffectStyleSystemThinMaterialDark),
      @"systemMaterialDark": @(UIBlurEffectStyleSystemMaterialDark),
      @"systemThickMaterialDark": @(UIBlurEffectStyleSystemThickMaterialDark),
      @"systemChromeMaterialDark": @(UIBlurEffectStyleSystemChromeMaterialDark),
    };
  });
  NSNumber* num = map[name];
  if (num == nil) return false;
  *out = (UIBlurEffectStyle)num.integerValue;
  return true;
}

static bool ParseVibrancyStyle(NSString* name, UIVibrancyEffectStyle* out) {
  static NSDictionary<NSString*, NSNumber*>* map = nil;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    map = @{
      @"label": @(UIVibrancyEffectStyleLabel),
      @"secondaryLabel": @(UIVibrancyEffectStyleSecondaryLabel),
      @"tertiaryLabel": @(UIVibrancyEffectStyleTertiaryLabel),
      @"quaternaryLabel": @(UIVibrancyEffectStyleQuaternaryLabel),
      @"fill": @(UIVibrancyEffectStyleFill),
      @"secondaryFill": @(UIVibrancyEffectStyleSecondaryFill),
      @"tertiaryFill": @(UIVibrancyEffectStyleTertiaryFill),
      @"separator": @(UIVibrancyEffectStyleSeparator),
    };
  });
  NSNumber* num = map[name];
  if (num == nil) return false;
  *out = (UIVibrancyEffectStyle)num.integerValue;
  return true;
}

API_AVAILABLE(ios(26.0))
static bool ParseGlassStyle(NSString* name, UIGlassEffectStyle* out) {
  if ([name isEqualToString:@"regular"]) { *out = UIGlassEffectStyleRegular; return true; }
  if ([name isEqualToString:@"clear"]) { *out = UIGlassEffectStyleClear; return true; }
  return false;
}

static const char* VisualEffectClassName(UIVisualEffect* effect) {
  if ([effect isKindOfClass:UIBlurEffect.class]) return "UIBlurEffect";
  if ([effect isKindOfClass:UIVibrancyEffect.class]) return "UIVibrancyEffect";
  if (@available(iOS 26.0, *)) {
    if ([effect isKindOfClass:UIGlassEffect.class]) return "UIGlassEffect";
    if ([effect isKindOfClass:UIGlassContainerEffect.class]) return "UIGlassContainerEffect";
  }
  return "UIVisualEffect";
}

// ---- UIBlurEffect & UIVibrancyEffect & UIGlassEffect & UIGlassContainerEffect ----

static void BlurEffect_Static_effectWithStyle(nacre::NativeCall& call, void*) {
  std::string style_str;
  if (!call.AsString(0, &style_str)) return;
  NSString* style_ns = @(style_str.c_str());
  UIBlurEffectStyle style = UIBlurEffectStyleRegular;
  if (!ParseBlurStyle(style_ns, &style)) {
    call.ThrowTypeError(EnumError(
        @"effectWithStyle", style_ns,
        @"extraLight, light, dark, regular, prominent, systemUltraThinMaterial, "
         "systemThinMaterial, systemMaterial, systemThickMaterial, systemChromeMaterial, "
         "systemUltraThinMaterialLight, systemThinMaterialLight, systemMaterialLight, "
         "systemThickMaterialLight, systemChromeMaterialLight, systemUltraThinMaterialDark, "
         "systemThinMaterialDark, systemMaterialDark, systemThickMaterialDark, "
         "systemChromeMaterialDark"));
    return;
  }
  call.ReturnNative({NacreKeep([UIBlurEffect effectWithStyle:style]), "UIBlurEffect"});
}

static void VibrancyEffect_Static_effectForBlurEffect(nacre::NativeCall& call, void*) {
  void* blur_ptr = nullptr;
  if (!call.AsNative(0, "UIBlurEffect", false, "effectForBlurEffect", &blur_ptr)) return;
  UIBlurEffect* blur = (__bridge UIBlurEffect*)blur_ptr;
  if (call.ArgCount() > 1 && !call.IsNullOrUndefined(1) &&
      call.HasField(1, "style")) {
    nacre::JsValue sv = call.Field(call.Arg(1), "style");
    if (call.DescribeValue(sv) != "undefined") {
      std::string style_str;
      if (!call.ReadStringField(call.Arg(1), "style", &style_str)) return;
      NSString* style_ns = @(style_str.c_str());
      UIVibrancyEffectStyle style = UIVibrancyEffectStyleLabel;
      if (!ParseVibrancyStyle(style_ns, &style)) {
        call.ThrowTypeError(EnumError(
            @"style", style_ns,
            @"label, secondaryLabel, tertiaryLabel, quaternaryLabel, fill, secondaryFill, "
             "tertiaryFill, separator"));
        return;
      }
      call.ReturnNative({NacreKeep([UIVibrancyEffect effectForBlurEffect:blur style:style]),
                         "UIVibrancyEffect"});
      return;
    }
  }
  call.ReturnNative({NacreKeep([UIVibrancyEffect effectForBlurEffect:blur]), "UIVibrancyEffect"});
}

API_AVAILABLE(ios(26.0))
static void GlassEffect_Static_effectWithStyle(nacre::NativeCall& call, void*) {
  std::string style_str;
  if (!call.AsString(0, &style_str)) return;
  NSString* style_ns = @(style_str.c_str());
  UIGlassEffectStyle style = UIGlassEffectStyleRegular;
  if (!ParseGlassStyle(style_ns, &style)) {
    call.ThrowTypeError(EnumError(@"effectWithStyle", style_ns, @"regular, clear"));
    return;
  }
  call.ReturnNative({NacreKeep([UIGlassEffect effectWithStyle:style]), "UIGlassEffect"});
}

API_AVAILABLE(ios(26.0))
static void GlassContainerEffect_spacing_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireEffectsGeometrySelf(call, "spacing");
  if (!raw) return;
  UIGlassContainerEffect* eff = (__bridge UIGlassContainerEffect*)raw;
  call.ReturnNumber(eff.spacing);
}

API_AVAILABLE(ios(26.0))
static void GlassContainerEffect_spacing_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireEffectsGeometrySelf(call, "spacing");
  if (!raw) return;
  UIGlassContainerEffect* eff = (__bridge UIGlassContainerEffect*)raw;
  double spacing = 0.0;
  if (!call.AsDouble(0, "spacing", &spacing)) return;
  if (spacing < 0.0) {
    call.ThrowTypeError("spacing must be a non-negative number");
    return;
  }
  eff.spacing = (CGFloat)spacing;
}

// ---- UIVisualEffectView ----

void NacreEffectsGeometry_UIVisualEffectView_Ctor(nacre::NativeCall& call, void*) {
  UIVisualEffect* effect = nil;
  bool hasEffect = false;
  if (call.ArgCount() > 0 && !call.IsNullOrUndefined(0)) {
    void* eff_ptr = nullptr;
    if (!call.AsNative(0, "UIVisualEffect", true, "UIVisualEffectView", &eff_ptr)) return;
    effect = (__bridge UIVisualEffect*)eff_ptr;
    hasEffect = true;
  }
  UIVisualEffectView* view = [[UIVisualEffectView alloc] initWithEffect:effect];
  call.BindSelf({NacreKeep(view), "UIVisualEffectView"});
  if (hasEffect) call.Own("effect", call.Arg(0));
}

static void VisualEffectView_effect_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireEffectsGeometrySelf(call, "effect");
  if (!raw) return;
  UIVisualEffectView* view = (__bridge UIVisualEffectView*)raw;
  UIVisualEffect* eff = view.effect;
  if (eff == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnOwnedNative("effect", {NacreKeep(eff), VisualEffectClassName(eff)});
}

static void VisualEffectView_effect_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireEffectsGeometrySelf(call, "effect");
  if (!raw) return;
  UIVisualEffectView* view = (__bridge UIVisualEffectView*)raw;
  void* eff_ptr = nullptr;
  if (!call.AsNativeSetter(0, "UIVisualEffect", true, "effect", &eff_ptr)) return;
  view.effect = (__bridge UIVisualEffect*)eff_ptr;
  call.Own("effect", call.Arg(0));
}

// ---- UIWindowSceneGeometryPreferencesIOS & UIWindowScene ----

static bool ParseOrientationMask(const std::vector<std::string>& names,
                                 UIInterfaceOrientationMask* out, std::string* error) {
  static NSDictionary<NSString*, NSNumber*>* table = nil;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    table = @{
      @"portrait": @(UIInterfaceOrientationMaskPortrait),
      @"portraitUpsideDown": @(UIInterfaceOrientationMaskPortraitUpsideDown),
      @"landscapeLeft": @(UIInterfaceOrientationMaskLandscapeLeft),
      @"landscapeRight": @(UIInterfaceOrientationMaskLandscapeRight),
      @"landscape": @(UIInterfaceOrientationMaskLandscape),
      @"all": @(UIInterfaceOrientationMaskAll),
      @"allButUpsideDown": @(UIInterfaceOrientationMaskAllButUpsideDown),
    };
  });
  UIInterfaceOrientationMask mask = 0;
  for (const std::string& name : names) {
    NSString* ns = @(name.c_str());
    NSNumber* bit = table[ns];
    if (bit == nil) {
      *error = EnumError(
          @"interfaceOrientations", ns,
          @"portrait / portraitUpsideDown / landscapeLeft / landscapeRight / landscape / all / "
           "allButUpsideDown");
      return false;
    }
    mask |= bit.unsignedIntegerValue;
  }
  *out = mask;
  return true;
}

static std::vector<std::string> OrientationMaskToNames(UIInterfaceOrientationMask mask) {
  struct Entry { UIInterfaceOrientationMask bit; const char* name; };
  static const Entry kSingles[] = {
      {UIInterfaceOrientationMaskPortrait, "portrait"},
      {UIInterfaceOrientationMaskPortraitUpsideDown, "portraitUpsideDown"},
      {UIInterfaceOrientationMaskLandscapeLeft, "landscapeLeft"},
      {UIInterfaceOrientationMaskLandscapeRight, "landscapeRight"},
  };
  std::vector<std::string> out;
  for (const auto& e : kSingles) {
    if (mask & e.bit) out.push_back(e.name);
  }
  return out;
}

void NacreEffectsGeometry_UIWindowSceneGeometryPreferencesIOS_Ctor(nacre::NativeCall& call, void*) {
  UIInterfaceOrientationMask mask = 0;
  if (call.ArgCount() > 0 && !call.IsNullOrUndefined(0)) {
    std::vector<std::string> names;
    if (!call.AsStringArray(0, "interfaceOrientations", &names)) return;
    std::string err;
    if (!ParseOrientationMask(names, &mask, &err)) {
      call.ThrowTypeError(err);
      return;
    }
  }
  UIWindowSceneGeometryPreferencesIOS* prefs =
      [[UIWindowSceneGeometryPreferencesIOS alloc] initWithInterfaceOrientations:mask];
  call.BindSelf({NacreKeep(prefs), "UIWindowSceneGeometryPreferencesIOS"});
}

static void GeometryPrefs_interfaceOrientations_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireEffectsGeometrySelf(call, "interfaceOrientations");
  if (!raw) return;
  UIWindowSceneGeometryPreferencesIOS* prefs = (__bridge UIWindowSceneGeometryPreferencesIOS*)raw;
  call.ReturnStringArray(OrientationMaskToNames(prefs.interfaceOrientations));
}

static void GeometryPrefs_interfaceOrientations_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireEffectsGeometrySelf(call, "interfaceOrientations");
  if (!raw) return;
  UIWindowSceneGeometryPreferencesIOS* prefs = (__bridge UIWindowSceneGeometryPreferencesIOS*)raw;
  std::vector<std::string> names;
  if (!call.AsStringArray(0, "interfaceOrientations", &names)) return;
  UIInterfaceOrientationMask mask = 0;
  std::string err;
  if (!ParseOrientationMask(names, &mask, &err)) {
    call.ThrowTypeError(err);
    return;
  }
  prefs.interfaceOrientations = mask;
}

static void WindowScene_effectiveGeometry_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireEffectsGeometrySelf(call, "effectiveGeometry");
  if (!raw) return;
  UIWindowScene* scene = (__bridge UIWindowScene*)raw;
  call.ReturnNative({NacreKeep(scene.effectiveGeometry), "UIWindowSceneGeometry"});
}

static void WindowScene_statusBarManager_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireEffectsGeometrySelf(call, "statusBarManager");
  if (!raw) return;
  UIWindowScene* scene = (__bridge UIWindowScene*)raw;
  call.ReturnOwnedNative("statusBarManager",
                         {NacreKeep(scene.statusBarManager), "UIStatusBarManager"});
}

}  // namespace nacre_bridge

@interface NacreEffectsGeometryBridgeRegistration : NSObject
@end
@implementation NacreEffectsGeometryBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "UIBlurEffect", {}, {}, {},
      {{"effectWithStyle", BlurEffect_Static_effectWithStyle, nullptr}});
  NacreExtendNativeClass(
      "UIVibrancyEffect", {}, {}, {},
      {{"effectForBlurEffect", VibrancyEffect_Static_effectForBlurEffect, nullptr}});
  if (@available(iOS 26.0, *)) {
    NacreExtendNativeClass(
        "UIGlassEffect", {}, {}, {},
        {{"effectWithStyle", GlassEffect_Static_effectWithStyle, nullptr}});
    NacreExtendNativeClass(
        "UIGlassContainerEffect",
        {{"spacing", GlassContainerEffect_spacing_Get, GlassContainerEffect_spacing_Set, nullptr}},
        {}, {}, {});
  }
  NacreExtendNativeClass(
      "UIVisualEffectView",
      {{"effect", VisualEffectView_effect_Get, VisualEffectView_effect_Set, nullptr}},
      {}, {}, {});
  NacreExtendNativeClass(
      "UIWindowSceneGeometryPreferencesIOS",
      {{"interfaceOrientations", GeometryPrefs_interfaceOrientations_Get,
        GeometryPrefs_interfaceOrientations_Set, nullptr}},
      {}, {}, {});
  NacreExtendNativeClass(
      "UIWindowScene",
      {
          {"effectiveGeometry", WindowScene_effectiveGeometry_Get, nullptr, nullptr},
          {"statusBarManager", WindowScene_statusBarManager_Get, nullptr, nullptr},
      },
      {}, {}, {});
}
@end
