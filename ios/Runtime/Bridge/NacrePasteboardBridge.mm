// Custom C++ native bindings for pasteboard domain (singleton, factories, arrays, URL, typed
// items, pattern detection async calls, change event). Simple scalar properties are generated into
// NacrePasteboardGen.mm.

#import "NacreBridge.h"

#import <DataDetection/DataDetection.h>
#import <objc/runtime.h>

#include <cmath>
#include <cstring>

@interface NacrePasteboardObserver : NSObject
@end

@implementation NacrePasteboardObserver

- (void)pasteboardChanged:(NSNotification*)note {
  UIPasteboard* pasteboard = [note.object isKindOfClass:UIPasteboard.class] ? note.object : nil;
  if (pasteboard == nil) return;
  NSArray* added = note.userInfo[UIPasteboardChangedTypesAddedKey];
  NSArray* removed = note.userInfo[UIPasteboardChangedTypesRemovedKey];
  NSDictionary* fields = @{
    @"typesAdded": [added isKindOfClass:NSArray.class] ? added : @[],
    @"typesRemoved": [removed isKindOfClass:NSArray.class] ? removed : @[],
  };
  nacre_bridge::NacreEmitEventWithJSON(pasteboard, "UIPasteboard", @"change",
                                       @(nacre_bridge::EncodeJSON(fields).c_str()),
                                       "UIPasteboardChangeEvent");
}

- (void)dealloc {
  [NSNotificationCenter.defaultCenter removeObserver:self];
}

@end

static const void* kNacrePasteboardObserverKey = &kNacrePasteboardObserverKey;

namespace nacre_bridge {

namespace {

// nacre:enum-type PasteboardDetectionPattern = UIPasteboardDetectionPattern
NACRE_STRING_ENUM_MAP(PasteboardDetectionPattern,
                      @[@"probableWebURL", UIPasteboardDetectionPatternProbableWebURL],
                      @[@"probableWebSearch", UIPasteboardDetectionPatternProbableWebSearch],
                      @[@"number", UIPasteboardDetectionPatternNumber],
                      @[@"link", UIPasteboardDetectionPatternLink],
                      @[@"phoneNumber", UIPasteboardDetectionPatternPhoneNumber],
                      @[@"emailAddress", UIPasteboardDetectionPatternEmailAddress],
                      @[@"postalAddress", UIPasteboardDetectionPatternPostalAddress],
                      @[@"calendarEvent", UIPasteboardDetectionPatternCalendarEvent],
                      @[@"shipmentTrackingNumber",
                        UIPasteboardDetectionPatternShipmentTrackingNumber],
                      @[@"flightNumber", UIPasteboardDetectionPatternFlightNumber],
                      @[@"moneyAmount", UIPasteboardDetectionPatternMoneyAmount])

static NSMutableDictionary<NSNumber*, NSArray*>* Stash(void) {
  static NSMutableDictionary<NSNumber*, NSArray*>* stash = [NSMutableDictionary dictionary];
  return stash;
}

static id StashObjects(NSArray* objects) {
  if (objects.count == 0) return NSNull.null;
  static NSInteger next = 0;
  NSNumber* key = @(++next);
  Stash()[key] = [objects copy];
  return key;
}

static NSString* StashClassName(id value) {
  if ([value isKindOfClass:UIImage.class]) return @"UIImage";
  if ([value isKindOfClass:UIColor.class]) return @"UIColor";
  if ([value isKindOfClass:NSAttributedString.class]) return @"NSAttributedString";
  if ([value isKindOfClass:NacreBlob.class]) return @"Blob";
  for (Class c in @[DDMatchLink.class, DDMatchPhoneNumber.class, DDMatchEmailAddress.class,
                    DDMatchPostalAddress.class, DDMatchCalendarEvent.class,
                    DDMatchShipmentTrackingNumber.class, DDMatchFlightNumber.class,
                    DDMatchMoneyAmount.class, DDMatch.class]) {
    if ([value isKindOfClass:c]) return NSStringFromClass(c);
  }
  return nil;
}

static id EncodeTree(id value, NSMutableArray* objects) {
  if (value == nil || value == NSNull.null) return @[@"z"];
  if ([value isKindOfClass:NSString.class]) return @[@"s", value];
  if ([value isKindOfClass:NSNumber.class]) {
    NSNumber* number = value;
    if (CFGetTypeID((__bridge CFTypeRef)number) == CFBooleanGetTypeID()) {
      return @[@"b", number.boolValue ? @YES : @NO];
    }
    const double d = number.doubleValue;
    if (std::isnan(d)) return @[@"n", @"NaN"];
    if (std::isinf(d)) return @[@"n", d > 0 ? @"Infinity" : @"-Infinity"];
    return @[@"n", number];
  }
  if ([value isKindOfClass:NSDate.class]) {
    return @[@"d", @(((NSDate*)value).timeIntervalSince1970 * 1000.0)];
  }
  if ([value isKindOfClass:NSURL.class]) return @[@"u", ((NSURL*)value).absoluteString ?: @""];
  if ([value isKindOfClass:NSData.class]) {
    NacreBlob* blob = [NacreBlob new];
    blob.data = value;
    blob.type = @"";
    [objects addObject:blob];
    return @[@"o", @(objects.count - 1)];
  }
  if ([value isKindOfClass:NSAttributedString.class]) {
    [objects addObject:[value isKindOfClass:NSMutableAttributedString.class] ? [value copy] : value];
    return @[@"o", @(objects.count - 1)];
  }
  if (StashClassName(value) != nil) {
    [objects addObject:value];
    return @[@"o", @(objects.count - 1)];
  }
  if ([value isKindOfClass:NSArray.class]) {
    NSMutableArray* list = [NSMutableArray array];
    for (id element in (NSArray*)value) [list addObject:EncodeTree(element, objects)];
    return @[@"a", list];
  }
  if ([value isKindOfClass:NSDictionary.class]) {
    NSMutableDictionary* map = [NSMutableDictionary dictionary];
    [(NSDictionary*)value enumerateKeysAndObjectsUsingBlock:^(id key, id member, BOOL*) {
      NSString* name = [key isKindOfClass:NSString.class] ? key : [key description];
      map[name] = EncodeTree(member, objects);
    }];
    return @[@"m", map];
  }
  return @[@"x", NSStringFromClass([value class]) ?: @"?"];
}

static std::string EncodeRead(id value) {
  NSMutableArray* objects = [NSMutableArray array];
  id tree = EncodeTree(value, objects);
  return EncodeJSON(@{@"tree": tree, @"stash": StashObjects(objects)});
}

static id DecodeItemMemberIfPlist(id value) {
  if (![value isKindOfClass:NSData.class]) return value;
  NSData* data = value;
  if (data.length < 8 || std::memcmp(data.bytes, "bplist00", 8) != 0) return value;
  id decoded = [NSPropertyListSerialization propertyListWithData:data
                                                           options:NSPropertyListImmutable
                                                            format:nullptr
                                                              error:nil];
  return decoded ?: value;
}

static std::string EncodePasteboardItems(NSArray<NSDictionary<NSString*, id>*>* items) {
  NSMutableArray* resolvedItems = [NSMutableArray arrayWithCapacity:items.count];
  for (id entry in items) {
    if (![entry isKindOfClass:NSDictionary.class]) {
      [resolvedItems addObject:entry];
      continue;
    }
    NSMutableDictionary* resolved =
        [NSMutableDictionary dictionaryWithCapacity:((NSDictionary*)entry).count];
    [(NSDictionary*)entry enumerateKeysAndObjectsUsingBlock:^(id key, id member, BOOL*) {
      resolved[key] = DecodeItemMemberIfPlist(member);
    }];
    [resolvedItems addObject:resolved];
  }
  return EncodeRead(resolvedItems);
}

static id DecodeTree(id tree, NSArray* objects, BOOL top, std::string* error) {
  NSArray* node = [tree isKindOfClass:NSArray.class] ? tree : nil;
  NSString* tag = node.count > 0 && [node[0] isKindOfClass:NSString.class] ? node[0] : nil;
  id body = node.count > 1 ? node[1] : nil;
  if ([tag isEqualToString:@"s"] && [body isKindOfClass:NSString.class]) return body;
  if ([tag isEqualToString:@"n"]) {
    if (!RequireNumber(body, @"pasteboard value", error)) return nil;
    return body;
  }
  if ([tag isEqualToString:@"b"]) {
    if (!RequireBool(body, @"pasteboard value", error)) return nil;
    return ((NSNumber*)body).boolValue ? @YES : @NO;
  }
  if ([tag isEqualToString:@"d"]) {
    if (!RequireNumber(body, @"pasteboard date", error)) return nil;
    return [NSDate dateWithTimeIntervalSince1970:((NSNumber*)body).doubleValue / 1000.0];
  }
  if ([tag isEqualToString:@"u"] && top && [body isKindOfClass:NSString.class]) {
    NSURL* url = [NSURL URLWithString:body encodingInvalidCharacters:NO];
    if (url == nil) {
      *error = std::string("\"") + ((NSString*)body).UTF8String + "\" is not a valid URL";
      return nil;
    }
    return url;
  }
  if ([tag isEqualToString:@"o"]) {
    if (!RequireInteger(body, @"pasteboard object index", error)) return nil;
    const NSInteger index = ((NSNumber*)body).integerValue;
    id object = (index >= 0 && (NSUInteger)index < objects.count) ? objects[(NSUInteger)index] : nil;
    if (object == NSNull.null) object = nil;
    if ([object isKindOfClass:NacreBlob.class]) return ((NacreBlob*)object).data;
    if (top && ([object isKindOfClass:UIImage.class] || [object isKindOfClass:UIColor.class] ||
                [object isKindOfClass:NSAttributedString.class])) {
      return [object isKindOfClass:NSMutableAttributedString.class] ? [object copy] : object;
    }
    *error = top ? "a pasteboard value must be a property list value, a URL, a UIImage, a UIColor "
                   "or an NSAttributedString"
                 : "only property list values can be nested in a pasteboard value";
    return nil;
  }
  if ([tag isEqualToString:@"a"] && [body isKindOfClass:NSArray.class]) {
    NSMutableArray* list = [NSMutableArray array];
    for (id element in (NSArray*)body) {
      id decoded = DecodeTree(element, objects, NO, error);
      if (decoded == nil) return nil;
      [list addObject:decoded];
    }
    return list;
  }
  if ([tag isEqualToString:@"m"] && [body isKindOfClass:NSDictionary.class]) {
    NSMutableDictionary* map = [NSMutableDictionary dictionary];
    for (NSString* key in (NSDictionary*)body) {
      id decoded = DecodeTree(((NSDictionary*)body)[key], objects, NO, error);
      if (decoded == nil) return nil;
      map[key] = decoded;
    }
    return map;
  }
  if (error->empty()) *error = "malformed pasteboard value";
  return nil;
}

static NSArray<NSDictionary<NSString*, id>*>* DecodeItems(id value, NSArray* objects,
                                                          std::string* error) {
  if (![value isKindOfClass:NSArray.class]) {
    *error = "items must be an array of objects";
    return nil;
  }
  NSMutableArray* items = [NSMutableArray array];
  for (id item in (NSArray*)value) {
    if (![item isKindOfClass:NSDictionary.class]) {
      *error = "each item must be an object whose keys are types";
      return nil;
    }
    NSMutableDictionary* out = [NSMutableDictionary dictionary];
    for (NSString* type in (NSDictionary*)item) {
      if (![type isKindOfClass:NSString.class] || type.length == 0) {
        *error = "an item's type must be a non-empty string";
        return nil;
      }
      id decoded = DecodeTree(((NSDictionary*)item)[type], objects, YES, error);
      if (decoded == nil) return nil;
      out[[type isEqualToString:@"automatic"] ? UIPasteboardTypeAutomatic : type] = decoded;
    }
    [items addObject:out];
  }
  return items;
}

static NSArray* CollectNativeObjects(nacre::NativeCall& call, int startIndex) {
  NSMutableArray* objects = [NSMutableArray array];
  for (int i = startIndex; i < call.ArgCount(); i++) {
    void* ptr = call.RawNativePtr(call.Arg(i));
    id obj = ptr != nullptr ? (__bridge id)ptr : nil;
    [objects addObject:obj ?: NSNull.null];
  }
  return objects;
}

static NSIndexSet* ParseItemSetValue(nacre::NativeCall& call, UIPasteboard* pb, int index,
                                     bool* ok) {
  *ok = false;
  if (call.ArgCount() <= index || call.IsNullOrUndefined(index)) {
    *ok = true;
    return nil;
  }
  if (!call.IsObjectValue(call.Arg(index)) || call.IsStringValue(call.Arg(index))) {
    call.ThrowTypeError("inItemSet must be an array of item indexes or null, got " +
                        call.DescribeValue(call.Arg(index)));
    return nil;
  }
  std::vector<nacre::JsValue> elems;
  if (!call.AsJsArray(index, "inItemSet", false, nullptr, &elems)) return nil;
  const NSInteger count = pb.numberOfItems;
  NSMutableIndexSet* set = [NSMutableIndexSet indexSet];
  for (size_t i = 0; i < elems.size(); i++) {
    double d = 0;
    if (!call.AsDoubleValue(elems[i], "inItemSet", &d)) return nil;
    const NSInteger idx = static_cast<NSInteger>(std::trunc(d));
    if (idx < 0 || idx >= count) {
      call.ThrowError(
          "RangeError",
          [NSString stringWithFormat:@"item index %ld is out of range: the pasteboard has %ld item%@",
                                     (long)idx, (long)count, count == 1 ? @"" : @"s"]
              .UTF8String);
      return nil;
    }
    [set addIndex:(NSUInteger)idx];
  }
  *ok = true;
  return set;
}

static NSIndexSet* ItemSetFromDecoded(UIPasteboard* pb, id value, bool* ok, std::string* error) {
  *ok = false;
  if (value == nil || value == NSNull.null) {
    *ok = true;
    return nil;
  }
  if (![value isKindOfClass:NSArray.class]) {
    *error = "inItemSet must be an array of indexes or null";
    return nil;
  }
  const NSInteger count = pb.numberOfItems;
  NSMutableIndexSet* set = [NSMutableIndexSet indexSet];
  for (id element in (NSArray*)value) {
    if (!RequireInteger(element, @"an item index", error)) return nil;
    const NSInteger index = ((NSNumber*)element).integerValue;
    if (index < 0 || index >= count) {
      *error = NacreNamedError(
          @"RangeError",
          [NSString stringWithFormat:@"item index %ld is out of range: the pasteboard has %ld item%@",
                                     (long)index, (long)count, count == 1 ? @"" : @"s"]);
      return nil;
    }
    [set addIndex:(NSUInteger)index];
  }
  *ok = true;
  return set;
}

static NSArray<NSNumber*>* IndexesOf(NSIndexSet* set) {
  NSMutableArray* list = [NSMutableArray array];
  [set enumerateIndexesUsingBlock:^(NSUInteger i, BOOL*) { [list addObject:@(i)]; }];
  return list;
}

static NSSet<UIPasteboardDetectionPattern>* PatternsArg(id value, std::string* error) {
  if (![value isKindOfClass:NSArray.class]) {
    *error = "patterns must be an array of pattern names";
    return nil;
  }
  NSMutableSet* set = [NSMutableSet set];
  for (id name in (NSArray*)value) {
    NSString* pattern = PasteboardDetectionPatternFromName(name);
    if (pattern == nil) {
      *error = EnumError(@"pattern", name, NamesForPasteboardDetectionPattern());
      return nil;
    }
    [set addObject:pattern];
  }
  return set;
}

static NSArray<NSString*>* PatternNames(NSSet<UIPasteboardDetectionPattern>* patterns) {
  NSMutableArray* names = [NSMutableArray array];
  for (NSString* pattern in patterns) {
    NSString* name = NameForPasteboardDetectionPattern(pattern);
    if (name != nil) [names addObject:name];
  }
  [names sortUsingSelector:@selector(compare:)];
  return names;
}

static NSDictionary* DetectedValuesByName(NSDictionary<UIPasteboardDetectionPattern, id>* values) {
  NSMutableDictionary* out = [NSMutableDictionary dictionary];
  [values enumerateKeysAndObjectsUsingBlock:^(NSString* pattern, id value, BOOL*) {
    NSString* name = NameForPasteboardDetectionPattern(pattern);
    if (name != nil) out[name] = value;
  }];
  return out;
}

static NSArray<NSString*>* ReadTypesList(nacre::NativeCall& call, int index, const char* what) {
  if (call.ArgCount() <= index || !call.IsObjectValue(call.Arg(index)) ||
      call.IsStringValue(call.Arg(index))) {
    call.ThrowTypeError(std::string(what) + " must be an array of strings, got " +
                        (call.ArgCount() > index ? call.DescribeValue(call.Arg(index)) : "undefined"));
    return nil;
  }
  std::vector<nacre::JsValue> items;
  if (!call.AsJsArray(index, what, false, nullptr, &items)) return nil;
  NSMutableArray<NSString*>* out = [NSMutableArray arrayWithCapacity:items.size()];
  for (const auto& item : items) {
    std::u16string u16;
    if (!call.AsUtf16Value(item, &u16)) return nil;
    [out addObject:NSStringFromUtf16(u16)];
  }
  return out;
}

// ---- Static members ----

static void Pasteboard_Static_generalPasteboard_Get(nacre::NativeCall& call, void*) {
  call.ReturnOwnedNative("generalPasteboard",
                         {NacreKeep(UIPasteboard.generalPasteboard), "UIPasteboard"});
}

static void Pasteboard_Static_pasteboardWithName(nacre::NativeCall& call, void*) {
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  NSString* name = NSStringFromUtf16(u16);
  bool create = false;
  if (call.ArgCount() >= 2 && !call.IsNullOrUndefined(1)) {
    if (!call.IsObjectValue(call.Arg(1))) {
      call.ThrowTypeError("pasteboardWithName: options must be an object");
      return;
    }
    if (!call.ReadBoolField(call.Arg(1), "create", false, &create)) return;
  }
  UIPasteboard* pb = [UIPasteboard pasteboardWithName:name create:create];
  call.ReturnNative({NacreKeep(pb), "UIPasteboard"});
}

static void Pasteboard_Static_pasteboardWithUniqueName(nacre::NativeCall& call, void*) {
  call.ReturnNative({NacreKeep(UIPasteboard.pasteboardWithUniqueName), "UIPasteboard"});
}

static void Pasteboard_Static_removePasteboardWithName(nacre::NativeCall& call, void*) {
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  [UIPasteboard removePasteboardWithName:NSStringFromUtf16(u16)];
  call.ReturnUndefined();
}

// ---- Instance properties ----

static void Pasteboard_name_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError(call.IsInstance() ? "name: this object is not connected to a scene yet" : "name: Illegal invocation"); return; }
  UIPasteboard* pb = (__bridge UIPasteboard*)raw;
  call.ReturnUtf16(Utf16FromNSString(pb.name ?: @""));
}

static void Pasteboard_pasteboardTypes_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError(call.IsInstance() ? "pasteboardTypes: this object is not connected to a scene yet" : "pasteboardTypes: Illegal invocation"); return; }
  UIPasteboard* pb = (__bridge UIPasteboard*)raw;
  call.ReturnJson(EncodeJSON(pb.pasteboardTypes ?: @[]));
}

static void Pasteboard_strings_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError(call.IsInstance() ? "strings: this object is not connected to a scene yet" : "strings: Illegal invocation"); return; }
  UIPasteboard* pb = (__bridge UIPasteboard*)raw;
  NSArray<NSString*>* list = pb.strings;
  if (list == nil || list.count == 0) {
    call.ReturnNull();
    return;
  }
  call.ReturnJson(EncodeJSON(list));
}

static void Pasteboard_strings_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError(call.IsInstance() ? "strings: this object is not connected to a scene yet" : "strings: Illegal invocation"); return; }
  UIPasteboard* pb = (__bridge UIPasteboard*)raw;
  if (call.IsNullOrUndefined(0)) {
    pb.strings = nil;
    return;
  }
  NSArray<NSString*>* list = ReadTypesList(call, 0, "strings");
  if (list == nil) return;
  pb.strings = list;
}

static void Pasteboard_URL_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError(call.IsInstance() ? "URL: this object is not connected to a scene yet" : "URL: Illegal invocation"); return; }
  UIPasteboard* pb = (__bridge UIPasteboard*)raw;
  NSURL* url = pb.URL;
  if (url == nil) call.ReturnNull();
  else call.ReturnUtf16(Utf16FromNSString(url.absoluteString ?: @""));
}

static void Pasteboard_URL_SetNative(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError(call.IsInstance() ? "URL: this object is not connected to a scene yet" : "URL: Illegal invocation"); return; }
  UIPasteboard* pb = (__bridge UIPasteboard*)raw;
  if (call.IsNullOrUndefined(0)) {
    pb.URL = nil;
    return;
  }
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  NSString* s = NSStringFromUtf16(u16);
  NSURL* url = [NSURL URLWithString:s encodingInvalidCharacters:NO];
  if (url == nil) {
    call.ThrowTypeError([NSString stringWithFormat:@"URL: \"%@\" is not a valid URL", s].UTF8String);
    return;
  }
  pb.URL = url;
}

static void Pasteboard_URLs_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError(call.IsInstance() ? "URLs: this object is not connected to a scene yet" : "URLs: Illegal invocation"); return; }
  UIPasteboard* pb = (__bridge UIPasteboard*)raw;
  NSArray<NSURL*>* urls = pb.URLs;
  if (urls == nil || urls.count == 0) {
    call.ReturnNull();
    return;
  }
  NSMutableArray<NSString*>* list = [NSMutableArray arrayWithCapacity:urls.count];
  for (NSURL* u in urls) [list addObject:u.absoluteString ?: @""];
  call.ReturnJson(EncodeJSON(list));
}

static void Pasteboard_URLs_SetNative(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError(call.IsInstance() ? "URLs: this object is not connected to a scene yet" : "URLs: Illegal invocation"); return; }
  UIPasteboard* pb = (__bridge UIPasteboard*)raw;
  if (call.IsNullOrUndefined(0)) {
    pb.URLs = nil;
    return;
  }
  NSArray<NSString*>* rawList = ReadTypesList(call, 0, "URLs");
  if (rawList == nil) return;
  NSMutableArray<NSURL*>* urls = [NSMutableArray arrayWithCapacity:rawList.count];
  for (NSString* s in rawList) {
    NSURL* u = [NSURL URLWithString:s encodingInvalidCharacters:NO];
    if (u == nil) {
      call.ThrowTypeError([NSString stringWithFormat:@"URLs: \"%@\" is not a valid URL", s].UTF8String);
      return;
    }
    [urls addObject:u];
  }
  pb.URLs = urls;
}

static void Pasteboard_image_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError(call.IsInstance() ? "image: this object is not connected to a scene yet" : "image: Illegal invocation"); return; }
  UIPasteboard* pb = (__bridge UIPasteboard*)raw;
  call.ReturnNative({NacreKeep(pb.image), "UIImage"});
}

static void Pasteboard_image_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError(call.IsInstance() ? "image: this object is not connected to a scene yet" : "image: Illegal invocation"); return; }
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "UIImage", true, "image", &ptr)) return;
  ((__bridge UIPasteboard*)raw).image = (__bridge UIImage*)ptr;
}

static void Pasteboard_images_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError(call.IsInstance() ? "images: this object is not connected to a scene yet" : "images: Illegal invocation"); return; }
  UIPasteboard* pb = (__bridge UIPasteboard*)raw;
  NSArray<UIImage*>* list = pb.images;
  if (list == nil || list.count == 0) {
    call.ReturnNull();
    return;
  }
  std::vector<nacre::NativeObjectRef> refs;
  refs.reserve(list.count);
  for (UIImage* img in list) refs.push_back({NacreKeep(img), "UIImage"});
  call.ReturnNativeArray(refs);
}

static void Pasteboard_images_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError(call.IsInstance() ? "images: this object is not connected to a scene yet" : "images: Illegal invocation"); return; }
  UIPasteboard* pb = (__bridge UIPasteboard*)raw;
  if (call.IsNullOrUndefined(0)) {
    pb.images = nil;
    return;
  }
  if (!call.IsObjectValue(call.Arg(0)) || call.IsStringValue(call.Arg(0))) {
    call.ThrowTypeError("images must be an array of UIImage or null, got " +
                        call.DescribeValue(call.Arg(0)));
    return;
  }
  std::vector<nacre::JsValue> items;
  if (!call.AsJsArray(0, "images", false, nullptr, &items)) return;
  NSMutableArray<UIImage*>* out = [NSMutableArray arrayWithCapacity:items.size()];
  for (size_t i = 0; i < items.size(); i++) {
    void* ptr = nullptr;
    std::string label = "images[" + std::to_string(i) + "]";
    if (!call.AsNativeValue(items[i], "UIImage", false, label.c_str(), &ptr)) return;
    [out addObject:(__bridge UIImage*)ptr];
  }
  pb.images = out.count > 0 ? out : nil;
}

static void Pasteboard_color_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError(call.IsInstance() ? "color: this object is not connected to a scene yet" : "color: Illegal invocation"); return; }
  UIPasteboard* pb = (__bridge UIPasteboard*)raw;
  call.ReturnNative({NacreKeep(pb.color), "UIColor"});
}

static void Pasteboard_color_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError(call.IsInstance() ? "color: this object is not connected to a scene yet" : "color: Illegal invocation"); return; }
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "UIColor", true, "color", &ptr)) return;
  ((__bridge UIPasteboard*)raw).color = (__bridge UIColor*)ptr;
}

static void Pasteboard_colors_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError(call.IsInstance() ? "colors: this object is not connected to a scene yet" : "colors: Illegal invocation"); return; }
  UIPasteboard* pb = (__bridge UIPasteboard*)raw;
  NSArray<UIColor*>* list = pb.colors;
  if (list == nil || list.count == 0) {
    call.ReturnNull();
    return;
  }
  std::vector<nacre::NativeObjectRef> refs;
  refs.reserve(list.count);
  for (UIColor* c in list) refs.push_back({NacreKeep(c), "UIColor"});
  call.ReturnNativeArray(refs);
}

static void Pasteboard_colors_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError(call.IsInstance() ? "colors: this object is not connected to a scene yet" : "colors: Illegal invocation"); return; }
  UIPasteboard* pb = (__bridge UIPasteboard*)raw;
  if (call.IsNullOrUndefined(0)) {
    pb.colors = nil;
    return;
  }
  if (!call.IsObjectValue(call.Arg(0)) || call.IsStringValue(call.Arg(0))) {
    call.ThrowTypeError("colors must be an array of UIColor or null, got " +
                        call.DescribeValue(call.Arg(0)));
    return;
  }
  std::vector<nacre::JsValue> items;
  if (!call.AsJsArray(0, "colors", false, nullptr, &items)) return;
  NSMutableArray<UIColor*>* out = [NSMutableArray arrayWithCapacity:items.size()];
  for (size_t i = 0; i < items.size(); i++) {
    void* ptr = nullptr;
    std::string label = "colors[" + std::to_string(i) + "]";
    if (!call.AsNativeValue(items[i], "UIColor", false, label.c_str(), &ptr)) return;
    [out addObject:(__bridge UIColor*)ptr];
  }
  pb.colors = out.count > 0 ? out : nil;
}

// ---- Items & methods ----

static void Pasteboard_takeStash(nacre::NativeCall& call, void*) {
  double key_d = 0;
  if (!call.AsDouble(0, "stash", &key_d)) return;
  NSNumber* key = @(static_cast<NSInteger>(std::trunc(key_d)));
  NSArray* objects = Stash()[key];
  [Stash() removeObjectForKey:key];
  std::vector<nacre::NativeObjectRef> refs;
  refs.reserve(objects.count);
  for (id value in objects) {
    NSString* className = StashClassName(value) ?: @"NSObject";
    refs.push_back({NacreKeep(value), className.UTF8String});
  }
  call.ReturnNativeArray(refs);
}

static void Pasteboard_itemsGetRaw(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("items: Illegal invocation"); return; }
  UIPasteboard* pb = (__bridge UIPasteboard*)raw;
  call.ReturnJson(EncodePasteboardItems(pb.items ?: @[]));
}

static void Pasteboard_itemsSetRaw(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("items: Illegal invocation"); return; }
  UIPasteboard* pb = (__bridge UIPasteboard*)raw;
  std::string packed;
  if (!call.AsPacked(0, &packed)) return;
  id tree = DecodeJSON(packed);
  NSArray* objs = CollectNativeObjects(call, 1);
  std::string error;
  NSArray* items = DecodeItems(tree, objs, &error);
  if (items == nil) {
    call.ThrowTypeError(error);
    return;
  }
  pb.items = items;
  call.ReturnUndefined();
}

static void Pasteboard_setItemsRaw(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("setItems: Illegal invocation"); return; }
  UIPasteboard* pb = (__bridge UIPasteboard*)raw;
  std::string packed;
  if (!call.AsPacked(0, &packed)) return;
  id tree = DecodeJSON(packed);
  NSArray* objs = CollectNativeObjects(call, 3);
  std::string error;
  NSArray* items = DecodeItems(tree, objs, &error);
  if (items == nil) {
    call.ThrowTypeError(error);
    return;
  }
  NSMutableDictionary<UIPasteboardOption, id>* options = [NSMutableDictionary dictionary];
  if (!call.IsNullOrUndefined(1)) {
    double ms = 0;
    if (!call.AsDouble(1, "expirationDate", &ms)) return;
    options[UIPasteboardOptionExpirationDate] = [NSDate dateWithTimeIntervalSince1970:ms / 1000.0];
  }
  bool localOnly = false;
  if (!call.AsBool(2, &localOnly)) return;
  if (localOnly) options[UIPasteboardOptionLocalOnly] = @YES;
  [pb setItems:items options:options];
  call.ReturnUndefined();
}

static void Pasteboard_addItemsRaw(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("addItems: Illegal invocation"); return; }
  UIPasteboard* pb = (__bridge UIPasteboard*)raw;
  std::string packed;
  if (!call.AsPacked(0, &packed)) return;
  id tree = DecodeJSON(packed);
  NSArray* objs = CollectNativeObjects(call, 1);
  std::string error;
  NSArray* items = DecodeItems(tree, objs, &error);
  if (items == nil) {
    call.ThrowTypeError(error);
    return;
  }
  [pb addItems:items];
  call.ReturnUndefined();
}

static void Pasteboard_setValueRaw(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("setValue: Illegal invocation"); return; }
  UIPasteboard* pb = (__bridge UIPasteboard*)raw;
  std::string packed;
  if (!call.AsPacked(0, &packed)) return;
  id tree = DecodeJSON(packed);
  std::u16string typeU16;
  if (!call.AsUtf16(1, &typeU16)) return;
  NSString* type = NSStringFromUtf16(typeU16);
  NSArray* objs = CollectNativeObjects(call, 2);
  std::string error;
  id value = DecodeTree(tree, objs, YES, &error);
  if (value == nil) {
    call.ThrowTypeError(error);
    return;
  }
  [pb setValue:value forPasteboardType:type];
  call.ReturnUndefined();
}

static void Pasteboard_setData(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("setData: Illegal invocation"); return; }
  UIPasteboard* pb = (__bridge UIPasteboard*)raw;
  void* blobPtr = nullptr;
  if (!call.AsNative(0, "Blob", false, "setData", &blobPtr)) return;
  if (call.ArgCount() < 2 || !call.IsObjectValue(call.Arg(1)) ||
      !call.HasField(1, "forPasteboardType")) {
    call.ThrowTypeError("setData: options.forPasteboardType is required");
    return;
  }
  nacre::JsValue typeVal = call.Field(call.Arg(1), "forPasteboardType");
  if (typeVal.opaque == nullptr || call.DescribeValue(typeVal) == "undefined") {
    call.ThrowTypeError("setData: options.forPasteboardType is required");
    return;
  }
  std::u16string typeU16;
  if (!call.AsUtf16Value(typeVal, &typeU16)) return;
  [pb setData:((__bridge NacreBlob*)blobPtr).data forPasteboardType:NSStringFromUtf16(typeU16)];
  call.ReturnUndefined();
}

static void Pasteboard_valueForPasteboardTypeRaw(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("valueForPasteboardType: Illegal invocation"); return; }
  std::u16string typeU16;
  if (!call.AsUtf16(0, &typeU16)) return;
  UIPasteboard* pb = (__bridge UIPasteboard*)raw;
  call.ReturnJson(EncodeRead(DecodeItemMemberIfPlist(
      [pb valueForPasteboardType:NSStringFromUtf16(typeU16)])));
}

static void Pasteboard_valuesForPasteboardTypeRaw(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("valuesForPasteboardType: Illegal invocation"); return; }
  std::u16string typeU16;
  if (!call.AsUtf16(0, &typeU16)) return;
  UIPasteboard* pb = (__bridge UIPasteboard*)raw;
  bool ok = false;
  NSIndexSet* set = ParseItemSetValue(call, pb, 1, &ok);
  if (!ok) return;
  NSArray* rawValues = [pb valuesForPasteboardType:NSStringFromUtf16(typeU16) inItemSet:set];
  NSMutableArray* resolved = nil;
  if (rawValues != nil) {
    resolved = [NSMutableArray arrayWithCapacity:rawValues.count];
    for (id itemValue in rawValues) [resolved addObject:DecodeItemMemberIfPlist(itemValue)];
  }
  call.ReturnJson(EncodeRead(resolved));
}

static void Pasteboard_dataForPasteboardTypeOne(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("dataForPasteboardType: Illegal invocation"); return; }
  std::u16string typeU16;
  if (!call.AsUtf16(0, &typeU16)) return;
  UIPasteboard* pb = (__bridge UIPasteboard*)raw;
  NSData* data = [pb dataForPasteboardType:NSStringFromUtf16(typeU16)];
  if (data == nil) {
    call.ReturnNull();
    return;
  }
  NacreBlob* blob = [NacreBlob new];
  blob.data = data;
  blob.type = @"";
  call.ReturnNative({NacreKeep(blob), "Blob"});
}

static void Pasteboard_dataForPasteboardTypeSetRaw(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("dataForPasteboardType: Illegal invocation"); return; }
  std::u16string typeU16;
  if (!call.AsUtf16(0, &typeU16)) return;
  UIPasteboard* pb = (__bridge UIPasteboard*)raw;
  bool ok = false;
  NSIndexSet* set = ParseItemSetValue(call, pb, 1, &ok);
  if (!ok) return;
  call.ReturnJson(EncodeRead([pb dataForPasteboardType:NSStringFromUtf16(typeU16) inItemSet:set]));
}

static void Pasteboard_containsPasteboardTypes(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("containsPasteboardTypes: Illegal invocation"); return; }
  NSArray<NSString*>* types = ReadTypesList(call, 0, "containsPasteboardTypes: types");
  if (types == nil) return;
  UIPasteboard* pb = (__bridge UIPasteboard*)raw;
  call.ReturnBool([pb containsPasteboardTypes:types]);
}

static void Pasteboard_containsPasteboardTypesInSet(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("containsPasteboardTypes: Illegal invocation"); return; }
  NSArray<NSString*>* types = ReadTypesList(call, 0, "containsPasteboardTypes: types");
  if (types == nil) return;
  UIPasteboard* pb = (__bridge UIPasteboard*)raw;
  bool ok = false;
  NSIndexSet* set = ParseItemSetValue(call, pb, 1, &ok);
  if (!ok) return;
  call.ReturnBool([pb containsPasteboardTypes:types inItemSet:set]);
}

static void Pasteboard_pasteboardTypesForItemSet(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("pasteboardTypesForItemSet: Illegal invocation"); return; }
  UIPasteboard* pb = (__bridge UIPasteboard*)raw;
  bool ok = false;
  NSIndexSet* set = ParseItemSetValue(call, pb, 0, &ok);
  if (!ok) return;
  call.ReturnJson(EncodeJSON([pb pasteboardTypesForItemSet:set] ?: (id)NSNull.null));
}

static void Pasteboard_itemSetWithPasteboardTypes(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("itemSetWithPasteboardTypes: Illegal invocation"); return; }
  NSArray<NSString*>* types = ReadTypesList(call, 0, "itemSetWithPasteboardTypes: types");
  if (types == nil) return;
  UIPasteboard* pb = (__bridge UIPasteboard*)raw;
  NSIndexSet* set = [pb itemSetWithPasteboardTypes:types];
  call.ReturnJson(EncodeJSON((set != nil && set.count > 0) ? IndexesOf(set) : (id)NSNull.null));
}

static void Pasteboard_checkPatterns(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("detectPatterns: Illegal invocation"); return; }
  UIPasteboard* pb = (__bridge UIPasteboard*)raw;
  std::string packed;
  if (!call.AsPacked(0, &packed)) return;
  std::string error;
  if (PatternsArg(DecodeJSON(packed), &error) == nil) {
    call.ThrowTypeError(error);
    return;
  }
  bool ok = false;
  ParseItemSetValue(call, pb, 1, &ok);
  if (!ok) return;
  call.ReturnUndefined();
}

// ---- Async detection + subscription ----

static NacreAsyncResult* DetectionFailed(NSError* error) {
  NacreAsyncResult* r = [NacreAsyncResult new];
  r.isError = YES;
  r.errorName = @"NSError";
  r.errorMessage = error.localizedDescription ?: @"pattern detection failed";
  r.errorCode = error.code;
  r.errorDomain = error.domain ?: @"";
  return r;
}

static NacreAsyncResult* DetectionArgumentError(const std::string& message) {
  NacreAsyncResult* r = [NacreAsyncResult new];
  r.isError = YES;
  r.errorName = @"TypeError";
  r.errorMessage = @(message.c_str());
  return r;
}

static bool PasteboardCallAsync(id object, const std::string& name, const std::string& argsJSON,
                                const std::vector<void*>& argPtrs, NacreAsyncDone done) {
  if (![object isKindOfClass:UIPasteboard.class]) return false;
  const bool patterns = name == "detectPatternsForPatterns:" ||
                        name == "detectPatternsForPatterns:inItemSet:";
  const bool values = name == "detectValuesForPatterns:" ||
                      name == "detectValuesForPatterns:inItemSet:";
  if (!patterns && !values) return false;
  UIPasteboard* pasteboard = (UIPasteboard*)object;
  id decoded = DecodeJSON(argsJSON);
  NSArray* args = [decoded isKindOfClass:NSArray.class] ? decoded : @[];
  std::string error;
  NSSet* wanted = PatternsArg(args.count > 0 ? args[0] : nil, &error);
  if (wanted == nil) {
    done(DetectionArgumentError(error));
    return true;
  }
  const bool perItem = name.find("inItemSet:") != std::string::npos;
  NSIndexSet* set = nil;
  if (perItem) {
    bool ok;
    set = ItemSetFromDecoded(pasteboard, args.count > 1 ? args[1] : nil, &ok, &error);
    if (!ok) {
      done(DetectionArgumentError(error));
      return true;
    }
  }
  auto finish = ^(id result, NSError* failure, bool encodeValues) {
    dispatch_async(dispatch_get_main_queue(), ^{
      if (failure != nil) {
        done(DetectionFailed(failure));
        return;
      }
      NacreAsyncResult* r = [NacreAsyncResult new];
      if (encodeValues) {
        NSMutableArray* objects = [NSMutableArray array];
        id tree = EncodeTree(result ?: (id)NSNull.null, objects);
        r.json = @{@"tree": tree, @"stash": StashObjects(objects)};
      } else {
        r.json = result ?: (id)NSNull.null;
      }
      done(r);
    });
  };
  if (patterns && !perItem) {
    [pasteboard detectPatternsForPatterns:wanted
                        completionHandler:^(NSSet* found, NSError* failure) {
                          finish(found != nil ? PatternNames(found) : nil, failure, false);
                        }];
  } else if (patterns) {
    [pasteboard detectPatternsForPatterns:wanted
                                inItemSet:set
                        completionHandler:^(NSArray<NSSet*>* found, NSError* failure) {
                          NSMutableArray* list = nil;
                          if (found != nil) {
                            list = [NSMutableArray array];
                            for (NSSet* one in found) [list addObject:PatternNames(one)];
                          }
                          finish(list, failure, false);
                        }];
  } else if (!perItem) {
    [pasteboard detectValuesForPatterns:wanted
                      completionHandler:^(NSDictionary* found, NSError* failure) {
                        finish(found != nil ? DetectedValuesByName(found) : nil, failure, true);
                      }];
  } else {
    [pasteboard detectValuesForPatterns:wanted
                              inItemSet:set
                      completionHandler:^(NSArray<NSDictionary*>* found, NSError* failure) {
                        NSMutableArray* list = nil;
                        if (found != nil) {
                          list = [NSMutableArray array];
                          for (NSDictionary* one in found) {
                            [list addObject:DetectedValuesByName(one)];
                          }
                        }
                        finish(list, failure, true);
                      }];
  }
  return true;
}

static NacreSubscribed PasteboardSetSubscription(id object, NSString* type, BOOL on,
                                                 std::string* error) {
  if (![object isKindOfClass:UIPasteboard.class]) return false;
  UIPasteboard* pasteboard = (UIPasteboard*)object;
  if (![type isEqualToString:@"change"]) {
    return NacreSubscribed::UnknownEvent;
  }
  NacrePasteboardObserver* observer =
      objc_getAssociatedObject(pasteboard, kNacrePasteboardObserverKey);
  if (on) {
    if (observer != nil) return true;
    observer = [NacrePasteboardObserver new];
    objc_setAssociatedObject(pasteboard, kNacrePasteboardObserverKey, observer,
                             OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    [NSNotificationCenter.defaultCenter addObserver:observer
                                           selector:@selector(pasteboardChanged:)
                                               name:UIPasteboardChangedNotification
                                             object:pasteboard];
  } else if (observer != nil) {
    [NSNotificationCenter.defaultCenter removeObserver:observer];
    objc_setAssociatedObject(pasteboard, kNacrePasteboardObserverKey, nil,
                             OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  }
  return true;
}

}  // namespace
}  // namespace nacre_bridge

@interface NacrePasteboardBridgeRegistration : NSObject
@end
@implementation NacrePasteboardBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;

  NacreExtendNativeClass(
      "UIPasteboard",
      {
          {"name", Pasteboard_name_Get, nullptr, nullptr},
          {"pasteboardTypes", Pasteboard_pasteboardTypes_Get, nullptr, nullptr},
          {"strings", Pasteboard_strings_Get, Pasteboard_strings_Set, nullptr},
          {"URL", Pasteboard_URL_Get, Pasteboard_URL_SetNative, nullptr},
          {"URLs", Pasteboard_URLs_Get, Pasteboard_URLs_SetNative, nullptr},
          {"image", Pasteboard_image_Get, Pasteboard_image_Set, nullptr},
          {"images", Pasteboard_images_Get, Pasteboard_images_Set, nullptr},
          {"color", Pasteboard_color_Get, Pasteboard_color_Set, nullptr},
          {"colors", Pasteboard_colors_Get, Pasteboard_colors_Set, nullptr},
      },
      {
          {"__takeStash", Pasteboard_takeStash, nullptr},
          {"__itemsGet", Pasteboard_itemsGetRaw, nullptr},
          {"__itemsSet", Pasteboard_itemsSetRaw, nullptr},
          {"__setItemsWithOptions", Pasteboard_setItemsRaw, nullptr},
          {"__addItems", Pasteboard_addItemsRaw, nullptr},
          {"__setValue", Pasteboard_setValueRaw, nullptr},
          {"setData", Pasteboard_setData, nullptr},
          {"__valueForPasteboardType", Pasteboard_valueForPasteboardTypeRaw, nullptr},
          {"__valuesForPasteboardType", Pasteboard_valuesForPasteboardTypeRaw, nullptr},
          {"__dataForPasteboardTypeOne", Pasteboard_dataForPasteboardTypeOne, nullptr},
          {"__dataForPasteboardTypeSet", Pasteboard_dataForPasteboardTypeSetRaw, nullptr},
          {"__containsPasteboardTypes", Pasteboard_containsPasteboardTypes, nullptr},
          {"__containsPasteboardTypesInSet", Pasteboard_containsPasteboardTypesInSet, nullptr},
          {"pasteboardTypesForItemSet", Pasteboard_pasteboardTypesForItemSet, nullptr},
          {"itemSetWithPasteboardTypes", Pasteboard_itemSetWithPasteboardTypes, nullptr},
          {"__checkPatterns", Pasteboard_checkPatterns, nullptr},
      },
      {
          {"generalPasteboard", Pasteboard_Static_generalPasteboard_Get, nullptr, nullptr},
      },
      {
          {"pasteboardWithName", Pasteboard_Static_pasteboardWithName, nullptr},
          {"pasteboardWithUniqueName", Pasteboard_Static_pasteboardWithUniqueName, nullptr},
          {"removePasteboardWithName", Pasteboard_Static_removePasteboardWithName, nullptr},
      });

  NacreDomain d;
  d.name = "pasteboard";
  d.classes = {UIPasteboard.class};
  d.callAsync = PasteboardCallAsync;
  d.subscribe = PasteboardSetSubscription;
  NacreRegisterDomain(d);
}
@end
