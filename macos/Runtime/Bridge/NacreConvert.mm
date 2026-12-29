// Logging, JSON encoding and decoding, struct <-> JSON, environment snapshot (macOS).
#import "NacreBridge.h"

#include "TextCodec.h"

#include <cmath>
#include <cstring>
#include <vector>

#import <os/log.h>

@implementation NacreBlob
@end

namespace nacre_bridge {

os_log_t JSLog() {
  static os_log_t log = os_log_create("nacre", "js");
  return log;
}

os_log_t RuntimeLog() {
  static os_log_t log = os_log_create("nacre", "runtime");
  return log;
}

void WriteJSLog(nacre::LogLevel level, const std::string& message) {
  fprintf(stdout, "%s\n", message.c_str());
  fflush(stdout);
  os_log_type_t type = OS_LOG_TYPE_DEFAULT;
  if (level == nacre::LogLevel::Error) type = OS_LOG_TYPE_ERROR;
  if (level == nacre::LogLevel::Debug) type = OS_LOG_TYPE_DEBUG;
  os_log_with_type(JSLog(), type, "%{public}s", message.c_str());
}

void WriteRuntimeLog(NSString* message) {
  fprintf(stdout, "[nacre] %s\n", message.UTF8String);
  fflush(stdout);
  os_log(RuntimeLog(), "%{public}@", message);
}

double NowMs() { return [NSDate date].timeIntervalSince1970 * 1000.0; }

id SanitizeForJSON(id value) {
  if ([value isKindOfClass:NSString.class] || [value isKindOfClass:NSNumber.class] ||
      value == NSNull.null) {
    return value;
  }
  if ([value isKindOfClass:NSArray.class]) {
    NSMutableArray* out = [NSMutableArray arrayWithCapacity:[value count]];
    for (id item in (NSArray*)value) [out addObject:SanitizeForJSON(item)];
    return out;
  }
  if ([value isKindOfClass:NSDictionary.class]) {
    NSMutableDictionary* out = [NSMutableDictionary dictionaryWithCapacity:[value count]];
    for (id key in (NSDictionary*)value) {
      out[[key description]] = SanitizeForJSON(((NSDictionary*)value)[key]);
    }
    return out;
  }
  return [value description];
}

void RebuildEnvironment(const std::shared_ptr<AppSnapshot>& snapshot) {
  NSApplication* app = NSApplication.sharedApplication;
  NSString* layoutDirection =
      app.userInterfaceLayoutDirection == NSUserInterfaceLayoutDirectionRightToLeft ? @"rtl" : @"ltr";
  NSDictionary* env = @{
    @"isActive" : @(app.isActive),
    @"layoutDirection" : layoutDirection,
  };
  NSData* data = [NSJSONSerialization dataWithJSONObject:env options:0 error:nil];
  std::string json = data ? std::string(static_cast<const char*>(data.bytes), data.length)
                          : std::string("{}");
  std::lock_guard<std::mutex> lock(snapshot->mutex);
  snapshot->environmentJSON = std::move(json);
}

static void AppendJSONString(NSString* text, std::string* out) {
  out->push_back('"');
  const NSUInteger length = text.length;
  for (NSUInteger i = 0; i < length; i++) {
    const unichar c = [text characterAtIndex:i];
    if (c == '"' || c == '\\') {
      out->push_back('\\');
      out->push_back(static_cast<char>(c));
    } else if (c < 0x20) {
      char escaped[8];
      snprintf(escaped, sizeof(escaped), "\\u%04x", c);
      out->append(escaped);
    } else if (c < 0x80) {
      out->push_back(static_cast<char>(c));
    } else if (c < 0x800) {
      out->push_back(static_cast<char>(0xC0 | (c >> 6)));
      out->push_back(static_cast<char>(0x80 | (c & 0x3F)));
    } else if (c >= 0xD800 && c <= 0xDBFF && i + 1 < length &&
               [text characterAtIndex:i + 1] >= 0xDC00 && [text characterAtIndex:i + 1] <= 0xDFFF) {
      const unichar low = [text characterAtIndex:++i];
      const uint32_t point = 0x10000 + ((static_cast<uint32_t>(c) - 0xD800) << 10) + (low - 0xDC00);
      out->push_back(static_cast<char>(0xF0 | (point >> 18)));
      out->push_back(static_cast<char>(0x80 | ((point >> 12) & 0x3F)));
      out->push_back(static_cast<char>(0x80 | ((point >> 6) & 0x3F)));
      out->push_back(static_cast<char>(0x80 | (point & 0x3F)));
    } else if (c >= 0xD800 && c <= 0xDFFF) {
      char escaped[8];
      snprintf(escaped, sizeof(escaped), "\\u%04x", c);
      out->append(escaped);
    } else {
      out->push_back(static_cast<char>(0xE0 | (c >> 12)));
      out->push_back(static_cast<char>(0x80 | ((c >> 6) & 0x3F)));
      out->push_back(static_cast<char>(0x80 | (c & 0x3F)));
    }
  }
  out->push_back('"');
}

static void AppendJSONValue(id node, std::string* out, int depth) {
  if (depth > 80 || node == nil || node == NSNull.null) {
    out->append("null");
  } else if ([node isKindOfClass:NSString.class]) {
    AppendJSONString(node, out);
  } else if ([node isKindOfClass:NSNumber.class]) {
    if (CFGetTypeID((__bridge CFTypeRef)node) == CFBooleanGetTypeID()) {
      out->append([node boolValue] ? "true" : "false");
    } else {
      const double number = [node doubleValue];
      if (!std::isfinite(number)) {
        out->append("null");
      } else if (number == std::trunc(number) && std::fabs(number) < 1e15) {
        out->append(std::to_string([node longLongValue]));
      } else {
        char text[32];
        snprintf(text, sizeof(text), "%.17g", number);
        out->append(text);
      }
    }
  } else if ([node isKindOfClass:NSArray.class]) {
    out->push_back('[');
    bool first = true;
    for (id item in (NSArray*)node) {
      if (!first) out->push_back(',');
      first = false;
      AppendJSONValue(item, out, depth + 1);
    }
    out->push_back(']');
  } else if ([node isKindOfClass:NSDictionary.class]) {
    out->push_back('{');
    bool first = true;
    for (id key in (NSDictionary*)node) {
      if (![key isKindOfClass:NSString.class]) continue;
      if (!first) out->push_back(',');
      first = false;
      AppendJSONString(key, out);
      out->push_back(':');
      AppendJSONValue(((NSDictionary*)node)[key], out, depth + 1);
    }
    out->push_back('}');
  } else {
    out->append("null");
  }
}

NSString* NacreDecodeUtf8(NSData* data) {
  nacre::Utf8StreamState state;
  nacre::Utf8DecodeOptions options;
  std::u16string out;
  nacre::DecodeUtf8(static_cast<const uint8_t*>(data.bytes), data.length, options, &state, &out);
  return [[NSString alloc] initWithCharacters:reinterpret_cast<const unichar*>(out.data())
                                       length:out.size()];
}

std::string EncodeJSON(id value) {
  id safe = SanitizeForJSON(value ?: NSNull.null);
  NSData* data = nil;
  @try {
    data = [NSJSONSerialization dataWithJSONObject:safe
                                           options:NSJSONWritingFragmentsAllowed
                                             error:nil];
  } @catch (NSException* e) {
    data = nil;
  }
  if (data != nil) return std::string(static_cast<const char*>(data.bytes), data.length);
  std::string out;
  AppendJSONValue(safe, &out, 0);
  return out;
}

namespace {

struct PackedReader {
  const char* at;
  const char* end;
  bool ok = true;

  bool Take(void* into, size_t size) {
    if (!ok || static_cast<size_t>(end - at) < size) { ok = false; return false; }
    memcpy(into, at, size);
    at += size;
    return true;
  }
  NSString* Units() {
    uint32_t length = 0;
    if (!Take(&length, sizeof(length))) return nil;
    const size_t bytes = static_cast<size_t>(length) * 2;
    if (static_cast<size_t>(end - at) < bytes) { ok = false; return nil; }
    std::vector<unichar> units(length);
    if (length > 0) memcpy(units.data(), at, bytes);
    at += bytes;
    return [NSString stringWithCharacters:units.data() length:length];
  }
  id Value(int depth) {
    char tag = 0;
    if (depth > 80 || !Take(&tag, 1)) { ok = false; return nil; }
    switch (tag) {
      case 'z': return NSNull.null;
      case 't': return @YES;
      case 'f': return @NO;
      case 'd': {
        double number = 0;
        if (!Take(&number, sizeof(number))) return nil;
        if (number == std::trunc(number) && std::fabs(number) <= 9007199254740992.0) {
          return @(static_cast<long long>(number));
        }
        return @(number);
      }
      case 's': return Units();
      case 'a': {
        uint32_t count = 0;
        if (!Take(&count, sizeof(count))) return nil;
        NSMutableArray* array = [NSMutableArray arrayWithCapacity:MIN(count, 1024u)];
        for (uint32_t i = 0; i < count && ok; i++) {
          id item = Value(depth + 1);
          if (item != nil) [array addObject:item];
        }
        return array;
      }
      case 'o': {
        uint32_t count = 0;
        if (!Take(&count, sizeof(count))) return nil;
        NSMutableDictionary* dict = [NSMutableDictionary dictionaryWithCapacity:MIN(count, 1024u)];
        for (uint32_t i = 0; i < count && ok; i++) {
          NSString* key = Units();
          id item = Value(depth + 1);
          if (key != nil && item != nil) dict[key] = item;
        }
        return dict;
      }
      default:
        ok = false;
        return nil;
    }
  }
};

}  // namespace

id DecodeJSON(const std::string& json) {
  if (!json.empty() && json[0] == '\x01') {
    PackedReader reader{json.data() + 1, json.data() + json.size()};
    id value = reader.Value(0);
    if (!reader.ok || reader.at != reader.end) return nil;
    return value == NSNull.null ? nil : value;
  }
  NSData* data = [NSData dataWithBytes:json.data() length:json.size()];
  id value = [NSJSONSerialization JSONObjectWithData:data
                                             options:NSJSONReadingFragmentsAllowed
                                               error:nil];
  return (value == nil || value == NSNull.null) ? nil : value;
}

static NSString* DescribeForError(id given) {
  if (given == nil || given == NSNull.null) return @"null";
  if ([given isKindOfClass:NSString.class]) return [NSString stringWithFormat:@"\"%@\"", given];
  if ([given isKindOfClass:NSNumber.class]) {
    if (CFGetTypeID((__bridge CFTypeRef)given) == CFBooleanGetTypeID()) {
      return [given boolValue] ? @"true" : @"false";
    }
    return [given description];
  }
  if ([given isKindOfClass:NSArray.class]) return @"an array";
  if ([given isKindOfClass:NSDictionary.class]) return @"an object";
  return NSStringFromClass([given class]);
}

static bool IsBoolean(id given) {
  return [given isKindOfClass:NSNumber.class] &&
         CFGetTypeID((__bridge CFTypeRef)given) == CFBooleanGetTypeID();
}

bool RequireNumber(id given, NSString* what, std::string* error) {
  if ([given isKindOfClass:NSNumber.class] && !IsBoolean(given) &&
      isfinite([given doubleValue])) {
    return true;
  }
  *error = [NSString stringWithFormat:@"%@ must be a finite number, got %@", what,
                                      DescribeForError(given)].UTF8String;
  return false;
}

bool RequireInteger(id given, NSString* what, std::string* error) {
  if (!RequireNumber(given, what, error)) return false;
  double d = [given doubleValue];
  if (d == floor(d)) return true;
  *error = [NSString stringWithFormat:@"%@ must be an integer, got %@", what,
                                      DescribeForError(given)].UTF8String;
  return false;
}

bool RequireBool(id given, NSString* what, std::string* error) {
  if (IsBoolean(given)) return true;
  *error = [NSString stringWithFormat:@"%@ must be true or false, got %@", what,
                                      DescribeForError(given)].UTF8String;
  return false;
}

void ObjectTypeError(const std::string& what, const char* className, bool nullable,
                     std::string* error) {
  if (error == nullptr || !error->empty()) return;
  *error = what + " needs a " + className + (nullable ? " or null" : "");
}

double SafeNumber(id given) {
  if ([given isKindOfClass:NSNumber.class]) {
    double d = [given doubleValue];
    return isfinite(d) ? d : 0;
  }
  return 0;
}

NSDictionary* PointToJSON(CGPoint p) { return @{@"x": @(p.x), @"y": @(p.y)}; }
NSDictionary* SizeToJSON(CGSize z) { return @{@"width": @(z.width), @"height": @(z.height)}; }
NSDictionary* InsetsToJSON(NSEdgeInsets i) {
  return @{@"top": @(i.top), @"left": @(i.left),
           @"bottom": @(i.bottom), @"right": @(i.right)};
}
NSDictionary* RectToJSON(CGRect r) {
  return @{@"x": @(r.origin.x), @"y": @(r.origin.y),
           @"width": @(r.size.width), @"height": @(r.size.height)};
}
CGPoint JSONToPoint(id v) {
  NSDictionary* d = [v isKindOfClass:NSDictionary.class] ? v : @{};
  return CGPointMake(SafeNumber(d[@"x"]), SafeNumber(d[@"y"]));
}
CGSize JSONToSize(id v) {
  NSDictionary* d = [v isKindOfClass:NSDictionary.class] ? v : @{};
  return CGSizeMake(SafeNumber(d[@"width"]), SafeNumber(d[@"height"]));
}
CGRect JSONToRect(id v) {
  NSDictionary* d = [v isKindOfClass:NSDictionary.class] ? v : @{};
  return CGRectMake(SafeNumber(d[@"x"]), SafeNumber(d[@"y"]),
                    SafeNumber(d[@"width"]), SafeNumber(d[@"height"]));
}
NSEdgeInsets JSONToInsets(id v) {
  NSDictionary* d = [v isKindOfClass:NSDictionary.class] ? v : @{};
  return NSEdgeInsetsMake(SafeNumber(d[@"top"]), SafeNumber(d[@"left"]),
                          SafeNumber(d[@"bottom"]), SafeNumber(d[@"right"]));
}
NSDictionary* TransformToJSON(CGAffineTransform t) {
  return @{@"a": @(t.a), @"b": @(t.b), @"c": @(t.c),
           @"d": @(t.d), @"tx": @(t.tx), @"ty": @(t.ty)};
}
CGAffineTransform JSONToTransform(id v) {
  NSDictionary* d = [v isKindOfClass:NSDictionary.class] ? v : @{};
  return CGAffineTransformMake(SafeNumber(d[@"a"]), SafeNumber(d[@"b"]),
                               SafeNumber(d[@"c"]), SafeNumber(d[@"d"]),
                               SafeNumber(d[@"tx"]), SafeNumber(d[@"ty"]));
}
NSDictionary* Transform3DToJSON(CATransform3D t) {
  return @{@"m11": @(t.m11), @"m12": @(t.m12), @"m13": @(t.m13), @"m14": @(t.m14),
           @"m21": @(t.m21), @"m22": @(t.m22), @"m23": @(t.m23), @"m24": @(t.m24),
           @"m31": @(t.m31), @"m32": @(t.m32), @"m33": @(t.m33), @"m34": @(t.m34),
           @"m41": @(t.m41), @"m42": @(t.m42), @"m43": @(t.m43), @"m44": @(t.m44)};
}
CATransform3D JSONToTransform3D(id v) {
  NSDictionary* d = [v isKindOfClass:NSDictionary.class] ? v : @{};
  CATransform3D t;
  t.m11 = SafeNumber(d[@"m11"]); t.m12 = SafeNumber(d[@"m12"]);
  t.m13 = SafeNumber(d[@"m13"]); t.m14 = SafeNumber(d[@"m14"]);
  t.m21 = SafeNumber(d[@"m21"]); t.m22 = SafeNumber(d[@"m22"]);
  t.m23 = SafeNumber(d[@"m23"]); t.m24 = SafeNumber(d[@"m24"]);
  t.m31 = SafeNumber(d[@"m31"]); t.m32 = SafeNumber(d[@"m32"]);
  t.m33 = SafeNumber(d[@"m33"]); t.m34 = SafeNumber(d[@"m34"]);
  t.m41 = SafeNumber(d[@"m41"]); t.m42 = SafeNumber(d[@"m42"]);
  t.m43 = SafeNumber(d[@"m43"]); t.m44 = SafeNumber(d[@"m44"]);
  return t;
}

NSDictionary* FrameRateRangeToJSON(CAFrameRateRange r) {
  return @{@"minimum": @(r.minimum), @"maximum": @(r.maximum), @"preferred": @(r.preferred)};
}

CAFrameRateRange JSONToFrameRateRange(id v) {
  NSDictionary* d = [v isKindOfClass:NSDictionary.class] ? v : @{};
  return CAFrameRateRangeMake(SafeNumber(d[@"minimum"]), SafeNumber(d[@"maximum"]),
                              SafeNumber(d[@"preferred"]));
}

std::string InfoDictionaryJSON() {
  NSDictionary* info = NSBundle.mainBundle.infoDictionary ?: @{};
  id safe = SanitizeForJSON(info);
  NSError* error = nil;
  NSData* data = [NSJSONSerialization dataWithJSONObject:safe options:0 error:&error];
  if (!data) {
    WriteRuntimeLog([NSString stringWithFormat:@"failed to serialize Info.plist: %@", error.localizedDescription]);
    return "{}";
  }
  return std::string(static_cast<const char*>(data.bytes), data.length);
}

}  // namespace nacre_bridge
