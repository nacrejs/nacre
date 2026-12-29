// Handwritten bridges for UTType, NSSavePanel, and NSOpenPanel on macOS.
#import "NacreBridge.h"
#import <UniformTypeIdentifiers/UniformTypeIdentifiers.h>

namespace nacre_bridge {

static NSString* ModalResponseName(NSModalResponse resp) {
  if (resp == NSModalResponseOK) return @"OK";
  if (resp == NSModalResponseCancel) return @"cancel";
  if (resp == NSModalResponseContinue) return @"continue";
  if (resp == NSModalResponseStop) return @"stop";
  if (resp == NSModalResponseAbort) return @"abort";
  return @"cancel";
}

static NSURL* URLFromArg(nacre::NativeCall& call, nacre::JsValue v, bool allowNull,
                         const char* what, bool* ok) {
  *ok = true;
  if (call.DescribeValue(v) == "null" || call.DescribeValue(v) == "undefined") {
    if (!allowNull) {
      call.ThrowTypeError(std::string(what) + " must be a URL or string");
      *ok = false;
    }
    return nil;
  }
  std::string raw;
  if (call.IsStringValue(v)) {
    std::u16string u16;
    if (!call.AsUtf16Value(v, &u16)) { *ok = false; return nil; }
    NSURL* u = [NSURL URLWithString:NSStringFromUtf16(u16)];
    if (u == nil) {
      call.ThrowTypeError(std::string(what) + " is not a valid URL");
      *ok = false;
    }
    return u;
  }
  if (call.IsObjectValue(v) && call.IsStringValue(call.Field(v, "href"))) {
    std::u16string u16;
    if (!call.AsUtf16Value(call.Field(v, "href"), &u16)) { *ok = false; return nil; }
    NSURL* u = [NSURL URLWithString:NSStringFromUtf16(u16)];
    if (u == nil) {
      call.ThrowTypeError(std::string(what) + " is not a valid URL");
      *ok = false;
    }
    return u;
  }
  call.ThrowTypeError(std::string(what) + " must be a URL or string");
  *ok = false;
  return nil;
}

static void UTType_Static_typeWithIdentifier(nacre::NativeCall& call, void*) {
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  UTType* t = [UTType typeWithIdentifier:NSStringFromUtf16(u16)];
  if (t == nil) call.ReturnNull();
  else call.ReturnNative({NacreKeep(t), "UTType"});
}

static void UTType_Static_typeWithFilenameExtension(nacre::NativeCall& call, void*) {
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  UTType* t = [UTType typeWithFilenameExtension:NSStringFromUtf16(u16)];
  if (t == nil) call.ReturnNull();
  else call.ReturnNative({NacreKeep(t), "UTType"});
}

static void SavePanel_Static_savePanel(nacre::NativeCall& call, void*) {
  call.ReturnNative({NacreKeep([NSSavePanel savePanel]), "NSSavePanel"});
}

static void OpenPanel_Static_openPanel(nacre::NativeCall& call, void*) {
  call.ReturnNative({NacreKeep([NSOpenPanel openPanel]), "NSOpenPanel"});
}

static void SavePanel_URL_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "URL");
  if (!raw) return;
  NSURL* u = ((__bridge NSSavePanel*)raw).URL;
  if (u == nil || u.absoluteString == nil) call.ReturnNull();
  else call.ReturnUtf16(Utf16FromNSString(u.absoluteString));
}

static void SavePanel_directoryURL_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "directoryURL");
  if (!raw) return;
  NSURL* u = ((__bridge NSSavePanel*)raw).directoryURL;
  if (u == nil || u.absoluteString == nil) call.ReturnNull();
  else call.ReturnUtf16(Utf16FromNSString(u.absoluteString));
}

static void SavePanel_directoryURL_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "directoryURL");
  if (!raw) return;
  bool ok = false;
  NSURL* u = URLFromArg(call, call.Arg(0), true, "directoryURL", &ok);
  if (!ok) return;
  ((__bridge NSSavePanel*)raw).directoryURL = u;
}

static void SavePanel_allowedContentTypes_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "allowedContentTypes");
  if (!raw) return;
  NSArray<UTType*>* list = ((__bridge NSSavePanel*)raw).allowedContentTypes;
  std::vector<nacre::NativeObjectRef> refs;
  refs.reserve(list.count);
  for (UTType* t in list) refs.push_back({NacreKeep(t), "UTType"});
  call.ReturnNativeArray(refs);
}

static void SavePanel_allowedContentTypes_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "allowedContentTypes");
  if (!raw) return;
  nacre::JsValue arr = call.Arg(0);
  if (!call.IsObjectValue(arr)) {
    call.ThrowTypeError("allowedContentTypes must be an array of UTType");
    return;
  }
  nacre::JsValue lenVal = call.Field(arr, "length");
  if (!call.IsNumberValue(lenVal)) {
    call.ThrowTypeError("allowedContentTypes must be an array of UTType");
    return;
  }
  double lenD = 0;
  if (!call.AsDoubleValue(lenVal, "allowedContentTypes.length", &lenD)) return;
  NSMutableArray<UTType*>* list = [NSMutableArray arrayWithCapacity:static_cast<NSUInteger>(lenD)];
  for (size_t i = 0; i < static_cast<size_t>(lenD); i++) {
    char buf[32];
    snprintf(buf, sizeof(buf), "%zu", i);
    void* ptr = nullptr;
    if (!call.AsNativeValue(call.Field(arr, buf), "UTType", false, "allowedContentTypes item", &ptr)) {
      return;
    }
    [list addObject:(__bridge UTType*)ptr];
  }
  ((__bridge NSSavePanel*)raw).allowedContentTypes = list;
}

static void SavePanel_ok(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "ok");
  if (!raw) return;
  void* senderPtr = nullptr;
  if (call.ArgCount() > 0 && !call.IsNullOrUndefined(0)) {
    if (!call.AsNative(0, "NSObject", true, "ok", &senderPtr)) return;
  }
  [(__bridge NSSavePanel*)raw ok:(__bridge id)senderPtr];
  call.ReturnUndefined();
}

static void SavePanel_cancel(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "cancel");
  if (!raw) return;
  void* senderPtr = nullptr;
  if (call.ArgCount() > 0 && !call.IsNullOrUndefined(0)) {
    if (!call.AsNative(0, "NSObject", true, "cancel", &senderPtr)) return;
  }
  [(__bridge NSSavePanel*)raw cancel:(__bridge id)senderPtr];
  call.ReturnUndefined();
}

static void OpenPanel_URLs_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "URLs");
  if (!raw) return;
  NSArray<NSURL*>* urls = ((__bridge NSOpenPanel*)raw).URLs;
  std::vector<std::string> out;
  out.reserve(urls.count);
  for (NSURL* u in urls) {
    if (u.absoluteString) out.push_back(u.absoluteString.UTF8String);
  }
  call.ReturnStringArray(out);
}

static NacreAsyncResult* PanelsAsyncJSON(id value) {
  NacreAsyncResult* r = [NacreAsyncResult new];
  r.json = value;
  return r;
}

static NacreAsyncResult* PanelsAsyncError(NSString* name, NSString* message) {
  NacreAsyncResult* r = [NacreAsyncResult new];
  r.isError = YES;
  r.errorName = name;
  r.errorMessage = message;
  return r;
}

static bool PanelsCallAsync(id object, const std::string& name, const std::string& argsJSON,
                            const std::vector<void*>& argPtrs, NacreAsyncDone done) {
  (void)argsJSON;
  if (![object isKindOfClass:NSSavePanel.class]) return false;
  NSSavePanel* panel = (NSSavePanel*)object;
  if (name == "beginWithCompletionHandler") {
    [panel beginWithCompletionHandler:^(NSModalResponse result) {
      NSString* resp = ModalResponseName(result);
      done(PanelsAsyncJSON(resp));
    }];
    return true;
  }
  if (name == "beginSheetModalForWindow") {
    id winObj = argPtrs.size() > 0 && argPtrs[0] != nullptr ? (__bridge id)argPtrs[0] : nil;
    if (![winObj isKindOfClass:NSWindow.class]) {
      done(PanelsAsyncError(@"TypeError", @"beginSheetModalForWindow requires an NSWindow"));
      return true;
    }
    [panel beginSheetModalForWindow:(NSWindow*)winObj
                  completionHandler:^(NSModalResponse result) {
      NSString* resp = ModalResponseName(result);
      done(PanelsAsyncJSON(resp));
    }];
    return true;
  }
  return false;
}

}  // namespace nacre_bridge

@interface NacrePanelsBridgeRegistration : NSObject
@end
@implementation NacrePanelsBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "UTType", {}, {}, {},
      {
          {"typeWithIdentifier", UTType_Static_typeWithIdentifier, nullptr},
          {"typeWithFilenameExtension", UTType_Static_typeWithFilenameExtension, nullptr},
      });

  NacreExtendNativeClass(
      "NSSavePanel",
      {
          {"URL", SavePanel_URL_Get, nullptr, nullptr},
          {"directoryURL", SavePanel_directoryURL_Get, SavePanel_directoryURL_Set, nullptr},
          {"allowedContentTypes", SavePanel_allowedContentTypes_Get,
           SavePanel_allowedContentTypes_Set, nullptr},
      },
      {
          {"ok", SavePanel_ok, nullptr},
          {"cancel", SavePanel_cancel, nullptr},
      },
      {},
      {{"savePanel", SavePanel_Static_savePanel, nullptr}});

  NacreExtendNativeClass(
      "NSOpenPanel",
      {{"URLs", OpenPanel_URLs_Get, nullptr, nullptr}},
      {}, {},
      {{"openPanel", OpenPanel_Static_openPanel, nullptr}});

  NacreDomain d;
  d.name = "panels";
  d.classes = {NSSavePanel.class};
  d.callAsync = PanelsCallAsync;
  NacreRegisterDomain(d);
}
@end
