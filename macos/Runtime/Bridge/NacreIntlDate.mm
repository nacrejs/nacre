// The native half of Intl.DateTimeFormat: where pattern strings come from, how to format, whether a
// time zone is recognized.
//
// The flow follows WebKit (see the top of core/builtin/parts/27-intl-date.js). Only the things only
// the system can do are here, all through NSDateFormatter's public API:
//
//   datePattern:      the pattern string for dateStyle / timeStyle
//   dateTemplate:     skeleton -> the best pattern string for this locale
//   hourDigits:       whether the hour is written with one digit or two
//                     (asks Swift, see NacreIntlDate.swift)
//   dateFormatter:    build a formatter for (locale, pattern, time zone), return its id
//   formatDate:       format an instant
//   formatDateParts:  same, but piece by piece
//   formatDateRange:  a time range
//   timeZone: / defaultTimeZone / calendar:
//
// How pattern strings are rewritten and what resolvedOptions reports is string processing, done on
// the JS side.
#import "NacreBridge.h"

// Declaration of the Swift class (it has internal visibility and is not in the generated header).
// The name and selectors must match the @objc ones in NacreIntlDate.swift
@interface NacreIntlHourDigits : NSObject
+ (NSInteger)digits:(NSString*)skeleton locale:(NSString*)locale;
@end

// A built formatter. What parts and ranges need is built on first use
@interface NacreDateFormat : NSObject
@property(nonatomic, strong) NSDateFormatter* formatter;
@property(nonatomic, strong) NSLocale* locale;
@property(nonatomic, strong) NSTimeZone* timeZone;
/// The pattern string split into pieces: @[@"MMM", a formatter for just this field] or @[@"",
/// @"literal text"]
@property(nonatomic, strong) NSArray<NSArray*>* pieces;
@property(nonatomic, strong) NSMutableDictionary<NSString*, NSDateIntervalFormatter*>* intervals;
@end
@implementation NacreDateFormat
@end

namespace nacre_bridge {

// JS's Date uses the proleptic Gregorian calendar (extended back indefinitely). The system's
// Gregorian calendar switches to Julian in 1582 by default, which would put earlier dates off by
// about ten days. Move the changeover before the earliest instant JS can represent (-8.64e15 ms)
static NSDate* GregorianStart() {
  static NSDate* start = [NSDate dateWithTimeIntervalSince1970:-8.64e12];
  return start;
}

static NSDateFormatter* MakeFormatter(NSLocale* locale, NSTimeZone* zone, NSString* pattern) {
  NSDateFormatter* f = [[NSDateFormatter alloc] init];
  f.locale = locale;
  f.timeZone = zone;
  f.gregorianStartDate = GregorianStart();
  f.dateFormat = pattern;
  return f;
}

// Newer system data uses a narrow no-break space (U+202F) between the time and "AM/PM", and a thin
// space (U+2009) in some places. A large body of existing code parses these as ordinary spaces, so
// all three browser engines replace them with ordinary spaces, and so do we
static NSString* PlainSpaces(NSString* text) {
  if (text == nil) return @"";
  if ([text rangeOfString:@" "].location != NSNotFound) {
    text = [text stringByReplacingOccurrencesOfString:@" " withString:@" "];
  }
  if ([text rangeOfString:@" "].location != NSNotFound) {
    text = [text stringByReplacingOccurrencesOfString:@" " withString:@" "];
  }
  return text;
}

// Split a pattern string into fields and literal text. The rules are ICU's: a run of the same
// letter from A-Z a-z is one field; text inside single quotes is literal; two single quotes in a
// row are a literal quote
static NSArray<NSArray*>* Tokenize(NSString* pattern) {
  NSMutableArray<NSArray*>* out = [NSMutableArray array];
  NSMutableString* literal = [NSMutableString string];
  NSUInteger n = pattern.length, i = 0;
  void (^flush)(void) = ^{
    if (literal.length > 0) {
      [out addObject:@[@"", [literal copy]]];
      [literal setString:@""];
    }
  };
  while (i < n) {
    unichar c = [pattern characterAtIndex:i];
    if (c == '\'') {
      if (i + 1 < n && [pattern characterAtIndex:i + 1] == '\'') {
        [literal appendString:@"'"];
        i += 2;
        continue;
      }
      i++;
      while (i < n) {
        unichar d = [pattern characterAtIndex:i];
        if (d == '\'') {
          if (i + 1 < n && [pattern characterAtIndex:i + 1] == '\'') {
            [literal appendString:@"'"];
            i += 2;
            continue;
          }
          i++;
          break;
        }
        [literal appendFormat:@"%C", d];
        i++;
      }
      continue;
    }
    if ((c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z')) {
      NSUInteger j = i;
      while (j < n && [pattern characterAtIndex:j] == c) j++;
      flush();
      [out addObject:@[[pattern substringWithRange:NSMakeRange(i, j - i)], @""]];
      i = j;
      continue;
    }
    [literal appendFormat:@"%C", c];
    i++;
  }
  flush();
  return out;
}

static NSMutableArray<NacreDateFormat*>* Formats() {
  static NSMutableArray<NacreDateFormat*>* list = [NSMutableArray array];
  return list;
}
static NSMutableDictionary<NSString*, NSNumber*>* FormatIds() {
  static NSMutableDictionary<NSString*, NSNumber*>* ids = [NSMutableDictionary dictionary];
  return ids;
}
static NacreDateFormat* FormatAt(id value) {
  if (![value isKindOfClass:NSNumber.class]) return nil;
  NSInteger index = (NSInteger)SafeNumber(value);
  return index >= 0 && index < (NSInteger)Formats().count ? Formats()[index] : nil;
}
static NSDate* DateFromMillis(id value) {
  return [value isKindOfClass:NSNumber.class]
             ? [NSDate dateWithTimeIntervalSince1970:SafeNumber(value) / 1000.0]
             : nil;
}

// System calendar names -> the names in the standard. Only these differ
static NSString* StandardCalendarName(NSString* identifier) {
  static NSDictionary<NSString*, NSString*>* map = @{
    @"gregorian": @"gregory",
    @"ethiopic-amete-mihret": @"ethiopic",
    @"ethiopic-amete-alem": @"ethioaa",
    @"republic-of-china": @"roc",
  };
  return map[identifier] ?: identifier;
}

// Whether a time zone name is recognized. Returns the canonical name, or nil if not recognized.
//
// The standard requires IANA names, case-insensitive. The system's +timeZoneWithName: is more
// permissive: it also accepts abbreviations (PST) and forms like GMT+8, which the Web does not, so
// those two kinds are rejected first
static NSString* CanonicalTimeZoneName(NSString* name) {
  static NSDictionary<NSString*, NSString*>* known;
  static NSSet<NSString*>* realAbbreviations;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    NSMutableDictionary<NSString*, NSString*>* map = [NSMutableDictionary dictionary];
    for (NSString* id in NSTimeZone.knownTimeZoneNames) map[id.lowercaseString] = id;
    // Those not in the table above but really IANA names (aliases and old names)
    for (NSString* id in @[@"UTC", @"GMT", @"UCT", @"Etc/UTC", @"Etc/GMT", @"Etc/UCT",
                           @"Etc/Universal", @"Etc/Zulu", @"Universal", @"Zulu",
                           @"EST", @"MST", @"HST", @"EST5EDT", @"CST6CDT", @"MST7MDT",
                           @"PST8PDT", @"WET", @"CET", @"MET", @"EET", @"PRC", @"ROC", @"ROK"]) {
      map[id.lowercaseString] = id;
    }
    known = map;
    // Both a system abbreviation and a real IANA name
    realAbbreviations = [NSSet setWithArray:@[@"CET", @"EET", @"EST", @"GMT", @"HST", @"MST",
                                               @"UTC", @"WET"]];
  });
  NSString* hit = known[name.lowercaseString];
  if (hit != nil) return hit;
  if (NSTimeZone.abbreviationDictionary[name] != nil && ![realAbbreviations containsObject:name]) {
    return nil;
  }
  NSString* upper = name.uppercaseString;
  if (([upper hasPrefix:@"GMT"] || [upper hasPrefix:@"UTC"]) && name.length > 3) return nil;
  NSTimeZone* zone = [NSTimeZone timeZoneWithName:name];
  return zone != nil ? name : nil;
}

// A name or an offset in seconds -> NSTimeZone
static NSTimeZone* ZoneFrom(id value) {
  if ([value isKindOfClass:NSNumber.class]) {
    return [NSTimeZone timeZoneForSecondsFromGMT:(NSInteger)SafeNumber(value)];
  }
  if (![value isKindOfClass:NSString.class]) return nil;
  // The system treats "UTC" as an alias of GMT and writes GMT / Greenwich Mean Time. The Web writes
  // UTC / Coordinated Universal Time, which is what Etc/UTC gives
  if ([value isEqualToString:@"UTC"]) return [NSTimeZone timeZoneWithName:@"Etc/UTC"];
  return [NSTimeZone timeZoneWithName:value];
}

bool IntlDateCallClassMethod(NSString* sel, const NacreArgs& args, std::string* out,
                             std::string* error) {
  // Format an instant. The most frequent path
  if ([sel isEqualToString:@"formatDate:"]) {
    NacreDateFormat* format = FormatAt(args.value(0));
    NSDate* date = DateFromMillis(args.value(1));
    if (format == nil || date == nil) {
      *error = "formatDate needs a formatter id and a time value";
      return true;
    }
    *out = EncodeJSON(PlainSpaces([format.formatter stringFromDate:date]));
    return true;
  }
  // Piece by piece: [[field, text], ...]; pieces whose field is an empty string are literal text.
  // Each field is formatted separately and joined; measured, the result is identical character for
  // character to formatting the whole string
  if ([sel isEqualToString:@"formatDateParts:"]) {
    NacreDateFormat* format = FormatAt(args.value(0));
    NSDate* date = DateFromMillis(args.value(1));
    if (format == nil || date == nil) {
      *error = "formatDateParts needs a formatter id and a time value";
      return true;
    }
    if (format.pieces == nil) {
      NSMutableArray<NSArray*>* pieces = [NSMutableArray array];
      for (NSArray* token in Tokenize(format.formatter.dateFormat)) {
        NSString* field = token[0];
        if (field.length == 0) [pieces addObject:token];
        else [pieces addObject:@[field, MakeFormatter(format.locale, format.timeZone, field)]];
      }
      format.pieces = pieces;
    }
    NSMutableArray<NSArray*>* result = [NSMutableArray arrayWithCapacity:format.pieces.count];
    for (NSArray* piece in format.pieces) {
      NSString* field = piece[0];
      NSString* text = field.length == 0 ? piece[1] : [(NSDateFormatter*)piece[1] stringFromDate:date];
      [result addObject:@[field, PlainSpaces(text)]];
    }
    *out = EncodeJSON(result);
    return true;
  }
  // A time range. Arguments: formatter id, skeleton, hour cycle (null if none), start and end in
  // milliseconds
  if ([sel isEqualToString:@"formatDateRange:"]) {
    NacreDateFormat* format = FormatAt(args.value(0));
    id skeleton = args.value(1);
    id hourCycle = args.value(2);
    NSDate* start = DateFromMillis(args.value(3));
    NSDate* end = DateFromMillis(args.value(4));
    if (format == nil || ![skeleton isKindOfClass:NSString.class] || start == nil || end == nil) {
      *error = "formatDateRange needs a formatter id, a skeleton and two time values";
      return true;
    }
    if ([start isEqualToDate:end]) {
      *out = EncodeJSON(PlainSpaces([format.formatter stringFromDate:start]));
      return true;
    }
    if (format.intervals == nil) format.intervals = [NSMutableDictionary dictionary];
    NSDateIntervalFormatter* interval = format.intervals[skeleton];
    if (interval == nil) {
      NSLocale* locale = format.locale;
      if ([hourCycle isKindOfClass:NSString.class]) {
        NSString* id = locale.localeIdentifier;
        locale = [NSLocale localeWithLocaleIdentifier:
                      [id stringByAppendingFormat:@"%@hours=%@",
                                                  [id containsString:@"@"] ? @";" : @"@", hourCycle]];
      }
      interval = [[NSDateIntervalFormatter alloc] init];
      interval.locale = locale;
      interval.timeZone = format.timeZone;
      interval.dateTemplate = skeleton;
      format.intervals[(NSString*)skeleton] = interval;
    }
    NSString* text = [interval stringFromDate:start toDate:end];
    // When both ends are the same at this skeleton's granularity (same day, same month), the
    // interval formatter returns a single date written with the skeleton's own pattern; the Web
    // writes it with our pattern instead.
    // How to recognize it: the range result equals "the start written with the skeleton's pattern"
    NSString* own = [NSDateFormatter dateFormatFromTemplate:skeleton options:0 locale:interval.locale];
    NSString* single = [MakeFormatter(interval.locale, format.timeZone, own) stringFromDate:start];
    if ([text isEqualToString:single]) text = [format.formatter stringFromDate:start];
    *out = EncodeJSON(PlainSpaces(text));
    return true;
  }
  // Build a formatter for (locale, pattern, time zone) and return its id. The key is the JSON text
  // of this set
  if ([sel isEqualToString:@"dateFormatter:"]) {
    id key = args.value(0);
    NSDictionary* spec = [args.value(1) isKindOfClass:NSDictionary.class] ? args.value(1) : nil;
    id localeId = spec[@"locale"];
    id pattern = spec[@"pattern"];
    NSTimeZone* zone = ZoneFrom(spec[@"timeZone"]);
    if (![key isKindOfClass:NSString.class] || ![localeId isKindOfClass:NSString.class] ||
        ![pattern isKindOfClass:NSString.class] || zone == nil) {
      *error = "dateFormatter needs a key and { locale, pattern, timeZone }";
      return true;
    }
    NSNumber* existing = FormatIds()[key];
    if (existing == nil) {
      NacreDateFormat* format = [[NacreDateFormat alloc] init];
      format.locale = [NSLocale localeWithLocaleIdentifier:localeId];
      format.timeZone = zone;
      format.formatter = MakeFormatter(format.locale, zone, pattern);
      [Formats() addObject:format];
      existing = @(Formats().count - 1);
      FormatIds()[(NSString*)key] = existing;
    }
    *out = EncodeJSON(existing);
    return true;
  }
  // The pattern string for dateStyle / timeStyle. Arguments: locale identifier, the two styles
  // (null if absent)
  if ([sel isEqualToString:@"datePattern:"]) {
    id localeId = args.value(0);
    if (![localeId isKindOfClass:NSString.class]) {
      *error = "datePattern needs a locale";
      return true;
    }
    NSDateFormatterStyle (^style)(id) = ^NSDateFormatterStyle(id value) {
      if (![value isKindOfClass:NSString.class]) return NSDateFormatterNoStyle;
      if ([value isEqualToString:@"full"]) return NSDateFormatterFullStyle;
      if ([value isEqualToString:@"long"]) return NSDateFormatterLongStyle;
      if ([value isEqualToString:@"medium"]) return NSDateFormatterMediumStyle;
      return NSDateFormatterShortStyle;
    };
    NSDateFormatter* f = [[NSDateFormatter alloc] init];
    f.locale = [NSLocale localeWithLocaleIdentifier:localeId];
    f.dateStyle = style(args.value(1));
    f.timeStyle = style(args.value(2));
    *out = EncodeJSON(f.dateFormat ?: @"");
    return true;
  }
  // Skeleton -> the best pattern string for this locale
  if ([sel isEqualToString:@"dateTemplate:"]) {
    id localeId = args.value(0);
    id skeleton = args.value(1);
    if (![localeId isKindOfClass:NSString.class] || ![skeleton isKindOfClass:NSString.class]) {
      *error = "dateTemplate needs a locale and a skeleton";
      return true;
    }
    NSString* pattern =
        [NSDateFormatter dateFormatFromTemplate:skeleton
                                        options:0
                                         locale:[NSLocale localeWithLocaleIdentifier:localeId]];
    *out = EncodeJSON(pattern ?: @"");
    return true;
  }
  if ([sel isEqualToString:@"hourDigits:"]) {
    id skeleton = args.value(0);
    id localeId = args.value(1);
    if (![skeleton isKindOfClass:NSString.class] || ![localeId isKindOfClass:NSString.class]) {
      *error = "hourDigits needs a skeleton and a locale";
      return true;
    }
    *out = EncodeJSON(@([NacreIntlHourDigits digits:skeleton locale:localeId]));
    return true;
  }
  if ([sel isEqualToString:@"timeZone:"]) {
    id name = args.value(0);
    NSString* canonical = [name isKindOfClass:NSString.class] ? CanonicalTimeZoneName(name) : nil;
    *out = EncodeJSON(canonical ?: (id)NSNull.null);
    return true;
  }
  if ([sel isEqualToString:@"defaultTimeZone"]) {
    *out = EncodeJSON(NSTimeZone.localTimeZone.name ?: @"UTC");
    return true;
  }
  // Which calendar this locale uses by default (Buddhist in Thailand, Islamic in Saudi Arabia)
  if ([sel isEqualToString:@"calendar:"]) {
    id localeId = args.value(0);
    if (![localeId isKindOfClass:NSString.class]) {
      *error = "calendar needs a locale";
      return true;
    }
    NSString* identifier = [NSLocale localeWithLocaleIdentifier:localeId].calendarIdentifier;
    *out = EncodeJSON(StandardCalendarName(identifier ?: @"gregorian"));
    return true;
  }
  return false;
}

}  // namespace nacre_bridge
