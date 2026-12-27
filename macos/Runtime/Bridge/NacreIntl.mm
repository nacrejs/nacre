// The Intl bridge: forwards JS calls to the Swift half (NacreIntlNumber.swift).
//
// The Intl classes are all written in built-in scripts (core/builtin/parts/26-intl.js); they are
// not native objects, so there are no properties or instance methods here, only a few class-level
// calls. The class name NacreIntl is just an address on the bridge; it does not exist in the JS
// global scope.
#import "NacreBridge.h"

// Declaration of the Swift class. It has internal visibility in Swift and is not in the generated
// header (the framework's header only includes public symbols), so a copy is written by hand here.
// The name and selectors must match the @objc ones in NacreIntlNumber.swift; a mismatch fails at
// link time
@interface NacreIntlNumberFormat : NSObject
+ (NSInteger)create:(NSString*)key options:(NSDictionary<NSString*, id>*)options;
+ (nullable NSString*)format:(NSInteger)formatter value:(NSString*)value;
+ (NSInteger)currencyDigits:(NSString*)code;
+ (NSString*)defaultLocale;
+ (NSArray<NSString*>*)availableLocales;
+ (NSArray<NSString*>*)numberingSystems;
+ (NSString*)numberingSystem:(NSString*)locale;
@end

namespace nacre_bridge {

bool IntlCallClassMethod(const std::string& className, NSString* sel, const NacreArgs& args,
                         std::string* out, std::string* error) {
  if (className != "NacreIntl") return false;

  // Format a number. The most frequent path, so it comes first.
  // Arguments: the formatter's id, the value ("d:<number>" or "n:<decimal digit string>")
  if ([sel isEqualToString:@"formatNumber:"]) {
    id formatter = args.value(0);
    id value = args.value(1);
    if (![formatter isKindOfClass:NSNumber.class] || ![value isKindOfClass:NSString.class]) {
      *error = "formatNumber needs a formatter id and an encoded value";
      return true;
    }
    NSString* text = [NacreIntlNumberFormat format:(NSInteger)SafeNumber(formatter) value:value];
    if (text == nil) {
      *error = "this value cannot be formatted with these options";
      return true;
    }
    *out = EncodeJSON(text);
    return true;
  }
  // Build a formatter from a set of resolved options and return its id. The same set of options is
  // built only once (the key is the JSON text of the options, used to tell whether it is the same
  // set)
  if ([sel isEqualToString:@"numberFormat:"]) {
    id key = args.value(0);
    id options = args.value(1);
    if (![key isKindOfClass:NSString.class] || ![options isKindOfClass:NSDictionary.class]) {
      *error = "numberFormat needs a key and resolved options";
      return true;
    }
    NSInteger formatter = [NacreIntlNumberFormat create:key options:options];
    if (formatter < 0) {
      // The JS side already rejects, by name, the options that cannot be honored; getting here
      // means the two lists disagree, which is a bug in the runtime itself
      *error = "these number format options are not supported by this runtime";
      return true;
    }
    *out = EncodeJSON(@(formatter));
    return true;
  }
  if ([sel isEqualToString:@"currencyDigits:"]) {
    id code = args.value(0);
    if (![code isKindOfClass:NSString.class]) {
      *error = "currencyDigits needs a currency code";
      return true;
    }
    *out = EncodeJSON(@([NacreIntlNumberFormat currencyDigits:code]));
    return true;
  }
  // Which locales and numbering systems the system has, and what the default locale is. Asked once,
  // the first time JS uses Intl
  if ([sel isEqualToString:@"localeInfo"]) {
    *out = EncodeJSON(@{
      @"defaultLocale": [NacreIntlNumberFormat defaultLocale],
      @"availableLocales": [NacreIntlNumberFormat availableLocales],
      @"numberingSystems": [NacreIntlNumberFormat numberingSystems],
    });
    return true;
  }
  if ([sel isEqualToString:@"numberingSystem:"]) {
    id locale = args.value(0);
    if (![locale isKindOfClass:NSString.class]) {
      *error = "numberingSystem needs a locale";
      return true;
    }
    *out = EncodeJSON([NacreIntlNumberFormat numberingSystem:locale]);
    return true;
  }
  // String.prototype.normalize. Arguments: the string and the form. The form was already validated
  // on the JS side, and lone surrogates and U+FEFF were split off there, so they never get here.
  //
  // It uses ICU transforms (CFStringTransform's documentation says ICU transform names may be
  // passed), not NSString's four precomposed... / decomposed... methods: those four are
  // CoreFoundation's own implementation and do not match the ICU used by web pages (Hangul
  // syllables plus a final consonant are not composed, half-width kana plus a voiced mark are not
  // composed under NFKC, characters added in newer Unicode versions are not recognized).
  if ([sel isEqualToString:@"normalize:"]) {
    id text = args.value(0);
    id form = args.value(1);
    if (![text isKindOfClass:NSString.class] || ![form isKindOfClass:NSString.class]) {
      *error = "normalize needs a string and a normalization form";
      return true;
    }
    // Only these four names are let through: transform names are an open set, and other names
    // (transliteration, case mapping...) must not get in through here
    if (![@[@"NFC", @"NFD", @"NFKC", @"NFKD"] containsObject:form]) {
      *error = "normalize needs one of NFC, NFD, NFKC, NFKD";
      return true;
    }
    NSMutableString* result = [text mutableCopy];
    if (!CFStringTransform((__bridge CFMutableStringRef)result, NULL, (__bridge CFStringRef)form, false)) {
      *error = "the system could not normalize this string";
      return true;
    }
    *out = EncodeJSON(result);
    return true;
  }
  // The date and plural groups are in other files
  if (IntlDateCallClassMethod(sel, args, out, error)) return true;
  if (IntlPluralCallClassMethod(sel, args, out, error)) return true;
  *error = [NSString stringWithFormat:@"NacreIntl has no class method %@", sel].UTF8String;
  return true;
}

}  // namespace nacre_bridge
