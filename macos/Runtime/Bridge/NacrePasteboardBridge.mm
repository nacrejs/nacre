// Handwritten extensions for NSPasteboard on macOS.
#import "NacreBridge.h"

namespace nacre_bridge {

static void Pasteboard_Static_generalPasteboard_Get(nacre::NativeCall& call, void*) {
  call.ReturnNative({NacreKeep(NSPasteboard.generalPasteboard), "NSPasteboard"});
}

static void Pasteboard_Static_pasteboardWithName(nacre::NativeCall& call, void*) {
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  NSPasteboard* pb = [NSPasteboard pasteboardWithName:NSStringFromUtf16(u16)];
  call.ReturnNative({NacreKeep(pb), "NSPasteboard"});
}

static void Pasteboard_Static_pasteboardWithUniqueName(nacre::NativeCall& call, void*) {
  call.ReturnNative({NacreKeep([NSPasteboard pasteboardWithUniqueName]), "NSPasteboard"});
}

static void Pasteboard_name_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "name");
  if (!raw) return;
  NSString* name = ((__bridge NSPasteboard*)raw).name ?: @"";
  call.ReturnUtf16(Utf16FromNSString(name));
}

static void Pasteboard_types_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "types");
  if (!raw) return;
  NSArray<NSPasteboardType>* types = ((__bridge NSPasteboard*)raw).types;
  if (types == nil) {
    call.ReturnNull();
    return;
  }
  std::vector<std::string> out;
  out.reserve(types.count);
  for (NSString* t in types) out.push_back(t.UTF8String);
  call.ReturnStringArray(out);
}

static void Pasteboard_availableTypeFromArray(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "availableTypeFromArray");
  if (!raw) return;
  nacre::JsValue arr = call.Arg(0);
  if (!call.IsObjectValue(arr)) {
    call.ThrowTypeError("availableTypeFromArray requires an array");
    return;
  }
  nacre::JsValue lenVal = call.Field(arr, "length");
  if (!call.IsNumberValue(lenVal)) {
    call.ThrowTypeError("availableTypeFromArray requires an array");
    return;
  }
  double lenD = 0;
  if (!call.AsDoubleValue(lenVal, "types.length", &lenD)) return;
  NSMutableArray<NSString*>* list = [NSMutableArray arrayWithCapacity:static_cast<NSUInteger>(lenD)];
  for (size_t i = 0; i < static_cast<size_t>(lenD); i++) {
    char buf[32];
    snprintf(buf, sizeof(buf), "%zu", i);
    std::u16string u16;
    if (!call.AsUtf16Value(call.Field(arr, buf), &u16)) return;
    [list addObject:NSStringFromUtf16(u16)];
  }
  NSString* match = [(__bridge NSPasteboard*)raw availableTypeFromArray:list];
  if (match == nil) call.ReturnNull();
  else call.ReturnUtf16(Utf16FromNSString(match));
}

static void Pasteboard_stringForType(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "stringForType");
  if (!raw) return;
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  NSString* s = [(__bridge NSPasteboard*)raw stringForType:NSStringFromUtf16(u16)];
  if (s == nil) call.ReturnNull();
  else call.ReturnUtf16(Utf16FromNSString(s));
}

static void Pasteboard_setString(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "setString");
  if (!raw) return;
  std::u16string strU16;
  if (!call.AsUtf16(0, &strU16)) return;
  if (call.ArgCount() < 2 || !call.HasField(1, "forType")) {
    call.ThrowTypeError("setString requires { forType }");
    return;
  }
  std::u16string typeU16;
  if (!call.AsUtf16Value(call.Field(call.Arg(1), "forType"), &typeU16)) return;
  BOOL ok = [(__bridge NSPasteboard*)raw setString:NSStringFromUtf16(strU16)
                                           forType:NSStringFromUtf16(typeU16)];
  call.ReturnBool(ok == YES);
}

static void Pasteboard_dataForType(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "dataForType");
  if (!raw) return;
  std::u16string typeU16;
  if (!call.AsUtf16(0, &typeU16)) return;
  NSData* data = [(__bridge NSPasteboard*)raw dataForType:NSStringFromUtf16(typeU16)];
  if (data == nil) {
    call.ReturnNull();
    return;
  }
  NacreBlob* blob = [NacreBlob new];
  blob.data = data;
  blob.type = @"";
  call.ReturnNative({NacreKeep(blob), "Blob"});
}

static void Pasteboard_setData(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "setData");
  if (!raw) return;
  void* blobPtr = nullptr;
  if (!call.AsNative(0, "Blob", true, "setData", &blobPtr)) return;
  if (call.ArgCount() < 2 || !call.HasField(1, "forType")) {
    call.ThrowTypeError("setData requires { forType }");
    return;
  }
  std::u16string typeU16;
  if (!call.AsUtf16Value(call.Field(call.Arg(1), "forType"), &typeU16)) return;
  NSData* data = blobPtr ? ((__bridge NacreBlob*)blobPtr).data : nil;
  BOOL ok = [(__bridge NSPasteboard*)raw setData:data forType:NSStringFromUtf16(typeU16)];
  call.ReturnBool(ok == YES);
}

static void Pasteboard_propertyListForType(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "propertyListForType");
  if (!raw) return;
  std::u16string typeU16;
  if (!call.AsUtf16(0, &typeU16)) return;
  id plist = [(__bridge NSPasteboard*)raw propertyListForType:NSStringFromUtf16(typeU16)];
  if (plist == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnJson(EncodeJSON(SanitizeForJSON(plist)));
}

static void Pasteboard_setPropertyList(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "setPropertyList");
  if (!raw) return;
  if (call.ArgCount() < 2 || !call.HasField(1, "forType")) {
    call.ThrowTypeError("setPropertyList requires { forType }");
    return;
  }
  std::u16string typeU16;
  if (!call.AsUtf16Value(call.Field(call.Arg(1), "forType"), &typeU16)) return;
  std::string jsonStr;
  if (!call.AsString(0, &jsonStr)) return;
  id decoded = DecodeJSON(jsonStr);
  if (decoded == nil || decoded == NSNull.null) {
    call.ThrowTypeError("propertyList must be a JSON-serializable value");
    return;
  }
  BOOL ok = [(__bridge NSPasteboard*)raw setPropertyList:decoded
                                                 forType:NSStringFromUtf16(typeU16)];
  call.ReturnBool(ok == YES);
}

static void Pasteboard_writeObjects(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "writeObjects");
  if (!raw) return;
  nacre::JsValue arr = call.Arg(0);
  if (!call.IsObjectValue(arr)) {
    call.ThrowTypeError("writeObjects requires an array");
    return;
  }
  nacre::JsValue lenVal = call.Field(arr, "length");
  if (!call.IsNumberValue(lenVal)) {
    call.ThrowTypeError("writeObjects requires an array");
    return;
  }
  double lenD = 0;
  if (!call.AsDoubleValue(lenVal, "objects.length", &lenD)) return;
  size_t len = static_cast<size_t>(lenD);
  NSMutableArray<id<NSPasteboardWriting>>* list = [NSMutableArray arrayWithCapacity:len];
  for (size_t i = 0; i < len; i++) {
    char buf[32];
    snprintf(buf, sizeof(buf), "%zu", i);
    nacre::JsValue item = call.Field(arr, buf);
    if (call.IsStringValue(item)) {
      std::u16string u16;
      if (!call.AsUtf16Value(item, &u16)) return;
      [list addObject:NSStringFromUtf16(u16)];
    } else if (call.IsObjectValue(item) &&
               call.IsStringValue(call.Field(item, "__nacreURL"))) {
      std::string href;
      if (!call.ReadStringField(item, "__nacreURL", &href)) return;
      NSURL* u = [NSURL URLWithString:@(href.c_str())];
      if (u == nil) {
        call.ThrowTypeError("invalid URL in writeObjects: " + href);
        return;
      }
      [list addObject:u];
    } else {
      void* imgPtr = nullptr;
      if (!call.AsNativeValue(item, "NSImage", false, "writeObjects item", &imgPtr)) return;
      [list addObject:(__bridge NSImage*)imgPtr];
    }
  }
  BOOL ok = [(__bridge NSPasteboard*)raw writeObjects:list];
  call.ReturnBool(ok == YES);
}

static void Pasteboard_readObjectsForClasses(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "readObjectsForClasses");
  if (!raw) return;
  nacre::JsValue arr = call.Arg(0);
  if (!call.IsObjectValue(arr)) {
    call.ThrowTypeError("readObjectsForClasses requires an array");
    return;
  }
  nacre::JsValue lenVal = call.Field(arr, "length");
  if (!call.IsNumberValue(lenVal)) {
    call.ThrowTypeError("readObjectsForClasses requires an array");
    return;
  }
  double lenD = 0;
  if (!call.AsDoubleValue(lenVal, "classArray.length", &lenD)) return;
  NSMutableArray<Class>* classes = [NSMutableArray array];
  for (size_t i = 0; i < static_cast<size_t>(lenD); i++) {
    char buf[32];
    snprintf(buf, sizeof(buf), "%zu", i);
    std::string clsName;
    if (!call.ReadStringField(arr, buf, &clsName)) return;
    if (clsName == "NSString") [classes addObject:NSString.class];
    else if (clsName == "NSURL") [classes addObject:NSURL.class];
    else if (clsName == "NSImage") [classes addObject:NSImage.class];
    else {
      call.ThrowTypeError("unknown NSPasteboardReadableClass '" + clsName + "'");
      return;
    }
  }
  NSArray* read = [(__bridge NSPasteboard*)raw readObjectsForClasses:classes options:nil];
  if (read == nil) {
    call.ReturnNull();
    return;
  }
  NSMutableArray* encoded = [NSMutableArray arrayWithCapacity:read.count];
  for (id obj in read) {
    if ([obj isKindOfClass:NSString.class]) {
      [encoded addObject:@[@"s", obj]];
    } else if ([obj isKindOfClass:NSURL.class]) {
      [encoded addObject:@[@"u", ((NSURL*)obj).absoluteString ?: @""]];
    } else if ([obj isKindOfClass:NSImage.class]) {
      NSData* tiff = ((NSImage*)obj).TIFFRepresentation;
      if (tiff) [encoded addObject:@[@"i", [tiff base64EncodedStringWithOptions:0]]];
    }
  }
  call.ReturnJson(EncodeJSON(encoded));
}

}  // namespace nacre_bridge

@interface NacrePasteboardBridgeRegistration : NSObject
@end
@implementation NacrePasteboardBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "NSPasteboard",
      {
          {"name", Pasteboard_name_Get, nullptr, nullptr},
          {"types", Pasteboard_types_Get, nullptr, nullptr},
      },
      {
          {"availableTypeFromArray", Pasteboard_availableTypeFromArray, nullptr},
          {"stringForType", Pasteboard_stringForType, nullptr},
          {"setString", Pasteboard_setString, nullptr},
          {"dataForType", Pasteboard_dataForType, nullptr},
          {"setData", Pasteboard_setData, nullptr},
          {"propertyListForType", Pasteboard_propertyListForType, nullptr},
          {"setPropertyList", Pasteboard_setPropertyList, nullptr},
          {"writeObjects", Pasteboard_writeObjects, nullptr},
          {"readObjectsForClasses", Pasteboard_readObjectsForClasses, nullptr},
      },
      {{"generalPasteboard", Pasteboard_Static_generalPasteboard_Get, nullptr, nullptr}},
      {
          {"pasteboardWithName", Pasteboard_Static_pasteboardWithName, nullptr},
          {"pasteboardWithUniqueName", Pasteboard_Static_pasteboardWithUniqueName, nullptr},
      });
}
@end
