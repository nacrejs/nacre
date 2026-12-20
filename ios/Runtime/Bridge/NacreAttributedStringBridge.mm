// Handwritten C++ native bindings and extensions for the attributed-string domain:
//   - NSParagraphStyle.copy / mutableCopy
//   - NSMutableParagraphStyle non-negative / [0, 1] guarded setters
//   - NSShadow.shadowBlurRadius (>= 0) and pure-UIColor shadowColor
//   - NSTextAttachment.textAttachmentWithImage (with image ownership edge)
//   - NSAttributedString / NSMutableAttributedString constructors, attribute dictionaries
//     (pure UIColor), range/index validation, measuring, copy/mutableCopy, mutation methods
//   - Internal nacre:* helpers on NacreDomain for attributesAtIndex / enumerateAttributesInRange
//   - UILabel.attributedText and UIButton per-state attributedTitle extensions
#import "NacreBridge.h"

#include <cmath>
#include <string>
#include <utility>
#include <vector>

namespace nacre_bridge {

// ---- Attribute keys & bitmasks ----
// nacre:enum-type ASAttributeKey = NSAttributedStringKey
NACRE_STRING_ENUM_MAP(ASAttributeKey,
                      @[ @"font", NSFontAttributeName ],
                      @[ @"paragraphStyle", NSParagraphStyleAttributeName ],
                      @[ @"foregroundColor", NSForegroundColorAttributeName ],
                      @[ @"backgroundColor", NSBackgroundColorAttributeName ],
                      @[ @"ligature", NSLigatureAttributeName ],
                      @[ @"kern", NSKernAttributeName ],
                      @[ @"tracking", NSTrackingAttributeName ],
                      @[ @"strikethroughStyle", NSStrikethroughStyleAttributeName ],
                      @[ @"underlineStyle", NSUnderlineStyleAttributeName ],
                      @[ @"strokeColor", NSStrokeColorAttributeName ],
                      @[ @"strokeWidth", NSStrokeWidthAttributeName ],
                      @[ @"shadow", NSShadowAttributeName ],
                      @[ @"attachment", NSAttachmentAttributeName ],
                      @[ @"link", NSLinkAttributeName ],
                      @[ @"baselineOffset", NSBaselineOffsetAttributeName ],
                      @[ @"underlineColor", NSUnderlineColorAttributeName ],
                      @[ @"strikethroughColor", NSStrikethroughColorAttributeName ])

// nacre:enum-type ASUnderlineStyle = NSUnderlineStyle
NACRE_MASK_MAP(ASUnderlineStyle, NSUnderlineStyle,
               @"single": @(NSUnderlineStyleSingle),
               @"thick": @(NSUnderlineStyleThick),
               @"double": @(NSUnderlineStyleDouble),
               @"patternDot": @(NSUnderlineStylePatternDot),
               @"patternDash": @(NSUnderlineStylePatternDash),
               @"patternDashDot": @(NSUnderlineStylePatternDashDot),
               @"patternDashDotDot": @(NSUnderlineStylePatternDashDotDot),
               @"byWord": @(NSUnderlineStyleByWord))

// nacre:enum-type ASStringDrawingOptions = NSStringDrawingOptions
NACRE_MASK_MAP(ASStringDrawingOptions, NSStringDrawingOptions,
               @"usesLineFragmentOrigin": @(NSStringDrawingUsesLineFragmentOrigin),
               @"usesFontLeading": @(NSStringDrawingUsesFontLeading),
               @"usesDeviceMetrics": @(NSStringDrawingUsesDeviceMetrics),
               @"truncatesLastVisibleLine": @(NSStringDrawingTruncatesLastVisibleLine))

static constexpr NSInteger kASUnderlineLineMask = 0x0F;
static constexpr NSInteger kASUnderlinePatternMask = 0x0700;

static void* RequireAttributedSelf(nacre::NativeCall& call, const char* what) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(call.IsInstance()
        ? std::string(what) + ": this object is not connected to a scene yet"
        : std::string(what) + ": Illegal invocation");
    return nullptr;
  }
  return raw;
}

// ---- Underline style conversion ----

static NSArray<NSString*>* UnderlineNamesArray(NSInteger value) {
  NSMutableArray<NSString*>* out = [NSMutableArray array];
  switch (value & kASUnderlineLineMask) {
    case NSUnderlineStyleSingle: [out addObject:@"single"]; break;
    case NSUnderlineStyleThick: [out addObject:@"thick"]; break;
    case NSUnderlineStyleDouble: [out addObject:@"double"]; break;
    default: break;
  }
  switch (value & kASUnderlinePatternMask) {
    case NSUnderlineStylePatternDot: [out addObject:@"patternDot"]; break;
    case NSUnderlineStylePatternDash: [out addObject:@"patternDash"]; break;
    case NSUnderlineStylePatternDashDot: [out addObject:@"patternDashDot"]; break;
    case NSUnderlineStylePatternDashDotDot: [out addObject:@"patternDashDotDot"]; break;
    default: break;
  }
  if (value & NSUnderlineStyleByWord) [out addObject:@"byWord"];
  return out;
}

static std::vector<std::string> UnderlineNamesVec(NSInteger value) {
  NSArray<NSString*>* arr = UnderlineNamesArray(value);
  std::vector<std::string> out;
  out.reserve(arr.count);
  for (NSString* s in arr) out.push_back(s.UTF8String);
  return out;
}

static bool ParseUnderlineNamesVec(nacre::NativeCall& call, const char* what,
                                   const std::vector<std::string>& names, NSInteger* out) {
  NSMutableArray<NSString*>* arr = [NSMutableArray arrayWithCapacity:names.size()];
  for (const std::string& n : names) [arr addObject:@(n.c_str())];
  NSUnderlineStyle mask = NSUnderlineStyleNone;
  id bad = nil;
  if (!ASUnderlineStyleFromNames(arr, &mask, &bad)) {
    std::string err = bad != nil
        ? EnumError(@(what), bad, NamesForASUnderlineStyle())
        : [NSString stringWithFormat:@"%s must be an array of style names; expected any of: %@",
                                     what, NamesForASUnderlineStyle()]
              .UTF8String;
    call.ThrowTypeError(err);
    return false;
  }
  NSUInteger lines = 0;
  NSUInteger patterns = 0;
  for (NSString* name in arr) {
    if ([name isEqualToString:@"single"] || [name isEqualToString:@"thick"] ||
        [name isEqualToString:@"double"]) {
      lines++;
    } else if ([name hasPrefix:@"pattern"]) {
      patterns++;
    }
  }
  if (lines > 1) {
    call.ThrowTypeError(std::string(what) + " takes at most one of single / thick / double");
    return false;
  }
  if (patterns > 1) {
    call.ThrowTypeError(
        std::string(what) +
        " takes at most one of patternDot / patternDash / patternDashDot / patternDashDotDot");
    return false;
  }
  *out = (NSInteger)mask;
  return true;
}

// ---- Count, index, and range validation ----

static bool ReadNonNegativeCount(nacre::NativeCall& call, double raw, const char* what,
                                 NSUInteger* out) {
  double d = std::trunc(raw) + 0.0;
  if (d < 0.0) {
    call.ThrowTypeError(std::string(what) + " must be a non-negative integer");
    return false;
  }
  static constexpr double kLargest = 9007199254740991.0;
  *out = static_cast<NSUInteger>(d > kLargest ? kLargest : d);
  return true;
}

static bool ReadAttrIndexValue(nacre::NativeCall& call, nacre::JsValue val, const char* what,
                               NSUInteger length, BOOL allowEnd, NSUInteger* out) {
  double raw = 0.0;
  if (!call.AsDoubleValue(val, what, &raw)) return false;
  if (!ReadNonNegativeCount(call, raw, what, out)) return false;
  if (*out > length || (!allowEnd && *out == length)) {
    NSString* msg = [NSString
        stringWithFormat:@"%s %lu is out of bounds; the string length is %lu", what,
                         (unsigned long)*out, (unsigned long)length];
    call.ThrowTypeError(msg.UTF8String);
    return false;
  }
  return true;
}

static bool ReadAttrRangeValue(nacre::NativeCall& call, nacre::JsValue val, const char* what,
                               NSUInteger length, NSRange* out) {
  double rawLoc = 0.0;
  double rawLen = 0.0;
  std::string locLabel = std::string(what) + ".location";
  std::string lenLabel = std::string(what) + ".length";
  if (!call.ReadDoubleField(val, "location", locLabel.c_str(), &rawLoc)) return false;
  if (!call.ReadDoubleField(val, "length", lenLabel.c_str(), &rawLen)) return false;
  NSUInteger loc = 0;
  NSUInteger count = 0;
  if (!ReadNonNegativeCount(call, rawLoc, locLabel.c_str(), &loc)) return false;
  if (!ReadNonNegativeCount(call, rawLen, lenLabel.c_str(), &count)) return false;
  if (loc + count > length) {
    NSString* msg = [NSString
        stringWithFormat:@"%s {%lu, %lu} is out of bounds; the string length is %lu", what,
                         (unsigned long)loc, (unsigned long)count, (unsigned long)length];
    call.ThrowTypeError(msg.UTF8String);
    return false;
  }
  *out = NSMakeRange(loc, count);
  return true;
}

static bool AttrCountLegacy(NSString* what, id value, NSUInteger* out, std::string* error) {
  if (!RequireInteger(value, what, error)) return false;
  double d = SafeNumber(value);
  if (d < 0) {
    *error = [NSString stringWithFormat:@"%@ must be a non-negative integer", what].UTF8String;
    return false;
  }
  static constexpr double kLargest = 9007199254740991.0;
  *out = static_cast<NSUInteger>(d > kLargest ? kLargest : d);
  return true;
}

static bool AttrIndexLegacy(NSString* what, id value, NSUInteger length, BOOL allowEnd,
                            NSUInteger* out, std::string* error) {
  if (!AttrCountLegacy(what, value, out, error)) return false;
  if (*out > length || (!allowEnd && *out == length)) {
    *error = [NSString stringWithFormat:@"%@ %lu is out of bounds; the string length is %lu",
                                        what, (unsigned long)*out, (unsigned long)length]
                 .UTF8String;
    return false;
  }
  return true;
}

static bool AttrRangeLegacy(NSString* what, id value, NSUInteger length, NSRange* out,
                            std::string* error) {
  if (![value isKindOfClass:NSDictionary.class]) {
    *error = [NSString stringWithFormat:@"%@ needs an object with location and length", what]
                 .UTF8String;
    return false;
  }
  NSDictionary* dict = (NSDictionary*)value;
  NSUInteger location = 0;
  NSUInteger count = 0;
  if (!AttrCountLegacy([what stringByAppendingString:@".location"], dict[@"location"], &location,
                       error)) {
    return false;
  }
  if (!AttrCountLegacy([what stringByAppendingString:@".length"], dict[@"length"], &count,
                       error)) {
    return false;
  }
  if (location + count > length) {
    *error = [NSString stringWithFormat:
                 @"%@ {%lu, %lu} is out of bounds; the string length is %lu", what,
                 (unsigned long)location, (unsigned long)count, (unsigned long)length]
                 .UTF8String;
    return false;
  }
  *out = NSMakeRange(location, count);
  return true;
}

// ---- Attribute dictionaries: JS -> native (pure UIColor) ----

static bool IsColorAttrName(const std::string& name) {
  return name == "foregroundColor" || name == "backgroundColor" || name == "strokeColor" ||
         name == "underlineColor" || name == "strikethroughColor";
}

static bool ReadAttributeField(nacre::NativeCall& call, nacre::JsValue container,
                               const char* fieldKey, const std::string& attrName,
                               id* outObj, std::vector<nacre::JsValue>* keptVals) {
  nacre::JsValue val = call.Field(container, fieldKey);
  if (attrName == "font") {
    void* ptr = nullptr;
    if (!call.AsNativeValue(val, "UIFont", false, "font", &ptr)) return false;
    *outObj = (__bridge UIFont*)ptr;
    keptVals->push_back(val);
    return true;
  }
  if (IsColorAttrName(attrName)) {
    void* ptr = nullptr;
    if (!call.AsNativeValue(val, "UIColor", false, attrName.c_str(), &ptr)) return false;
    *outObj = (__bridge UIColor*)ptr;
    keptVals->push_back(val);
    return true;
  }
  if (attrName == "paragraphStyle") {
    void* ptr = nullptr;
    if (!call.AsNativeValue(val, "NSParagraphStyle", false, "paragraphStyle", &ptr)) return false;
    *outObj = [(__bridge NSParagraphStyle*)ptr copy];
    return true;
  }
  if (attrName == "shadow") {
    void* ptr = nullptr;
    if (!call.AsNativeValue(val, "NSShadow", false, "shadow", &ptr)) return false;
    *outObj = [(__bridge NSShadow*)ptr copy];
    return true;
  }
  if (attrName == "attachment") {
    void* ptr = nullptr;
    if (!call.AsNativeValue(val, "NSTextAttachment", false, "attachment", &ptr)) return false;
    *outObj = (__bridge NSTextAttachment*)ptr;
    keptVals->push_back(val);
    return true;
  }
  if (attrName == "ligature") {
    double d = 0.0;
    if (!call.AsDoubleValue(val, "ligature", &d)) return false;
    *outObj = @(static_cast<NSInteger>(std::trunc(d) + 0.0));
    return true;
  }
  if (attrName == "kern" || attrName == "tracking" || attrName == "strokeWidth" ||
      attrName == "baselineOffset") {
    double d = 0.0;
    if (!call.AsDoubleValue(val, attrName.c_str(), &d)) return false;
    *outObj = @(d);
    return true;
  }
  if (attrName == "underlineStyle" || attrName == "strikethroughStyle") {
    std::vector<std::string> names;
    if (!call.ReadStringArrayField(container, fieldKey, attrName.c_str(), &names)) return false;
    NSInteger mask = 0;
    if (!ParseUnderlineNamesVec(call, attrName.c_str(), names, &mask)) return false;
    *outObj = @(mask);
    return true;
  }
  if (attrName == "link") {
    std::string desc = call.DescribeValue(val);
    NSString* str = @"";
    if (desc != "null" && desc != "undefined") {
      std::u16string u16;
      if (!call.AsUtf16Value(val, &u16)) return false;
      str = NSStringFromUtf16(u16);
    }
    NSURL* url = [NSURL URLWithString:str encodingInvalidCharacters:NO];
    *outObj = url != nil ? (id)url : (id)str;
    return true;
  }
  call.ThrowTypeError(EnumError(@"NSAttributedString attribute", @(attrName.c_str()),
                                NamesForASAttributeKey()));
  return false;
}

static bool ReadAttributesDict(nacre::NativeCall& call, int argIndex, const char* optsSubfieldKey,
                               const char* what,
                               NSDictionary<NSAttributedStringKey, id>** outAttrs,
                               std::vector<nacre::JsValue>* keptVals) {
  keptVals->clear();
  if (argIndex >= call.ArgCount() || call.IsNullOrUndefined(argIndex)) {
    *outAttrs = @{};
    return true;
  }
  nacre::JsValue attrsVal = call.Arg(argIndex);
  if (optsSubfieldKey != nullptr) {
    if (!call.IsObjectValue(attrsVal) || call.DescribeValue(attrsVal) == "an array") {
      call.ThrowTypeError(std::string(what) + " options must be an object");
      return false;
    }
    if (!call.HasField(argIndex, optsSubfieldKey)) {
      *outAttrs = @{};
      return true;
    }
    attrsVal = call.Field(attrsVal, optsSubfieldKey);
    std::string subDesc = call.DescribeValue(attrsVal);
    if (subDesc == "null" || subDesc == "undefined") {
      *outAttrs = @{};
      return true;
    }
  }
  if (!call.IsObjectValue(attrsVal) || call.DescribeValue(attrsVal) == "an array") {
    call.ThrowTypeError(std::string(what) + ": attributes must be an object or null, got " +
                        call.DescribeValue(attrsVal));
    return false;
  }

  NSMutableDictionary<NSAttributedStringKey, id>* dict = [NSMutableDictionary dictionary];
  for (NSArray* pair in ASAttributeKeyPairs()) {
    NSString* jsName = pair[0];
    NSAttributedStringKey objcKey = pair[1];
    nacre::JsValue fv = call.Field(attrsVal, jsName.UTF8String);
    if (fv.opaque == nullptr || call.DescribeValue(fv) == "undefined") continue;
    id converted = nil;
    if (!ReadAttributeField(call, attrsVal, jsName.UTF8String, jsName.UTF8String,
                            &converted, keptVals)) {
      return false;
    }
    dict[objcKey] = converted;
  }

  // Detect any unknown enumerable keys on the attributes object.
  std::string json;
  if (!call.AsPacked(argIndex, &json)) return false;
  id decoded = DecodeJSON(json);
  id checkTarget = optsSubfieldKey != nullptr
      ? ([decoded isKindOfClass:NSDictionary.class] ? decoded[@(optsSubfieldKey)] : nil)
      : decoded;
  if ([checkTarget isKindOfClass:NSDictionary.class]) {
    for (id keyObj in (NSDictionary*)checkTarget) {
      NSString* keyStr = [keyObj isKindOfClass:NSString.class] ? (NSString*)keyObj : nil;
      if (keyStr == nil || ASAttributeKeyFromName(keyStr) == nil) {
        call.ThrowTypeError(EnumError(@"NSAttributedString attribute", keyObj,
                                      NamesForASAttributeKey()));
        return false;
      }
    }
  }

  *outAttrs = dict;
  return true;
}

static void OwnKeptOnSelf(nacre::NativeCall& call, const std::vector<nacre::JsValue>& kept) {
  for (nacre::JsValue v : kept) call.OwnOne("attributes", v);
}

static void OwnKeptOnTarget(nacre::NativeCall& call, nacre::JsValue target,
                            const std::vector<nacre::JsValue>& kept) {
  for (size_t i = 0; i < kept.size(); ++i) {
    std::string slot = "attr:" + std::to_string(i);
    call.OwnOn(target, slot.c_str(), kept[i]);
  }
}

// ---- Attribute dictionaries: native -> JS (for nacre:* internal helpers) ----

static const char* AttributeObjectClass(NSString* name, id value, BOOL* skip) {
  *skip = NO;
  auto expect = [&](Class cls, const char* className) -> const char* {
    if (![value isKindOfClass:cls]) *skip = YES;
    return className;
  };
  if ([name isEqualToString:@"font"]) return expect(UIFont.class, "UIFont");
  if ([name isEqualToString:@"foregroundColor"] || [name isEqualToString:@"backgroundColor"] ||
      [name isEqualToString:@"strokeColor"] || [name isEqualToString:@"underlineColor"] ||
      [name isEqualToString:@"strikethroughColor"]) {
    return expect(UIColor.class, "UIColor");
  }
  if ([name isEqualToString:@"paragraphStyle"]) {
    return expect(NSParagraphStyle.class, "NSParagraphStyle");
  }
  if ([name isEqualToString:@"shadow"]) return expect(NSShadow.class, "NSShadow");
  if ([name isEqualToString:@"attachment"]) {
    return expect(NSTextAttachment.class, "NSTextAttachment");
  }
  return nullptr;
}

static void SplitAttributes(NSDictionary<NSAttributedStringKey, id>* attrs,
                            NSMutableDictionary* info,
                            std::vector<nacre::NativeObjectRef>* refs) {
  NSMutableDictionary* values = [NSMutableDictionary dictionary];
  NSMutableArray<NSString*>* objects = [NSMutableArray array];
  for (NSArray* pair in ASAttributeKeyPairs()) {
    NSString* name = pair[0];
    id value = attrs[(NSAttributedStringKey)pair[1]];
    if (value == nil) continue;
    BOOL skip = NO;
    const char* className = AttributeObjectClass(name, value, &skip);
    if (skip) continue;
    if (className != nullptr) {
      [objects addObject:name];
      if (refs != nullptr) {
        id given = value;
        if ([name isEqualToString:@"paragraphStyle"] || [name isEqualToString:@"shadow"]) {
          given = [value copy];
        }
        refs->push_back({NacreKeep(given), className});
      }
      continue;
    }
    if ([name isEqualToString:@"underlineStyle"] || [name isEqualToString:@"strikethroughStyle"]) {
      if ([value isKindOfClass:NSNumber.class]) {
        values[name] = UnderlineNamesArray([(NSNumber*)value integerValue]);
      }
    } else if ([name isEqualToString:@"link"]) {
      if ([value isKindOfClass:NSURL.class]) {
        values[name] = ((NSURL*)value).absoluteString ?: @"";
      } else if ([value isKindOfClass:NSString.class]) {
        values[name] = value;
      }
    } else if ([value isKindOfClass:NSNumber.class]) {
      values[name] = value;
    }
  }
  if (info != nil) {
    info[@"values"] = values;
    info[@"objects"] = objects;
  }
}

// ---- NSParagraphStyle ----

static void ParagraphStyle_copy(nacre::NativeCall& call, void*) {
  auto* raw = RequireAttributedSelf(call, "copy");
  if (!raw) return;
  NSParagraphStyle* style = (__bridge NSParagraphStyle*)raw;
  call.ReturnNative({NacreKeep([style copy]), "NSParagraphStyle"});
}

static void ParagraphStyle_mutableCopy(nacre::NativeCall& call, void*) {
  auto* raw = RequireAttributedSelf(call, "mutableCopy");
  if (!raw) return;
  NSParagraphStyle* style = (__bridge NSParagraphStyle*)raw;
  call.ReturnNative({NacreKeep([style mutableCopy]), "NSMutableParagraphStyle"});
}

// ---- NSMutableParagraphStyle guarded properties ----

static bool ReadNonNegativeDouble(nacre::NativeCall& call, const char* what, double* out) {
  if (!call.AsDouble(0, what, out)) return false;
  if (*out < 0.0) {
    call.ThrowTypeError(std::string(what) + " must be a non-negative number");
    return false;
  }
  return true;
}

#define NACRE_MUTABLE_PARA_NONNEG_PROP(PropName)                                               \
  static void MutableParagraphStyle_##PropName##_Get(nacre::NativeCall& call, void*) {         \
    auto* raw = RequireAttributedSelf(call, #PropName);                                        \
    if (!raw) return;                                                                          \
    call.ReturnNumber(static_cast<double>(((__bridge NSMutableParagraphStyle*)raw).PropName)); \
  }                                                                                            \
  static void MutableParagraphStyle_##PropName##_Set(nacre::NativeCall& call, void*) {         \
    auto* raw = RequireAttributedSelf(call, #PropName);                                        \
    if (!raw) return;                                                                          \
    double v = 0.0;                                                                            \
    if (!ReadNonNegativeDouble(call, #PropName, &v)) return;                                   \
    ((__bridge NSMutableParagraphStyle*)raw).PropName = static_cast<CGFloat>(v);               \
  }

NACRE_MUTABLE_PARA_NONNEG_PROP(lineSpacing)
NACRE_MUTABLE_PARA_NONNEG_PROP(paragraphSpacing)
NACRE_MUTABLE_PARA_NONNEG_PROP(paragraphSpacingBefore)
NACRE_MUTABLE_PARA_NONNEG_PROP(firstLineHeadIndent)
NACRE_MUTABLE_PARA_NONNEG_PROP(headIndent)
NACRE_MUTABLE_PARA_NONNEG_PROP(minimumLineHeight)
NACRE_MUTABLE_PARA_NONNEG_PROP(maximumLineHeight)
NACRE_MUTABLE_PARA_NONNEG_PROP(lineHeightMultiple)
NACRE_MUTABLE_PARA_NONNEG_PROP(defaultTabInterval)

#undef NACRE_MUTABLE_PARA_NONNEG_PROP

static void MutableParagraphStyle_hyphenationFactor_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireAttributedSelf(call, "hyphenationFactor");
  if (!raw) return;
  call.ReturnNumber(
      static_cast<double>(((__bridge NSMutableParagraphStyle*)raw).hyphenationFactor));
}

static void MutableParagraphStyle_hyphenationFactor_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireAttributedSelf(call, "hyphenationFactor");
  if (!raw) return;
  double v = 0.0;
  if (!call.AsDouble(0, "hyphenationFactor", &v)) return;
  if (v < 0.0 || v > 1.0) {
    call.ThrowTypeError("hyphenationFactor must be between 0 and 1");
    return;
  }
  ((__bridge NSMutableParagraphStyle*)raw).hyphenationFactor = static_cast<float>(v);
}

// ---- NSShadow ----

static void Shadow_shadowBlurRadius_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireAttributedSelf(call, "shadowBlurRadius");
  if (!raw) return;
  call.ReturnNumber(static_cast<double>(((__bridge NSShadow*)raw).shadowBlurRadius));
}

static void Shadow_shadowBlurRadius_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireAttributedSelf(call, "shadowBlurRadius");
  if (!raw) return;
  double v = 0.0;
  if (!ReadNonNegativeDouble(call, "shadowBlurRadius", &v)) return;
  ((__bridge NSShadow*)raw).shadowBlurRadius = static_cast<CGFloat>(v);
}

static void Shadow_shadowColor_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireAttributedSelf(call, "shadowColor");
  if (!raw) return;
  id color = ((__bridge NSShadow*)raw).shadowColor;
  UIColor* uc = [color isKindOfClass:UIColor.class] ? (UIColor*)color : nil;
  call.ReturnOwnedNative("shadowColor", {NacreKeep(uc), "UIColor"});
}

static void Shadow_shadowColor_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireAttributedSelf(call, "shadowColor");
  if (!raw) return;
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "UIColor", true, "shadowColor", &ptr)) return;
  ((__bridge NSShadow*)raw).shadowColor = (__bridge UIColor*)ptr;
  call.Own("shadowColor", call.Arg(0));
}

// ---- NSTextAttachment ----

static void TextAttachment_Static_textAttachmentWithImage(nacre::NativeCall& call, void*) {
  void* ptr = nullptr;
  if (!call.AsNative(0, "UIImage", false, "textAttachmentWithImage", &ptr)) return;
  NSTextAttachment* att = [NSTextAttachment textAttachmentWithImage:(__bridge UIImage*)ptr];
  nacre::JsValue ret = call.WrapObject({NacreKeep(att), "NSTextAttachment"});
  call.OwnOn(ret, "image", call.Arg(0));
  call.ReturnValue(ret);
}

// ---- NSAttributedString & NSMutableAttributedString constructors ----

static void ConstructAttributedString(nacre::NativeCall& call, bool isMutable) {
  const char* className = isMutable ? "NSMutableAttributedString" : "NSAttributedString";
  Class cls = isMutable ? NSMutableAttributedString.class : NSAttributedString.class;

  if (call.ArgCount() == 0 ||
      (call.IsNullOrUndefined(0) && (call.ArgCount() < 2 || call.IsNullOrUndefined(1)))) {
    // Distinguish `new NSAttributedString(null)` (string "") vs `new NSAttributedString()` — both
    // produce an empty attributed string.
    id obj = [[cls alloc] init];
    call.BindSelf({NacreKeep(obj), className});
    return;
  }

  nacre::JsValue arg0 = call.Arg(0);
  if (call.IsObjectValue(arg0)) {
    void* srcPtr = nullptr;
    if (!call.AsNative(0, "NSAttributedString", false, className, &srcPtr)) return;
    if (call.ArgCount() > 1 && !call.IsNullOrUndefined(1)) {
      call.ThrowTypeError(std::string(className) + " needs a string, or another NSAttributedString");
      return;
    }
    id obj = [[cls alloc] initWithAttributedString:(__bridge NSAttributedString*)srcPtr];
    call.BindSelf({NacreKeep(obj), className});
    call.OwnOne("sources", arg0);
    return;
  }

  NSString* str = @"";
  if (!call.IsNullOrUndefined(0)) {
    std::u16string u16;
    if (!call.AsUtf16(0, &u16)) return;
    str = NSStringFromUtf16(u16);
  }
  NSDictionary<NSAttributedStringKey, id>* attrs = nil;
  std::vector<nacre::JsValue> kept;
  std::string what = std::string("new ") + className;
  if (!ReadAttributesDict(call, 1, nullptr, what.c_str(), &attrs, &kept)) return;
  id obj = [[cls alloc] initWithString:str attributes:attrs];
  call.BindSelf({NacreKeep(obj), className});
  OwnKeptOnSelf(call, kept);
}

void NacreAttributedString_NSAttributedString_Ctor(nacre::NativeCall& call, void*) {
  ConstructAttributedString(call, false);
}

void NacreAttributedString_NSMutableAttributedString_Ctor(nacre::NativeCall& call, void*) {
  ConstructAttributedString(call, true);
}

// ---- NSAttributedString methods & statics ----

static void AttributedString_Static_attributedStringWithAttachment(nacre::NativeCall& call, void*) {
  void* attPtr = nullptr;
  if (!call.AsNative(0, "NSTextAttachment", false, "attributedStringWithAttachment", &attPtr)) {
    return;
  }
  NSDictionary<NSAttributedStringKey, id>* attrs = nil;
  std::vector<nacre::JsValue> kept;
  if (!ReadAttributesDict(call, 1, "attributes", "attributedStringWithAttachment", &attrs, &kept)) {
    return;
  }
  NSAttributedString* text =
      [NSAttributedString attributedStringWithAttachment:(__bridge NSTextAttachment*)attPtr
                                              attributes:attrs];
  nacre::JsValue ret = call.WrapObject({NacreKeep(text), "NSAttributedString"});
  call.OwnOn(ret, "attachment", call.Arg(0));
  OwnKeptOnTarget(call, ret, kept);
  call.ReturnValue(ret);
}

static void AttributedString_attribute(nacre::NativeCall& call, void*) {
  auto* raw = RequireAttributedSelf(call, "attribute");
  if (!raw) return;
  NSAttributedString* text = (__bridge NSAttributedString*)raw;

  std::string nameStr;
  if (!call.AsString(0, &nameStr)) return;
  NSAttributedStringKey key = ASAttributeKeyFromName(@(nameStr.c_str()));
  if (key == nil) {
    call.ThrowTypeError(EnumError(@"NSAttributedString attribute", @(nameStr.c_str()),
                                  NamesForASAttributeKey()));
    return;
  }
  if (call.ArgCount() < 2 || !call.IsObjectValue(call.Arg(1)) || !call.HasField(1, "atIndex")) {
    call.ThrowTypeError("attribute needs { atIndex }");
    return;
  }
  NSUInteger idx = 0;
  if (!ReadAttrIndexValue(call, call.Field(call.Arg(1), "atIndex"), "attributesAtIndex index",
                          text.length, NO, &idx)) {
    return;
  }
  id value = [text attribute:key atIndex:idx effectiveRange:nullptr];
  if (value == nil) {
    call.ReturnNull();
    return;
  }
  if (nameStr == "font") {
    if (![value isKindOfClass:UIFont.class]) { call.ReturnNull(); return; }
    nacre::JsValue wrapped = call.WrapObject({NacreKeep(value), "UIFont"});
    call.OwnOne("attributes", wrapped);
    call.ReturnValue(wrapped);
    return;
  }
  if (IsColorAttrName(nameStr)) {
    if (![value isKindOfClass:UIColor.class]) { call.ReturnNull(); return; }
    nacre::JsValue wrapped = call.WrapObject({NacreKeep(value), "UIColor"});
    call.OwnOne("attributes", wrapped);
    call.ReturnValue(wrapped);
    return;
  }
  if (nameStr == "paragraphStyle") {
    if (![value isKindOfClass:NSParagraphStyle.class]) { call.ReturnNull(); return; }
    call.ReturnNative({NacreKeep([value copy]), "NSParagraphStyle"});
    return;
  }
  if (nameStr == "shadow") {
    if (![value isKindOfClass:NSShadow.class]) { call.ReturnNull(); return; }
    call.ReturnNative({NacreKeep([value copy]), "NSShadow"});
    return;
  }
  if (nameStr == "attachment") {
    if (![value isKindOfClass:NSTextAttachment.class]) { call.ReturnNull(); return; }
    nacre::JsValue wrapped = call.WrapObject({NacreKeep(value), "NSTextAttachment"});
    call.OwnOne("attributes", wrapped);
    call.ReturnValue(wrapped);
    return;
  }
  if (nameStr == "ligature") {
    if (![value isKindOfClass:NSNumber.class]) { call.ReturnNull(); return; }
    call.ReturnInt(static_cast<int64_t>([(NSNumber*)value integerValue]));
    return;
  }
  if (nameStr == "kern" || nameStr == "tracking" || nameStr == "strokeWidth" ||
      nameStr == "baselineOffset") {
    if (![value isKindOfClass:NSNumber.class]) { call.ReturnNull(); return; }
    call.ReturnNumber([(NSNumber*)value doubleValue]);
    return;
  }
  if (nameStr == "underlineStyle" || nameStr == "strikethroughStyle") {
    if (![value isKindOfClass:NSNumber.class]) { call.ReturnNull(); return; }
    call.ReturnStringArray(UnderlineNamesVec([(NSNumber*)value integerValue]));
    return;
  }
  if (nameStr == "link") {
    if ([value isKindOfClass:NSURL.class]) {
      call.ReturnUtf16(Utf16FromNSString(((NSURL*)value).absoluteString ?: @""));
      return;
    }
    if ([value isKindOfClass:NSString.class]) {
      call.ReturnUtf16(Utf16FromNSString((NSString*)value));
      return;
    }
    call.ReturnNull();
    return;
  }
  call.ReturnNull();
}

static void AttributedString_attributedSubstringFromRange(nacre::NativeCall& call, void*) {
  auto* raw = RequireAttributedSelf(call, "attributedSubstringFromRange");
  if (!raw) return;
  NSAttributedString* text = (__bridge NSAttributedString*)raw;
  NSRange range;
  if (!ReadAttrRangeValue(call, call.Arg(0), "attributedSubstringFromRange range", text.length,
                          &range)) {
    return;
  }
  NSAttributedString* sub = [[text attributedSubstringFromRange:range] copy];
  nacre::JsValue ret = call.WrapObject({NacreKeep(sub), "NSAttributedString"});
  call.OwnOn(ret, "source", call.Self());
  call.ReturnValue(ret);
}

static void AttributedString_isEqualToAttributedString(nacre::NativeCall& call, void*) {
  auto* raw = RequireAttributedSelf(call, "isEqualToAttributedString");
  if (!raw) return;
  void* otherPtr = nullptr;
  if (!call.AsNative(0, "NSAttributedString", false, "isEqualToAttributedString", &otherPtr)) {
    return;
  }
  call.ReturnBool([(__bridge NSAttributedString*)raw
      isEqualToAttributedString:(__bridge NSAttributedString*)otherPtr]);
}

static void AttributedString_containsAttachmentsInRange(nacre::NativeCall& call, void*) {
  auto* raw = RequireAttributedSelf(call, "containsAttachmentsInRange");
  if (!raw) return;
  NSAttributedString* text = (__bridge NSAttributedString*)raw;
  NSRange range;
  if (!ReadAttrRangeValue(call, call.Arg(0), "containsAttachmentsInRange range", text.length,
                          &range)) {
    return;
  }
  call.ReturnBool([text containsAttachmentsInRange:range]);
}

static void AttributedString_size(nacre::NativeCall& call, void*) {
  auto* raw = RequireAttributedSelf(call, "size");
  if (!raw) return;
  CGSize sz = [(__bridge NSAttributedString*)raw size];
  double fields[] = {sz.width, sz.height};
  call.ReturnStruct("CGSize", fields, 2);
}

static void AttributedString_boundingRectWithSize(nacre::NativeCall& call, void*) {
  auto* raw = RequireAttributedSelf(call, "boundingRectWithSize");
  if (!raw) return;
  NSAttributedString* text = (__bridge NSAttributedString*)raw;
  double w = 0.0;
  double h = 0.0;
  nacre::JsValue sizeVal = call.Arg(0);
  if (!call.ReadDoubleField(sizeVal, "width", "boundingRectWithSize.width", &w)) return;
  if (!call.ReadDoubleField(sizeVal, "height", "boundingRectWithSize.height", &h)) return;

  NSStringDrawingOptions drawingOpts = 0;
  if (call.ArgCount() > 1 && !call.IsNullOrUndefined(1)) {
    nacre::JsValue optsVal = call.Arg(1);
    if (!call.IsObjectValue(optsVal) || call.DescribeValue(optsVal) == "an array") {
      call.ThrowTypeError("boundingRectWithSize options must be an object");
      return;
    }
    if (call.HasField(1, "options")) {
      std::vector<std::string> names;
      if (!call.ReadStringArrayField(optsVal, "options", "boundingRectWithSize options", &names)) {
        return;
      }
      NSMutableArray<NSString*>* arr = [NSMutableArray arrayWithCapacity:names.size()];
      for (const std::string& n : names) [arr addObject:@(n.c_str())];
      id bad = nil;
      if (!ASStringDrawingOptionsFromNames(arr, &drawingOpts, &bad)) {
        std::string err = bad != nil
            ? EnumError(@"options", bad, NamesForASStringDrawingOptions())
            : [NSString stringWithFormat:@"options must be an array of option names; expected any of: %@",
                                         NamesForASStringDrawingOptions()]
                  .UTF8String;
        call.ThrowTypeError(err);
        return;
      }
    }
  }

  CGRect rect = [text boundingRectWithSize:CGSizeMake(w, h) options:drawingOpts context:nil];
  double fields[] = {rect.origin.x, rect.origin.y, rect.size.width, rect.size.height};
  call.ReturnStruct("CGRect", fields, 4);
}

static void AttributedString_copy(nacre::NativeCall& call, void*) {
  auto* raw = RequireAttributedSelf(call, "copy");
  if (!raw) return;
  NSAttributedString* text = (__bridge NSAttributedString*)raw;
  NSAttributedString* snap = [text copy];
  if (snap == text) {
    call.ReturnValue(call.Self());
    return;
  }
  nacre::JsValue ret = call.WrapObject({NacreKeep(snap), "NSAttributedString"});
  call.OwnOn(ret, "source", call.Self());
  call.ReturnValue(ret);
}

static void AttributedString_mutableCopy(nacre::NativeCall& call, void*) {
  auto* raw = RequireAttributedSelf(call, "mutableCopy");
  if (!raw) return;
  NSAttributedString* text = (__bridge NSAttributedString*)raw;
  NSMutableAttributedString* mut = [text mutableCopy];
  nacre::JsValue ret = call.WrapObject({NacreKeep(mut), "NSMutableAttributedString"});
  call.OwnOn(ret, "source", call.Self());
  call.ReturnValue(ret);
}

// ---- NSMutableAttributedString methods ----

static void MutableAttributedString_replaceCharactersInRange(nacre::NativeCall& call, void*) {
  auto* raw = RequireAttributedSelf(call, "replaceCharactersInRange");
  if (!raw) return;
  NSMutableAttributedString* text = (__bridge NSMutableAttributedString*)raw;
  NSRange range;
  if (!ReadAttrRangeValue(call, call.Arg(0), "replaceCharactersInRange range", text.length,
                          &range)) {
    return;
  }
  if (call.ArgCount() < 2 || !call.IsObjectValue(call.Arg(1))) {
    call.ThrowTypeError("replaceCharactersInRange needs { withString } or { withAttributedString }");
    return;
  }
  nacre::JsValue opts = call.Arg(1);
  if (call.HasField(1, "withAttributedString")) {
    nacre::JsValue otherVal = call.Field(opts, "withAttributedString");
    void* otherPtr = nullptr;
    if (!call.AsNativeValue(otherVal, "NSAttributedString", false,
                            "replaceCharactersInRange withAttributedString", &otherPtr)) {
      return;
    }
    [text replaceCharactersInRange:range
              withAttributedString:[(__bridge NSAttributedString*)otherPtr copy]];
    call.OwnOne("sources", otherVal);
    call.ReturnUndefined();
    return;
  }
  if (!call.HasField(1, "withString")) {
    call.ThrowTypeError("replaceCharactersInRange needs { withString } or { withAttributedString }");
    return;
  }
  nacre::JsValue strVal = call.Field(opts, "withString");
  std::string desc = call.DescribeValue(strVal);
  NSString* str = @"";
  if (desc != "null" && desc != "undefined") {
    std::u16string u16;
    if (!call.AsUtf16Value(strVal, &u16)) return;
    str = NSStringFromUtf16(u16);
  }
  [text replaceCharactersInRange:range withString:str];
  call.ReturnUndefined();
}

static bool ReadRangeOption(nacre::NativeCall& call, int optsIndex, const char* what,
                            NSUInteger length, NSRange* out) {
  if (optsIndex >= call.ArgCount() || !call.IsObjectValue(call.Arg(optsIndex)) ||
      !call.HasField(optsIndex, "range")) {
    call.ThrowTypeError(std::string(what) + " needs { range }");
    return false;
  }
  std::string label = std::string(what) + " range";
  return ReadAttrRangeValue(call, call.Field(call.Arg(optsIndex), "range"), label.c_str(), length,
                            out);
}

static void MutableAttributedString_setAttributes(nacre::NativeCall& call, void*) {
  auto* raw = RequireAttributedSelf(call, "setAttributes");
  if (!raw) return;
  NSMutableAttributedString* text = (__bridge NSMutableAttributedString*)raw;
  NSRange range;
  if (!ReadRangeOption(call, 1, "setAttributes", text.length, &range)) return;
  NSDictionary<NSAttributedStringKey, id>* attrs = nil;
  std::vector<nacre::JsValue> kept;
  if (!ReadAttributesDict(call, 0, nullptr, "setAttributes", &attrs, &kept)) return;
  [text setAttributes:attrs range:range];
  OwnKeptOnSelf(call, kept);
  call.ReturnUndefined();
}

static void MutableAttributedString_addAttribute(nacre::NativeCall& call, void*) {
  auto* raw = RequireAttributedSelf(call, "addAttribute");
  if (!raw) return;
  NSMutableAttributedString* text = (__bridge NSMutableAttributedString*)raw;

  std::string nameStr;
  if (!call.AsString(0, &nameStr)) return;
  NSAttributedStringKey key = ASAttributeKeyFromName(@(nameStr.c_str()));
  if (key == nil) {
    call.ThrowTypeError(EnumError(@"NSAttributedString attribute", @(nameStr.c_str()),
                                  NamesForASAttributeKey()));
    return;
  }
  if (call.ArgCount() < 2 || !call.IsObjectValue(call.Arg(1)) || !call.HasField(1, "value")) {
    call.ThrowTypeError("addAttribute needs { value }");
    return;
  }
  NSRange range;
  if (!ReadRangeOption(call, 1, "addAttribute", text.length, &range)) return;

  id converted = nil;
  std::vector<nacre::JsValue> kept;
  if (!ReadAttributeField(call, call.Arg(1), "value", nameStr, &converted, &kept)) return;
  [text addAttribute:key value:converted range:range];
  OwnKeptOnSelf(call, kept);
  call.ReturnUndefined();
}

static void MutableAttributedString_addAttributes(nacre::NativeCall& call, void*) {
  auto* raw = RequireAttributedSelf(call, "addAttributes");
  if (!raw) return;
  NSMutableAttributedString* text = (__bridge NSMutableAttributedString*)raw;
  NSRange range;
  if (!ReadRangeOption(call, 1, "addAttributes", text.length, &range)) return;
  if (call.ArgCount() == 0 || call.IsNullOrUndefined(0)) {
    call.ReturnUndefined();
    return;
  }
  NSDictionary<NSAttributedStringKey, id>* attrs = nil;
  std::vector<nacre::JsValue> kept;
  if (!ReadAttributesDict(call, 0, nullptr, "addAttributes", &attrs, &kept)) return;
  if (attrs.count > 0) [text addAttributes:attrs range:range];
  OwnKeptOnSelf(call, kept);
  call.ReturnUndefined();
}

static void MutableAttributedString_removeAttribute(nacre::NativeCall& call, void*) {
  auto* raw = RequireAttributedSelf(call, "removeAttribute");
  if (!raw) return;
  NSMutableAttributedString* text = (__bridge NSMutableAttributedString*)raw;
  std::string nameStr;
  if (!call.AsString(0, &nameStr)) return;
  NSAttributedStringKey key = ASAttributeKeyFromName(@(nameStr.c_str()));
  if (key == nil) {
    call.ThrowTypeError(EnumError(@"NSAttributedString attribute", @(nameStr.c_str()),
                                  NamesForASAttributeKey()));
    return;
  }
  NSRange range;
  if (!ReadRangeOption(call, 1, "removeAttribute", text.length, &range)) return;
  [text removeAttribute:key range:range];
  call.ReturnUndefined();
}

static void MutableAttributedString_appendAttributedString(nacre::NativeCall& call, void*) {
  auto* raw = RequireAttributedSelf(call, "appendAttributedString");
  if (!raw) return;
  NSMutableAttributedString* text = (__bridge NSMutableAttributedString*)raw;
  void* otherPtr = nullptr;
  if (!call.AsNative(0, "NSAttributedString", false, "appendAttributedString", &otherPtr)) return;
  [text appendAttributedString:[(__bridge NSAttributedString*)otherPtr copy]];
  call.OwnOne("sources", call.Arg(0));
  call.ReturnUndefined();
}

static void MutableAttributedString_insertAttributedString(nacre::NativeCall& call, void*) {
  auto* raw = RequireAttributedSelf(call, "insertAttributedString");
  if (!raw) return;
  NSMutableAttributedString* text = (__bridge NSMutableAttributedString*)raw;
  void* otherPtr = nullptr;
  if (!call.AsNative(0, "NSAttributedString", false, "insertAttributedString", &otherPtr)) return;
  if (call.ArgCount() < 2 || !call.IsObjectValue(call.Arg(1)) || !call.HasField(1, "atIndex")) {
    call.ThrowTypeError("insertAttributedString needs { atIndex }");
    return;
  }
  NSUInteger idx = 0;
  if (!ReadAttrIndexValue(call, call.Field(call.Arg(1), "atIndex"),
                          "insertAttributedString atIndex", text.length, YES, &idx)) {
    return;
  }
  [text insertAttributedString:[(__bridge NSAttributedString*)otherPtr copy] atIndex:idx];
  call.OwnOne("sources", call.Arg(0));
  call.ReturnUndefined();
}

static void MutableAttributedString_deleteCharactersInRange(nacre::NativeCall& call, void*) {
  auto* raw = RequireAttributedSelf(call, "deleteCharactersInRange");
  if (!raw) return;
  NSMutableAttributedString* text = (__bridge NSMutableAttributedString*)raw;
  NSRange range;
  if (!ReadAttrRangeValue(call, call.Arg(0), "deleteCharactersInRange range", text.length, &range)) {
    return;
  }
  [text deleteCharactersInRange:range];
  call.ReturnUndefined();
}

static void MutableAttributedString_setAttributedString(nacre::NativeCall& call, void*) {
  auto* raw = RequireAttributedSelf(call, "setAttributedString");
  if (!raw) return;
  NSMutableAttributedString* text = (__bridge NSMutableAttributedString*)raw;
  void* otherPtr = nullptr;
  if (!call.AsNative(0, "NSAttributedString", false, "setAttributedString", &otherPtr)) return;
  [text setAttributedString:[(__bridge NSAttributedString*)otherPtr copy]];
  call.OwnOne("sources", call.Arg(0));
  call.ReturnUndefined();
}

// ---- UILabel & UIButton extensions ----

static void Label_attributedText_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireAttributedSelf(call, "attributedText");
  if (!raw) return;
  NSAttributedString* snap = [((__bridge UILabel*)raw).attributedText copy];
  call.ReturnNative({NacreKeep(snap), "NSAttributedString"});
}

static void Label_attributedText_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireAttributedSelf(call, "attributedText");
  if (!raw) return;
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "NSAttributedString", true, "attributedText", &ptr)) return;
  ((__bridge UILabel*)raw).attributedText = (__bridge NSAttributedString*)ptr;
  call.Own("attributedText", call.Arg(0));
}

static bool ParseButtonControlStateNames(nacre::NativeCall& call,
                                         const std::vector<std::string>& names, NSString* what,
                                         UIControlState* outState, std::string* outKey) {
  NSMutableArray<NSString*>* arr = [NSMutableArray arrayWithCapacity:names.size()];
  std::string joined;
  for (size_t i = 0; i < names.size(); ++i) {
    [arr addObject:@(names[i].c_str())];
    if (i > 0) joined += '|';
    joined += names[i];
  }
  id bad = nil;
  if (!ControlStateArgFromNames(arr, outState, &bad)) {
    std::string err = bad != nil
        ? EnumError(what, bad, NamesForControlStateArg())
        : [NSString stringWithFormat:@"%@ needs an array of state names; expected any of: %@",
                                     what, NamesForControlStateArg()]
              .UTF8String;
    call.ThrowTypeError(err);
    return false;
  }
  *outKey = std::move(joined);
  return true;
}

static void Button_setAttributedTitle(nacre::NativeCall& call, void*) {
  auto* raw = RequireAttributedSelf(call, "setAttributedTitle");
  if (!raw) return;
  UIButton* button = (__bridge UIButton*)raw;
  if (call.ArgCount() < 2 || !call.IsObjectValue(call.Arg(1)) || !call.HasField(1, "forState")) {
    call.ThrowTypeError("setAttributedTitle needs { forState }");
    return;
  }
  std::vector<std::string> names;
  if (!call.ReadStringArrayField(call.Arg(1), "forState", "setAttributedTitle", &names)) return;
  UIControlState state = UIControlStateNormal;
  std::string stateKey;
  if (!ParseButtonControlStateNames(call, names, @"state", &state, &stateKey)) return;

  void* titlePtr = nullptr;
  if (!call.AsNative(0, "NSAttributedString", true, "setAttributedTitle", &titlePtr)) return;
  [button setAttributedTitle:(__bridge NSAttributedString*)titlePtr forState:state];
  std::string slot = "attributedTitle:" + stateKey;
  call.Own(slot.c_str(), call.Arg(0));
  call.ReturnUndefined();
}

static void Button_attributedTitleForState(nacre::NativeCall& call, void*) {
  auto* raw = RequireAttributedSelf(call, "attributedTitleForState");
  if (!raw) return;
  UIButton* button = (__bridge UIButton*)raw;
  std::string stateName;
  if (!call.AsString(0, &stateName)) return;
  UIControlState state = UIControlStateNormal;
  std::string stateKey;
  if (!ParseButtonControlStateNames(call, {stateName}, @"state", &state, &stateKey)) return;
  NSAttributedString* snap = [[button attributedTitleForState:state] copy];
  call.ReturnNative({NacreKeep(snap), "NSAttributedString"});
}

static void Button_currentAttributedTitle_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireAttributedSelf(call, "currentAttributedTitle");
  if (!raw) return;
  NSAttributedString* snap = [((__bridge UIButton*)raw).currentAttributedTitle copy];
  call.ReturnNative({NacreKeep(snap), "NSAttributedString"});
}

// ---- Internal nacre:* NacreDomain helpers for attributesAtIndex / enumerateAttributesInRange ----

static bool AttributedHelperCall(id object, NSString* sel, const NacreArgs& args,
                                 std::string* out, std::string* error) {
  if (![object isKindOfClass:NSAttributedString.class]) return false;
  NSAttributedString* text = (NSAttributedString*)object;
  if ([sel isEqualToString:@"nacre:attributesAtIndex:"]) {
    *out = "null";
    NSUInteger index = 0;
    if (!AttrIndexLegacy(@"attributesAtIndex index", args.value(0), text.length, NO, &index,
                         error)) {
      return true;
    }
    NSMutableDictionary* info = [NSMutableDictionary dictionary];
    SplitAttributes([text attributesAtIndex:index effectiveRange:nullptr], info, nullptr);
    *out = EncodeJSON(info);
    return true;
  }
  if ([sel isEqualToString:@"nacre:runsInRange:"]) {
    *out = "null";
    NSRange range;
    if (!AttrRangeLegacy(@"enumerateAttributesInRange range", args.value(0), text.length, &range,
                         error)) {
      return true;
    }
    NSMutableArray* runs = [NSMutableArray array];
    [text enumerateAttributesInRange:range
                             options:0
                          usingBlock:^(NSDictionary<NSAttributedStringKey, id>* attrs,
                                       NSRange runRange, BOOL* stop) {
                            (void)stop;
                            NSMutableDictionary* info = [NSMutableDictionary dictionary];
                            SplitAttributes(attrs, info, nullptr);
                            info[@"range"] =
                                @{@"location": @(runRange.location), @"length": @(runRange.length)};
                            [runs addObject:info];
                          }];
    *out = EncodeJSON(runs);
    return true;
  }
  return false;
}

static bool AttributedHelperCallObjectArray(id object, NSString* sel, const NacreArgs& args,
                                            std::vector<nacre::NativeObjectRef>* out,
                                            std::string* error) {
  if (![object isKindOfClass:NSAttributedString.class]) return false;
  NSAttributedString* text = (NSAttributedString*)object;
  if ([sel isEqualToString:@"nacre:attributeObjectsAtIndex:"]) {
    NSUInteger index = 0;
    if (!AttrIndexLegacy(@"attributesAtIndex index", args.value(0), text.length, NO, &index,
                         error)) {
      return true;
    }
    SplitAttributes([text attributesAtIndex:index effectiveRange:nullptr], nil, out);
    return true;
  }
  if ([sel isEqualToString:@"nacre:runObjectsInRange:"]) {
    NSRange range;
    if (!AttrRangeLegacy(@"enumerateAttributesInRange range", args.value(0), text.length, &range,
                         error)) {
      return true;
    }
    [text enumerateAttributesInRange:range
                             options:0
                          usingBlock:^(NSDictionary<NSAttributedStringKey, id>* attrs,
                                       NSRange runRange, BOOL* stop) {
                            (void)runRange;
                            (void)stop;
                            SplitAttributes(attrs, nil, out);
                          }];
    return true;
  }
  return false;
}

}  // namespace nacre_bridge

@interface NacreAttributedStringBridgeRegistration : NSObject
@end
@implementation NacreAttributedStringBridgeRegistration
+ (void)load {
  nacre_bridge::NacreExtendNativeClass(
      "NSParagraphStyle",
      {},
      {
          {"copy", nacre_bridge::ParagraphStyle_copy, nullptr},
          {"mutableCopy", nacre_bridge::ParagraphStyle_mutableCopy, nullptr},
      },
      {}, {});

  nacre_bridge::NacreExtendNativeClass(
      "NSMutableParagraphStyle",
      {
          {"lineSpacing", nacre_bridge::MutableParagraphStyle_lineSpacing_Get,
           nacre_bridge::MutableParagraphStyle_lineSpacing_Set, nullptr},
          {"paragraphSpacing", nacre_bridge::MutableParagraphStyle_paragraphSpacing_Get,
           nacre_bridge::MutableParagraphStyle_paragraphSpacing_Set, nullptr},
          {"paragraphSpacingBefore",
           nacre_bridge::MutableParagraphStyle_paragraphSpacingBefore_Get,
           nacre_bridge::MutableParagraphStyle_paragraphSpacingBefore_Set, nullptr},
          {"firstLineHeadIndent", nacre_bridge::MutableParagraphStyle_firstLineHeadIndent_Get,
           nacre_bridge::MutableParagraphStyle_firstLineHeadIndent_Set, nullptr},
          {"headIndent", nacre_bridge::MutableParagraphStyle_headIndent_Get,
           nacre_bridge::MutableParagraphStyle_headIndent_Set, nullptr},
          {"minimumLineHeight", nacre_bridge::MutableParagraphStyle_minimumLineHeight_Get,
           nacre_bridge::MutableParagraphStyle_minimumLineHeight_Set, nullptr},
          {"maximumLineHeight", nacre_bridge::MutableParagraphStyle_maximumLineHeight_Get,
           nacre_bridge::MutableParagraphStyle_maximumLineHeight_Set, nullptr},
          {"lineHeightMultiple", nacre_bridge::MutableParagraphStyle_lineHeightMultiple_Get,
           nacre_bridge::MutableParagraphStyle_lineHeightMultiple_Set, nullptr},
          {"hyphenationFactor", nacre_bridge::MutableParagraphStyle_hyphenationFactor_Get,
           nacre_bridge::MutableParagraphStyle_hyphenationFactor_Set, nullptr},
          {"defaultTabInterval", nacre_bridge::MutableParagraphStyle_defaultTabInterval_Get,
           nacre_bridge::MutableParagraphStyle_defaultTabInterval_Set, nullptr},
      },
      {}, {}, {});

  nacre_bridge::NacreExtendNativeClass(
      "NSShadow",
      {
          {"shadowBlurRadius", nacre_bridge::Shadow_shadowBlurRadius_Get,
           nacre_bridge::Shadow_shadowBlurRadius_Set, nullptr},
          {"shadowColor", nacre_bridge::Shadow_shadowColor_Get,
           nacre_bridge::Shadow_shadowColor_Set, nullptr},
      },
      {}, {}, {});

  nacre_bridge::NacreExtendNativeClass(
      "NSTextAttachment",
      {}, {}, {},
      {
          {"textAttachmentWithImage",
           nacre_bridge::TextAttachment_Static_textAttachmentWithImage, nullptr},
      });

  nacre_bridge::NacreExtendNativeClass(
      "NSAttributedString",
      {},
      {
          {"attribute", nacre_bridge::AttributedString_attribute, nullptr},
          {"attributedSubstringFromRange",
           nacre_bridge::AttributedString_attributedSubstringFromRange, nullptr},
          {"isEqualToAttributedString",
           nacre_bridge::AttributedString_isEqualToAttributedString, nullptr},
          {"containsAttachmentsInRange",
           nacre_bridge::AttributedString_containsAttachmentsInRange, nullptr},
          {"size", nacre_bridge::AttributedString_size, nullptr},
          {"boundingRectWithSize", nacre_bridge::AttributedString_boundingRectWithSize, nullptr},
          {"copy", nacre_bridge::AttributedString_copy, nullptr},
          {"mutableCopy", nacre_bridge::AttributedString_mutableCopy, nullptr},
      },
      {},
      {
          {"attributedStringWithAttachment",
           nacre_bridge::AttributedString_Static_attributedStringWithAttachment, nullptr},
      });

  nacre_bridge::NacreExtendNativeClass(
      "NSMutableAttributedString",
      {},
      {
          {"replaceCharactersInRange",
           nacre_bridge::MutableAttributedString_replaceCharactersInRange, nullptr},
          {"setAttributes", nacre_bridge::MutableAttributedString_setAttributes, nullptr},
          {"addAttribute", nacre_bridge::MutableAttributedString_addAttribute, nullptr},
          {"addAttributes", nacre_bridge::MutableAttributedString_addAttributes, nullptr},
          {"removeAttribute", nacre_bridge::MutableAttributedString_removeAttribute, nullptr},
          {"appendAttributedString",
           nacre_bridge::MutableAttributedString_appendAttributedString, nullptr},
          {"insertAttributedString",
           nacre_bridge::MutableAttributedString_insertAttributedString, nullptr},
          {"deleteCharactersInRange",
           nacre_bridge::MutableAttributedString_deleteCharactersInRange, nullptr},
          {"setAttributedString", nacre_bridge::MutableAttributedString_setAttributedString,
           nullptr},
      },
      {}, {});

  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "UILabel",
      {
          {"attributedText", Label_attributedText_Get, Label_attributedText_Set, nullptr},
      },
      {}, {}, {});

  NacreExtendNativeClass(
      "UIButton",
      {
          {"currentAttributedTitle", Button_currentAttributedTitle_Get, nullptr, nullptr},
      },
      {
          {"setAttributedTitle", Button_setAttributedTitle, nullptr},
          {"attributedTitleForState", Button_attributedTitleForState, nullptr},
      },
      {}, {});

  NacreDomain d;
  d.name = "attributed-string";
  d.classes = {NSAttributedString.class};
  d.call = AttributedHelperCall;
  d.callObjectArray = AttributedHelperCallObjectArray;
  NacreRegisterDomain(std::move(d));
}
@end
