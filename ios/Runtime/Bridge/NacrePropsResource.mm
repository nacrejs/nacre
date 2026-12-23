// Immutable value objects. UIColor's color-constant table, UIFont, UIImage, Blob.
//
// Property dispatch is split by capability domain; this file holds only this domain. The calling
// order is in NacreProperties.mm.

#import "NacreBridge.h"

namespace nacre_bridge {

// A Blob's type is written only by the runtime itself: after response.blob() gets the new Blob
// built natively, it writes the response's Content-Type into it (core/builtin/parts/23-fetch.js).
// The JS Blob class only has a getter
bool WriteResourceProperty(id object, NSString* key, id value, std::string* error) {
  if (![object isKindOfClass:NacreBlob.class] || ![key isEqualToString:@"type"]) return false;
  if (![value isKindOfClass:NSString.class]) {
    *error = "Blob type must be a string";
    return true;
  }
  ((NacreBlob*)object).type = value;
  return true;
}

id ReadResourceProperty(id object, NSString* key) {
  id value = nil;

  if (value == nil && [object isKindOfClass:NacreBlob.class]) {
    NacreBlob* blob = (NacreBlob*)object;
    if ([key isEqualToString:@"size"]) {
      value = @(blob.data.length);
    } else if ([key isEqualToString:@"type"]) {
      value = blob.type ?: @"";
    }
  }

  if (value == nil && [object isKindOfClass:UIFont.class]) {
    UIFont* font = (UIFont*)object;
    if ([key isEqualToString:@"familyName"]) {
      value = font.familyName;
    } else if ([key isEqualToString:@"fontName"]) {
      value = font.fontName;
    } else if ([key isEqualToString:@"pointSize"]) {
      value = @(font.pointSize);
    } else if ([key isEqualToString:@"ascender"]) {
      value = @(font.ascender);
    } else if ([key isEqualToString:@"descender"]) {
      value = @(font.descender);
    } else if ([key isEqualToString:@"capHeight"]) {
      value = @(font.capHeight);
    } else if ([key isEqualToString:@"xHeight"]) {
      value = @(font.xHeight);
    } else if ([key isEqualToString:@"lineHeight"]) {
      value = @(font.lineHeight);
    } else if ([key isEqualToString:@"leading"]) {
      value = @(font.leading);
    }
  }
  return value;
}

// Class-level read-only properties. Only UIColor's color constants for now, written as a table by
// hand: building a selector from a name and calling performSelector would open an entry point for
// arbitrary ObjC calls to JS, and that door stays closed until a general capability-exposure
// approach is ready.
NSDictionary<NSString*, UIColor*>* NamedColors() {
  static NSDictionary<NSString*, UIColor*>* colors = nil;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    colors = @{
      // UIColor.h: basic colors
      @"blackColor": UIColor.blackColor,
      @"darkGrayColor": UIColor.darkGrayColor,
      @"lightGrayColor": UIColor.lightGrayColor,
      @"whiteColor": UIColor.whiteColor,
      @"grayColor": UIColor.grayColor,
      @"redColor": UIColor.redColor,
      @"greenColor": UIColor.greenColor,
      @"blueColor": UIColor.blueColor,
      @"cyanColor": UIColor.cyanColor,
      @"yellowColor": UIColor.yellowColor,
      @"magentaColor": UIColor.magentaColor,
      @"orangeColor": UIColor.orangeColor,
      @"purpleColor": UIColor.purpleColor,
      @"brownColor": UIColor.brownColor,
      @"clearColor": UIColor.clearColor,
      // UIInterface.h: system colors
      @"systemRedColor": UIColor.systemRedColor,
      @"systemGreenColor": UIColor.systemGreenColor,
      @"systemBlueColor": UIColor.systemBlueColor,
      @"systemOrangeColor": UIColor.systemOrangeColor,
      @"systemYellowColor": UIColor.systemYellowColor,
      @"systemPinkColor": UIColor.systemPinkColor,
      @"systemPurpleColor": UIColor.systemPurpleColor,
      @"systemTealColor": UIColor.systemTealColor,
      @"systemIndigoColor": UIColor.systemIndigoColor,
      @"systemBrownColor": UIColor.systemBrownColor,
      @"systemMintColor": UIColor.systemMintColor,
      @"systemCyanColor": UIColor.systemCyanColor,
      @"systemGrayColor": UIColor.systemGrayColor,
      @"systemGray2Color": UIColor.systemGray2Color,
      @"systemGray3Color": UIColor.systemGray3Color,
      @"systemGray4Color": UIColor.systemGray4Color,
      @"systemGray5Color": UIColor.systemGray5Color,
      @"systemGray6Color": UIColor.systemGray6Color,
      // UIInterface.h: semantic colors, resolved dynamically from the appearance at draw time
      @"labelColor": UIColor.labelColor,
      @"secondaryLabelColor": UIColor.secondaryLabelColor,
      @"tertiaryLabelColor": UIColor.tertiaryLabelColor,
      @"quaternaryLabelColor": UIColor.quaternaryLabelColor,
      @"placeholderTextColor": UIColor.placeholderTextColor,
      @"separatorColor": UIColor.separatorColor,
      @"opaqueSeparatorColor": UIColor.opaqueSeparatorColor,
      @"linkColor": UIColor.linkColor,
      @"systemBackgroundColor": UIColor.systemBackgroundColor,
      @"secondarySystemBackgroundColor": UIColor.secondarySystemBackgroundColor,
      @"tertiarySystemBackgroundColor": UIColor.tertiarySystemBackgroundColor,
      @"systemGroupedBackgroundColor": UIColor.systemGroupedBackgroundColor,
      @"secondarySystemGroupedBackgroundColor": UIColor.secondarySystemGroupedBackgroundColor,
      @"tertiarySystemGroupedBackgroundColor": UIColor.tertiarySystemGroupedBackgroundColor,
      @"systemFillColor": UIColor.systemFillColor,
      @"secondarySystemFillColor": UIColor.secondarySystemFillColor,
      @"tertiarySystemFillColor": UIColor.tertiarySystemFillColor,
      @"quaternarySystemFillColor": UIColor.quaternarySystemFillColor,
    };
  });
  return colors;
}


// ---------------------------------------------------------------- color <-> spec
//
// Upper-layer colors are **strings**, but string parsing is done on the JS side (pure text
// processing); what crosses the bridge is a normalized spec. The native side only does two things:
// build a color from a spec, and turn a color back into a spec.
//
// The shapes of spec:
//   {"kind":"rgba","r":…,"g":…,"b":…,"a":…}
//   {"kind":"lightDark","light":{…},"dark":{…}}
//   {"kind":"name","name":"systemBlueColor"}     one of the 39 constants
//   {"kind":"asset","name":"BrandBlue"}          Asset Catalog
//   {"kind":"opaque"}                            reverse lookup only: cannot be expressed

namespace {

// Reverse lookup: pointer -> constant name. The constants are native singletons, so comparing
// pointers is enough
NSString* NameForColor(UIColor* color) {
  static NSDictionary<NSValue*, NSString*>* reverse = nil;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    NSMutableDictionary<NSValue*, NSString*>* table = [NSMutableDictionary dictionary];
    [NamedColors() enumerateKeysAndObjectsUsingBlock:^(NSString* name, UIColor* c, BOOL* stop) {
      table[[NSValue valueWithPointer:(__bridge const void*)c]] = name;
    }];
    reverse = table;
  });
  return reverse[[NSValue valueWithPointer:(__bridge const void*)color]];
}

// Whether it is a dynamic color: it is if resolving along any dimension gives different values.
//
// This step **cannot be skipped**: a dynamic color asked for its RGBA components does not fail but
// obediently returns the value for the current appearance. Without this check, systemBackground in
// dark mode would turn back into "#000000", which is wrong once switched to light, and **the loss
// goes unreported**.
BOOL IsDynamicColor(UIColor* color) {
  UITraitCollection* axes[][2] = {
    {[UITraitCollection traitCollectionWithUserInterfaceStyle:UIUserInterfaceStyleLight],
     [UITraitCollection traitCollectionWithUserInterfaceStyle:UIUserInterfaceStyleDark]},
    {[UITraitCollection traitCollectionWithAccessibilityContrast:UIAccessibilityContrastNormal],
     [UITraitCollection traitCollectionWithAccessibilityContrast:UIAccessibilityContrastHigh]},
    {[UITraitCollection traitCollectionWithUserInterfaceLevel:UIUserInterfaceLevelBase],
     [UITraitCollection traitCollectionWithUserInterfaceLevel:UIUserInterfaceLevelElevated]},
  };
  for (size_t i = 0; i < sizeof(axes) / sizeof(axes[0]); i++) {
    UIColor* a = [color resolvedColorWithTraitCollection:axes[i][0]];
    UIColor* b = [color resolvedColorWithTraitCollection:axes[i][1]];
    if (![a isEqual:b]) return YES;
  }
  return NO;
}

NSDictionary* RGBASpec(UIColor* color) {
  CGFloat r = 0, g = 0, b = 0, a = 0;
  if (![color getRed:&r green:&g blue:&b alpha:&a]) return nil;   // pattern colors end up here
  return @{@"kind": @"rgba", @"r": @(r), @"g": @(g), @"b": @(b), @"a": @(a)};
}

}  // namespace

UIColor* ColorFromSpec(id spec) {
  if (![spec isKindOfClass:NSDictionary.class]) return nil;
  NSString* kind = spec[@"kind"];
  if ([kind isEqualToString:@"rgba"]) {
    return [UIColor colorWithRed:SafeNumber(spec[@"r"])
                           green:SafeNumber(spec[@"g"])
                            blue:SafeNumber(spec[@"b"])
                           alpha:SafeNumber(spec[@"a"])];
  }
  if ([kind isEqualToString:@"name"]) {
    return NamedColors()[spec[@"name"] ?: @""];
  }
  if ([kind isEqualToString:@"asset"]) {
    NSString* name = spec[@"name"];
    return [name isKindOfClass:NSString.class] ? [UIColor colorNamed:name] : nil;
  }
  if ([kind isEqualToString:@"lightDark"]) {
    UIColor* light = ColorFromSpec(spec[@"light"]);
    UIColor* dark = ColorFromSpec(spec[@"dark"]);
    if (light == nil || dark == nil) return nil;
    // The provider block is **implemented in the native layer and does not call back into JS**; the
    // closure only captures two precomputed colors. So it does not need the "synchronous callback
    // into JS" mechanism; it is the same pattern as screen orientation: "when the system
    // needs an answer synchronously, turn it into state JS declares in advance".
    return [UIColor colorWithDynamicProvider:^UIColor*(UITraitCollection* traits) {
      return traits.userInterfaceStyle == UIUserInterfaceStyleDark ? dark : light;
    }];
  }
  return nil;
}

NSDictionary* ColorToSpec(UIColor* color) {
  if (color == nil) return nil;
  NSString* name = NameForColor(color);
  if (name) return @{@"kind": @"name", @"name": name};
  if (!IsDynamicColor(color)) {
    NSDictionary* rgba = RGBASpec(color);
    if (rgba) return rgba;
  }
  // Unnamed dynamic colors, pattern colors, HDR... cannot be expressed. **No approximation is made
  // up**: that would silently lose precision, which is exactly what this whole design refuses. The
  // JS side gives it a native(n) code name, which guarantees a round trip and honestly says "this
  // cannot be written out".
  return @{@"kind": @"opaque"};
}

// Method dispatch for colors. A branch of its own, returning whether it claims the call
bool ColorCallMethod(id object, const std::string& name, std::string* out) {
  if (![object isKindOfClass:UIColor.class]) return false;
  if (name != "nacreSpec") return false;
  *out = EncodeJSON(ColorToSpec((UIColor*)object));
  return true;
}

nacre::NativeObjectRef ReadClassObjectProperty(const std::string& className,
                                               const std::string& name) {
  // Registered domains. Keychain and the pasteboard go this way: the core does not know their names
  nacre::NativeObjectRef registered = NacreDispatchClassObject(className, name);
  if (!registered.class_name.empty()) return registered;
  if (className == "UIColor") {
    UIColor* color = NamedColors()[@(name.c_str())];
    if (color != nil) return {NacreKeep(color), "UIColor"};
  }
  return {};
}

void ReadResourceObjectArray(id object, const std::string& name,
                             std::vector<nacre::NativeObjectRef>& refs) {
  (void)object;
  (void)name;
  (void)refs;
}

}  // namespace nacre_bridge
