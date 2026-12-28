// Handwritten extensions for NSParagraphStyle, NSShadow, NSAttributedString, and NSMutableAttributedString.
#import "NacreBridge.h"
#include <cmath>

namespace nacre_bridge {

static NSAttributedStringKey AttributedKeyFromName(const std::string& name) {
  static NSDictionary<NSString*, NSAttributedStringKey>* map;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    map = @{
      @"font": NSFontAttributeName,
      @"paragraphStyle": NSParagraphStyleAttributeName,
      @"foregroundColor": NSForegroundColorAttributeName,
      @"backgroundColor": NSBackgroundColorAttributeName,
      @"ligature": NSLigatureAttributeName,
      @"kern": NSKernAttributeName,
      @"tracking": NSTrackingAttributeName,
      @"strikethroughStyle": NSStrikethroughStyleAttributeName,
      @"underlineStyle": NSUnderlineStyleAttributeName,
      @"strokeColor": NSStrokeColorAttributeName,
      @"strokeWidth": NSStrokeWidthAttributeName,
      @"shadow": NSShadowAttributeName,
      @"link": NSLinkAttributeName,
      @"baselineOffset": NSBaselineOffsetAttributeName,
      @"underlineColor": NSUnderlineColorAttributeName,
      @"strikethroughColor": NSStrikethroughColorAttributeName,
    };
  });
  return map[@(name.c_str())];
}

static bool ReadRangeValue(nacre::NativeCall& call, nacre::JsValue v, const char* what,
                           NSRange* out) {
  if (!call.IsObjectValue(v)) {
    call.ThrowTypeError(std::string(what) + " must be an NSRange");
    return false;
  }
  double loc = 0, len = 0;
  if (!call.ReadDoubleField(v, "location", "range.location", &loc)) return false;
  if (!call.ReadDoubleField(v, "length", "range.length", &len)) return false;
  if (loc < 0 || len < 0 || std::floor(loc) != loc || std::floor(len) != len) {
    call.ThrowError("RangeError", "NSRange location and length must be non-negative integers");
    return false;
  }
  *out = NSMakeRange(static_cast<NSUInteger>(loc), static_cast<NSUInteger>(len));
  return true;
}

static bool ValidateRangeBounds(nacre::NativeCall& call, NSRange r, NSUInteger totalLen) {
  if (r.location > totalLen || r.length > totalLen - r.location) {
    call.ThrowError("RangeError", "range out of bounds");
    return false;
  }
  return true;
}

static bool UnderlineMaskFromJs(nacre::NativeCall& call, nacre::JsValue arr, NSInteger* out) {
  if (!call.IsObjectValue(arr)) {
    call.ThrowTypeError("underline/strikethrough style must be an array");
    return false;
  }
  nacre::JsValue lenVal = call.Field(arr, "length");
  if (!call.IsNumberValue(lenVal)) {
    call.ThrowTypeError("underline/strikethrough style must be an array");
    return false;
  }
  double lenD = 0;
  if (!call.AsDoubleValue(lenVal, "style.length", &lenD)) return false;
  static NSDictionary<NSString*, NSNumber*>* map;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    map = @{
      @"single": @(NSUnderlineStyleSingle),
      @"thick": @(NSUnderlineStyleThick),
      @"double": @(NSUnderlineStyleDouble),
      @"patternDot": @(NSUnderlineStylePatternDot),
      @"patternDash": @(NSUnderlineStylePatternDash),
      @"patternDashDot": @(NSUnderlineStylePatternDashDot),
      @"patternDashDotDot": @(NSUnderlineStylePatternDashDotDot),
      @"byWord": @(NSUnderlineStyleByWord),
    };
  });
  NSInteger mask = 0;
  for (size_t i = 0; i < static_cast<size_t>(lenD); i++) {
    char buf[32];
    snprintf(buf, sizeof(buf), "%zu", i);
    std::string item;
    if (!call.ReadStringField(arr, buf, &item)) return false;
    NSNumber* val = map[@(item.c_str())];
    if (val == nil) {
      call.ThrowTypeError("unknown NSUnderlineStyle '" + item + "'");
      return false;
    }
    mask |= val.integerValue;
  }
  *out = mask;
  return true;
}

static id DecodeAttributeValue(nacre::NativeCall& call, const std::string& keyName,
                                 nacre::JsValue v, bool* ok) {
  *ok = true;
  if (keyName == "font") {
    void* ptr = nullptr;
    if (!call.AsNativeValue(v, "NSFont", false, "attributes.font", &ptr)) { *ok = false; return nil; }
    return (__bridge NSFont*)ptr;
  }
  if (keyName == "paragraphStyle") {
    void* ptr = nullptr;
    if (!call.AsNativeValue(v, "NSParagraphStyle", false, "attributes.paragraphStyle", &ptr)) {
      *ok = false; return nil;
    }
    return (__bridge NSParagraphStyle*)ptr;
  }
  if (keyName == "foregroundColor" || keyName == "backgroundColor" ||
      keyName == "strokeColor" || keyName == "underlineColor" ||
      keyName == "strikethroughColor") {
    void* ptr = nullptr;
    if (!call.AsNativeValue(v, "NSColor", false, keyName.c_str(), &ptr)) { *ok = false; return nil; }
    return (__bridge NSColor*)ptr;
  }
  if (keyName == "shadow") {
    void* ptr = nullptr;
    if (!call.AsNativeValue(v, "NSShadow", false, "attributes.shadow", &ptr)) {
      *ok = false; return nil;
    }
    return (__bridge NSShadow*)ptr;
  }
  if (keyName == "strikethroughStyle" || keyName == "underlineStyle") {
    NSInteger mask = 0;
    if (!UnderlineMaskFromJs(call, v, &mask)) { *ok = false; return nil; }
    return @(mask);
  }
  if (keyName == "ligature" || keyName == "kern" || keyName == "tracking" ||
      keyName == "strokeWidth" || keyName == "baselineOffset") {
    double n = 0;
    if (!call.AsDoubleValue(v, keyName.c_str(), &n)) { *ok = false; return nil; }
    return @(n);
  }
  if (keyName == "link") {
    if (call.IsStringValue(v)) {
      std::u16string u16;
      if (!call.AsUtf16Value(v, &u16)) { *ok = false; return nil; }
      return NSStringFromUtf16(u16);
    }
    if (call.IsObjectValue(v) && call.IsStringValue(call.Field(v, "href"))) {
      std::string href;
      if (!call.ReadStringField(v, "href", &href)) { *ok = false; return nil; }
      NSURL* u = [NSURL URLWithString:@(href.c_str())];
      return u ?: (id)@(href.c_str());
    }
    call.ThrowTypeError("link attribute must be a string or URL");
    *ok = false;
    return nil;
  }
  call.ThrowTypeError("unknown NSAttributedStringKey '" + keyName + "'");
  *ok = false;
  return nil;
}

static bool ReadAttributesDict(nacre::NativeCall& call, nacre::JsValue obj,
                               NSMutableDictionary<NSAttributedStringKey, id>* out) {
  if (!call.IsObjectValue(obj)) {
    call.ThrowTypeError("attributes must be an object");
    return false;
  }
  static const char* kKeys[] = {
    "font", "paragraphStyle", "foregroundColor", "backgroundColor", "ligature", "kern",
    "tracking", "strikethroughStyle", "underlineStyle", "strokeColor", "strokeWidth",
    "shadow", "link", "baselineOffset", "underlineColor", "strikethroughColor",
  };
  for (const char* keyName : kKeys) {
    nacre::JsValue fv = call.Field(obj, keyName);
    if (call.DescribeValue(fv) == "undefined") continue;
    NSAttributedStringKey nsKey = AttributedKeyFromName(keyName);
    bool ok = false;
    id val = DecodeAttributeValue(call, keyName, fv, &ok);
    if (!ok) return false;
    if (val != nil) out[nsKey] = val;
  }
  return true;
}

// ---- Constructors ----

void NacreAttributedString_Ctor(nacre::NativeCall& call, void*) {
  NSString* str = @"";
  if (call.ArgCount() > 0 && !call.IsNullOrUndefined(0)) {
    std::u16string u16;
    if (!call.AsUtf16(0, &u16)) return;
    str = NSStringFromUtf16(u16);
  }
  NSMutableDictionary<NSAttributedStringKey, id>* attrs = nil;
  if (call.ArgCount() > 1 && !call.IsNullOrUndefined(1)) {
    if (!call.IsObjectValue(call.Arg(1))) {
      call.ThrowTypeError("NSAttributedString options must be an object");
      return;
    }
    if (call.HasField(1, "attributes")) {
      nacre::JsValue av = call.Field(call.Arg(1), "attributes");
      if (call.DescribeValue(av) != "undefined" && call.DescribeValue(av) != "null") {
        attrs = [NSMutableDictionary dictionary];
        if (!ReadAttributesDict(call, av, attrs)) return;
      }
    }
  }
  NSAttributedString* res = [[NSAttributedString alloc] initWithString:str attributes:attrs];
  call.BindSelf({NacreKeep(res), "NSAttributedString"});
}

void NacreMutableAttributedString_Ctor(nacre::NativeCall& call, void*) {
  NSString* str = @"";
  if (call.ArgCount() > 0 && !call.IsNullOrUndefined(0)) {
    std::u16string u16;
    if (!call.AsUtf16(0, &u16)) return;
    str = NSStringFromUtf16(u16);
  }
  NSMutableDictionary<NSAttributedStringKey, id>* attrs = nil;
  if (call.ArgCount() > 1 && !call.IsNullOrUndefined(1)) {
    if (!call.IsObjectValue(call.Arg(1))) {
      call.ThrowTypeError("NSMutableAttributedString options must be an object");
      return;
    }
    if (call.HasField(1, "attributes")) {
      nacre::JsValue av = call.Field(call.Arg(1), "attributes");
      if (call.DescribeValue(av) != "undefined" && call.DescribeValue(av) != "null") {
        attrs = [NSMutableDictionary dictionary];
        if (!ReadAttributesDict(call, av, attrs)) return;
      }
    }
  }
  NSMutableAttributedString* res =
      [[NSMutableAttributedString alloc] initWithString:str attributes:attrs];
  call.BindSelf({NacreKeep(res), "NSMutableAttributedString"});
}

// ---- NSShadow ----

static void Shadow_blurRadius_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "shadowBlurRadius");
  if (!raw) return;
  call.ReturnNumber((__bridge NSShadow*)raw ? static_cast<double>(((__bridge NSShadow*)raw).shadowBlurRadius) : 0.0);
}

static void Shadow_blurRadius_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "shadowBlurRadius");
  if (!raw) return;
  double v = 0;
  if (!call.AsDouble(0, "shadowBlurRadius", &v)) return;
  if (v < 0) {
    call.ThrowError("RangeError", "shadowBlurRadius must be >= 0");
    return;
  }
  ((__bridge NSShadow*)raw).shadowBlurRadius = v;
}

// ---- NSParagraphStyle / NSMutableParagraphStyle ----

static void ParagraphStyle_copy(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "copy");
  if (!raw) return;
  NSParagraphStyle* ps = [(__bridge NSParagraphStyle*)raw copy];
  call.ReturnNative({NacreKeep(ps), "NSParagraphStyle"});
}

static void ParagraphStyle_mutableCopy(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "mutableCopy");
  if (!raw) return;
  NSMutableParagraphStyle* mps = [(__bridge NSParagraphStyle*)raw mutableCopy];
  call.ReturnNative({NacreKeep(mps), "NSMutableParagraphStyle"});
}

static void MutableParagraph_alignment_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "alignment");
  if (!raw) return;
  NSTextAlignment v = ((__bridge NSMutableParagraphStyle*)raw).alignment;
  switch (v) {
    case NSTextAlignmentLeft: call.ReturnString("left"); return;
    case NSTextAlignmentCenter: call.ReturnString("center"); return;
    case NSTextAlignmentRight: call.ReturnString("right"); return;
    case NSTextAlignmentJustified: call.ReturnString("justified"); return;
    case NSTextAlignmentNatural: call.ReturnString("natural"); return;
    default: call.ReturnString("natural"); return;
  }
}

static void MutableParagraph_alignment_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "alignment");
  if (!raw) return;
  std::string name;
  if (!call.AsString(0, &name)) return;
  static NSDictionary<NSString*, NSNumber*>* map;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    map = @{
      @"left": @(NSTextAlignmentLeft),
      @"center": @(NSTextAlignmentCenter),
      @"right": @(NSTextAlignmentRight),
      @"justified": @(NSTextAlignmentJustified),
      @"natural": @(NSTextAlignmentNatural),
    };
  });
  NSNumber* v = map[@(name.c_str())];
  if (v == nil) {
    call.Warn("ignored unknown NSTextAlignment '" + name + "'");
    return;
  }
  ((__bridge NSMutableParagraphStyle*)raw).alignment = (NSTextAlignment)v.integerValue;
}

static void MutableParagraph_lineBreakMode_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "lineBreakMode");
  if (!raw) return;
  NSLineBreakMode v = ((__bridge NSMutableParagraphStyle*)raw).lineBreakMode;
  switch (v) {
    case NSLineBreakByWordWrapping: call.ReturnString("byWordWrapping"); return;
    case NSLineBreakByCharWrapping: call.ReturnString("byCharWrapping"); return;
    case NSLineBreakByClipping: call.ReturnString("byClipping"); return;
    case NSLineBreakByTruncatingHead: call.ReturnString("byTruncatingHead"); return;
    case NSLineBreakByTruncatingTail: call.ReturnString("byTruncatingTail"); return;
    case NSLineBreakByTruncatingMiddle: call.ReturnString("byTruncatingMiddle"); return;
    default: call.ReturnString("byWordWrapping"); return;
  }
}

static void MutableParagraph_lineBreakMode_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "lineBreakMode");
  if (!raw) return;
  std::string name;
  if (!call.AsString(0, &name)) return;
  static NSDictionary<NSString*, NSNumber*>* map;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    map = @{
      @"byWordWrapping": @(NSLineBreakByWordWrapping),
      @"byCharWrapping": @(NSLineBreakByCharWrapping),
      @"byClipping": @(NSLineBreakByClipping),
      @"byTruncatingHead": @(NSLineBreakByTruncatingHead),
      @"byTruncatingTail": @(NSLineBreakByTruncatingTail),
      @"byTruncatingMiddle": @(NSLineBreakByTruncatingMiddle),
    };
  });
  NSNumber* v = map[@(name.c_str())];
  if (v == nil) {
    call.Warn("ignored unknown NSLineBreakMode '" + name + "'");
    return;
  }
  ((__bridge NSMutableParagraphStyle*)raw).lineBreakMode = (NSLineBreakMode)v.integerValue;
}

static void MutableParagraph_baseWritingDirection_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "baseWritingDirection");
  if (!raw) return;
  NSWritingDirection v = ((__bridge NSMutableParagraphStyle*)raw).baseWritingDirection;
  switch (v) {
    case NSWritingDirectionNatural: call.ReturnString("natural"); return;
    case NSWritingDirectionLeftToRight: call.ReturnString("leftToRight"); return;
    case NSWritingDirectionRightToLeft: call.ReturnString("rightToLeft"); return;
    default: call.ReturnString("natural"); return;
  }
}

static void MutableParagraph_baseWritingDirection_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "baseWritingDirection");
  if (!raw) return;
  std::string name;
  if (!call.AsString(0, &name)) return;
  static NSDictionary<NSString*, NSNumber*>* map;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    map = @{
      @"natural": @(NSWritingDirectionNatural),
      @"leftToRight": @(NSWritingDirectionLeftToRight),
      @"rightToLeft": @(NSWritingDirectionRightToLeft),
    };
  });
  NSNumber* v = map[@(name.c_str())];
  if (v == nil) {
    call.Warn("ignored unknown NSWritingDirection '" + name + "'");
    return;
  }
  ((__bridge NSMutableParagraphStyle*)raw).baseWritingDirection = (NSWritingDirection)v.integerValue;
}

#define NACRE_MPS_NONNEG(Prop)                                                  \
  static void MutableParagraph_##Prop##_Set(nacre::NativeCall& call, void*) {   \
    auto* raw = RequireBridgeSelf(call, #Prop);                                 \
    if (!raw) return;                                                           \
    double v = 0;                                                               \
    if (!call.AsDouble(0, #Prop, &v)) return;                                   \
    if (v < 0) {                                                                \
      call.ThrowError("RangeError", std::string(#Prop) + " must be >= 0");      \
      return;                                                                   \
    }                                                                           \
    ((__bridge NSMutableParagraphStyle*)raw).Prop = v;                          \
  }

#define NACRE_MPS_FLOAT(Prop)                                                   \
  static void MutableParagraph_##Prop##_Set(nacre::NativeCall& call, void*) {   \
    auto* raw = RequireBridgeSelf(call, #Prop);                                 \
    if (!raw) return;                                                           \
    double v = 0;                                                               \
    if (!call.AsDouble(0, #Prop, &v)) return;                                   \
    ((__bridge NSMutableParagraphStyle*)raw).Prop = v;                          \
  }

NACRE_MPS_NONNEG(lineSpacing)
NACRE_MPS_NONNEG(paragraphSpacing)
NACRE_MPS_NONNEG(paragraphSpacingBefore)
NACRE_MPS_NONNEG(minimumLineHeight)
NACRE_MPS_NONNEG(maximumLineHeight)
NACRE_MPS_NONNEG(lineHeightMultiple)
NACRE_MPS_FLOAT(firstLineHeadIndent)
NACRE_MPS_FLOAT(headIndent)
NACRE_MPS_FLOAT(tailIndent)

#define NACRE_MPS_GET(Prop)                                                     \
  static void MutableParagraph_##Prop##_Get(nacre::NativeCall& call, void*) {   \
    auto* raw = RequireBridgeSelf(call, #Prop);                                 \
    if (!raw) return;                                                           \
    call.ReturnNumber(((__bridge NSMutableParagraphStyle*)raw).Prop);           \
  }

NACRE_MPS_GET(lineSpacing)
NACRE_MPS_GET(paragraphSpacing)
NACRE_MPS_GET(paragraphSpacingBefore)
NACRE_MPS_GET(minimumLineHeight)
NACRE_MPS_GET(maximumLineHeight)
NACRE_MPS_GET(lineHeightMultiple)
NACRE_MPS_GET(firstLineHeadIndent)
NACRE_MPS_GET(headIndent)
NACRE_MPS_GET(tailIndent)

// ---- NSAttributedString methods ----

static void Attr_attributedSubstringFromRange(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "attributedSubstringFromRange");
  if (!raw) return;
  NSAttributedString* s = (__bridge NSAttributedString*)raw;
  NSRange r;
  if (!ReadRangeValue(call, call.Arg(0), "range", &r)) return;
  if (!ValidateRangeBounds(call, r, s.length)) return;
  NSAttributedString* sub = [s attributedSubstringFromRange:r];
  call.ReturnNative({NacreKeep(sub), "NSAttributedString"});
}

static void Attr_copy(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "copy");
  if (!raw) return;
  NSAttributedString* s = [(__bridge NSAttributedString*)raw copy];
  call.ReturnNative({NacreKeep(s), "NSAttributedString"});
}

static void Attr_mutableCopy(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "mutableCopy");
  if (!raw) return;
  NSMutableAttributedString* ms = [(__bridge NSAttributedString*)raw mutableCopy];
  call.ReturnNative({NacreKeep(ms), "NSMutableAttributedString"});
}

// ---- NSMutableAttributedString methods ----

static void MAttr_appendAttributedString(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "appendAttributedString");
  if (!raw) return;
  void* otherPtr = nullptr;
  if (!call.AsNative(0, "NSAttributedString", false, "appendAttributedString", &otherPtr)) return;
  [(__bridge NSMutableAttributedString*)raw appendAttributedString:(__bridge NSAttributedString*)otherPtr];
  call.ReturnUndefined();
}

static void MAttr_insertAttributedString(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "insertAttributedString");
  if (!raw) return;
  NSMutableAttributedString* ms = (__bridge NSMutableAttributedString*)raw;
  void* otherPtr = nullptr;
  if (!call.AsNative(0, "NSAttributedString", false, "insertAttributedString", &otherPtr)) return;
  if (call.ArgCount() < 2 || !call.HasField(1, "atIndex")) {
    call.ThrowTypeError("insertAttributedString requires { atIndex }");
    return;
  }
  double idxD = 0;
  if (!call.ReadDoubleField(call.Arg(1), "atIndex", "atIndex", &idxD)) return;
  if (idxD < 0 || std::floor(idxD) != idxD || static_cast<NSUInteger>(idxD) > ms.length) {
    call.ThrowError("RangeError", "atIndex out of bounds");
    return;
  }
  [ms insertAttributedString:(__bridge NSAttributedString*)otherPtr
                     atIndex:static_cast<NSUInteger>(idxD)];
  call.ReturnUndefined();
}

static void MAttr_deleteCharactersInRange(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "deleteCharactersInRange");
  if (!raw) return;
  NSMutableAttributedString* ms = (__bridge NSMutableAttributedString*)raw;
  NSRange r;
  if (!ReadRangeValue(call, call.Arg(0), "range", &r)) return;
  if (!ValidateRangeBounds(call, r, ms.length)) return;
  [ms deleteCharactersInRange:r];
  call.ReturnUndefined();
}

static void MAttr_replaceCharactersInRange(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "replaceCharactersInRange");
  if (!raw) return;
  NSMutableAttributedString* ms = (__bridge NSMutableAttributedString*)raw;
  NSRange r;
  if (!ReadRangeValue(call, call.Arg(0), "range", &r)) return;
  if (!ValidateRangeBounds(call, r, ms.length)) return;
  if (call.ArgCount() < 2 || !call.IsObjectValue(call.Arg(1))) {
    call.ThrowTypeError("replaceCharactersInRange requires { withString } or { withAttributedString }");
    return;
  }
  bool hasStr = call.HasField(1, "withString");
  bool hasAttr = call.HasField(1, "withAttributedString");
  if (hasStr == hasAttr) {
    call.ThrowTypeError("replaceCharactersInRange requires exactly one of withString or withAttributedString");
    return;
  }
  if (hasStr) {
    std::u16string u16;
    if (!call.AsUtf16Value(call.Field(call.Arg(1), "withString"), &u16)) return;
    [ms replaceCharactersInRange:r withString:NSStringFromUtf16(u16)];
  } else {
    void* otherPtr = nullptr;
    if (!call.AsNativeValue(call.Field(call.Arg(1), "withAttributedString"),
                            "NSAttributedString", false, "withAttributedString", &otherPtr)) {
      return;
    }
    [ms replaceCharactersInRange:r withAttributedString:(__bridge NSAttributedString*)otherPtr];
  }
  call.ReturnUndefined();
}

static void MAttr_addAttribute(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "addAttribute");
  if (!raw) return;
  NSMutableAttributedString* ms = (__bridge NSMutableAttributedString*)raw;
  std::string keyName;
  if (!call.AsString(0, &keyName)) return;
  if (call.ArgCount() < 2 || !call.HasField(1, "value") || !call.HasField(1, "range")) {
    call.ThrowTypeError("addAttribute requires { value, range }");
    return;
  }
  NSRange r;
  if (!ReadRangeValue(call, call.Field(call.Arg(1), "range"), "range", &r)) return;
  if (!ValidateRangeBounds(call, r, ms.length)) return;
  NSAttributedStringKey nsKey = AttributedKeyFromName(keyName);
  bool ok = false;
  id val = DecodeAttributeValue(call, keyName, call.Field(call.Arg(1), "value"), &ok);
  if (!ok || nsKey == nil) return;
  [ms addAttribute:nsKey value:val range:r];
  call.ReturnUndefined();
}

static void MAttr_addAttributes(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "addAttributes");
  if (!raw) return;
  NSMutableAttributedString* ms = (__bridge NSMutableAttributedString*)raw;
  NSMutableDictionary<NSAttributedStringKey, id>* dict = [NSMutableDictionary dictionary];
  if (!ReadAttributesDict(call, call.Arg(0), dict)) return;
  if (call.ArgCount() < 2 || !call.HasField(1, "range")) {
    call.ThrowTypeError("addAttributes requires { range }");
    return;
  }
  NSRange r;
  if (!ReadRangeValue(call, call.Field(call.Arg(1), "range"), "range", &r)) return;
  if (!ValidateRangeBounds(call, r, ms.length)) return;
  [ms addAttributes:dict range:r];
  call.ReturnUndefined();
}

static void MAttr_removeAttribute(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "removeAttribute");
  if (!raw) return;
  NSMutableAttributedString* ms = (__bridge NSMutableAttributedString*)raw;
  std::string keyName;
  if (!call.AsString(0, &keyName)) return;
  if (call.ArgCount() < 2 || !call.HasField(1, "range")) {
    call.ThrowTypeError("removeAttribute requires { range }");
    return;
  }
  NSRange r;
  if (!ReadRangeValue(call, call.Field(call.Arg(1), "range"), "range", &r)) return;
  if (!ValidateRangeBounds(call, r, ms.length)) return;
  NSAttributedStringKey nsKey = AttributedKeyFromName(keyName);
  if (nsKey == nil) {
    call.ThrowTypeError("unknown NSAttributedStringKey '" + keyName + "'");
    return;
  }
  [ms removeAttribute:nsKey range:r];
  call.ReturnUndefined();
}

static void MAttr_setAttributes(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "setAttributes");
  if (!raw) return;
  NSMutableAttributedString* ms = (__bridge NSMutableAttributedString*)raw;
  NSMutableDictionary<NSAttributedStringKey, id>* dict = nil;
  if (!call.IsNullOrUndefined(0)) {
    dict = [NSMutableDictionary dictionary];
    if (!ReadAttributesDict(call, call.Arg(0), dict)) return;
  }
  if (call.ArgCount() < 2 || !call.HasField(1, "range")) {
    call.ThrowTypeError("setAttributes requires { range }");
    return;
  }
  NSRange r;
  if (!ReadRangeValue(call, call.Field(call.Arg(1), "range"), "range", &r)) return;
  if (!ValidateRangeBounds(call, r, ms.length)) return;
  [ms setAttributes:dict range:r];
  call.ReturnUndefined();
}

}  // namespace nacre_bridge

@interface NacreAttributedStringBridgeRegistration : NSObject
@end
@implementation NacreAttributedStringBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "NSShadow",
      {{"shadowBlurRadius", Shadow_blurRadius_Get, Shadow_blurRadius_Set, nullptr}},
      {});

  NacreExtendNativeClass(
      "NSParagraphStyle", {},
      {
          {"copy", ParagraphStyle_copy, nullptr},
          {"mutableCopy", ParagraphStyle_mutableCopy, nullptr},
      });

  NacreExtendNativeClass(
      "NSMutableParagraphStyle",
      {
          {"alignment", MutableParagraph_alignment_Get, MutableParagraph_alignment_Set, nullptr},
          {"lineBreakMode", MutableParagraph_lineBreakMode_Get, MutableParagraph_lineBreakMode_Set, nullptr},
          {"baseWritingDirection", MutableParagraph_baseWritingDirection_Get, MutableParagraph_baseWritingDirection_Set, nullptr},
          {"lineSpacing", MutableParagraph_lineSpacing_Get, MutableParagraph_lineSpacing_Set, nullptr},
          {"paragraphSpacing", MutableParagraph_paragraphSpacing_Get, MutableParagraph_paragraphSpacing_Set, nullptr},
          {"paragraphSpacingBefore", MutableParagraph_paragraphSpacingBefore_Get, MutableParagraph_paragraphSpacingBefore_Set, nullptr},
          {"minimumLineHeight", MutableParagraph_minimumLineHeight_Get, MutableParagraph_minimumLineHeight_Set, nullptr},
          {"maximumLineHeight", MutableParagraph_maximumLineHeight_Get, MutableParagraph_maximumLineHeight_Set, nullptr},
          {"lineHeightMultiple", MutableParagraph_lineHeightMultiple_Get, MutableParagraph_lineHeightMultiple_Set, nullptr},
          {"firstLineHeadIndent", MutableParagraph_firstLineHeadIndent_Get, MutableParagraph_firstLineHeadIndent_Set, nullptr},
          {"headIndent", MutableParagraph_headIndent_Get, MutableParagraph_headIndent_Set, nullptr},
          {"tailIndent", MutableParagraph_tailIndent_Get, MutableParagraph_tailIndent_Set, nullptr},
      },
      {});

  NacreExtendNativeClass(
      "NSAttributedString", {},
      {
          {"attributedSubstringFromRange", Attr_attributedSubstringFromRange, nullptr},
          {"copy", Attr_copy, nullptr},
          {"mutableCopy", Attr_mutableCopy, nullptr},
      });

  NacreExtendNativeClass(
      "NSMutableAttributedString", {},
      {
          {"appendAttributedString", MAttr_appendAttributedString, nullptr},
          {"insertAttributedString", MAttr_insertAttributedString, nullptr},
          {"deleteCharactersInRange", MAttr_deleteCharactersInRange, nullptr},
          {"replaceCharactersInRange", MAttr_replaceCharactersInRange, nullptr},
          {"addAttribute", MAttr_addAttribute, nullptr},
          {"addAttributes", MAttr_addAttributes, nullptr},
          {"removeAttribute", MAttr_removeAttribute, nullptr},
          {"setAttributes", MAttr_setAttributes, nullptr},
      });
}
@end
