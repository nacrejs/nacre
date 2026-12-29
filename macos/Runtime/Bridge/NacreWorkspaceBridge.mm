// Handwritten extensions and notification center bridge for NSWorkspace on macOS.
#import "NacreBridge.h"
#import <objc/runtime.h>

@interface NacreWorkspaceObserver : NSObject
@property(nonatomic, weak) NSWorkspace* workspace;
@property(nonatomic, strong) NSMutableDictionary<NSString*, id>* tokens;
@end

@implementation NacreWorkspaceObserver

- (void)dealloc {
  NSNotificationCenter* nc = self.workspace.notificationCenter;
  if (nc != nil) {
    for (id tok in self.tokens.allValues) [nc removeObserver:tok];
  }
}

@end

static const void* kNacreWorkspaceObserverKey = &kNacreWorkspaceObserverKey;

namespace nacre_bridge {

static void Workspace_Static_sharedWorkspace_Get(nacre::NativeCall& call, void*) {
  call.ReturnNative({NacreKeep(NSWorkspace.sharedWorkspace), "NSWorkspace"});
}

static NSURL* WorkspaceURLFromArg(nacre::NativeCall& call, nacre::JsValue v, const char* what,
                                  bool* ok) {
  *ok = true;
  if (call.IsStringValue(v)) {
    std::u16string u16;
    if (!call.AsUtf16Value(v, &u16)) { *ok = false; return nil; }
    return [NSURL URLWithString:NSStringFromUtf16(u16)];
  }
  if (call.IsObjectValue(v) && call.IsStringValue(call.Field(v, "href"))) {
    std::u16string u16;
    if (!call.AsUtf16Value(call.Field(v, "href"), &u16)) { *ok = false; return nil; }
    return [NSURL URLWithString:NSStringFromUtf16(u16)];
  }
  call.ThrowTypeError(std::string(what) + " must be a URL or string");
  *ok = false;
  return nil;
}

static void Workspace_openURL(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "openURL");
  if (!raw) return;
  bool ok = false;
  NSURL* u = WorkspaceURLFromArg(call, call.Arg(0), "url", &ok);
  if (!ok) return;
  if (u == nil) {
    call.ReturnBool(false);
    return;
  }
  BOOL res = [(__bridge NSWorkspace*)raw openURL:u];
  call.ReturnBool(res == YES);
}

static void Workspace_activateFileViewerSelectingURLs(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "activateFileViewerSelectingURLs");
  if (!raw) return;
  nacre::JsValue arr = call.Arg(0);
  if (!call.IsObjectValue(arr)) {
    call.ThrowTypeError("activateFileViewerSelectingURLs requires an array");
    return;
  }
  nacre::JsValue lenVal = call.Field(arr, "length");
  if (!call.IsNumberValue(lenVal)) {
    call.ThrowTypeError("activateFileViewerSelectingURLs requires an array");
    return;
  }
  double lenD = 0;
  if (!call.AsDoubleValue(lenVal, "urls.length", &lenD)) return;
  NSMutableArray<NSURL*>* urls = [NSMutableArray arrayWithCapacity:static_cast<NSUInteger>(lenD)];
  for (size_t i = 0; i < static_cast<size_t>(lenD); i++) {
    char buf[32];
    snprintf(buf, sizeof(buf), "%zu", i);
    bool ok = false;
    NSURL* u = WorkspaceURLFromArg(call, call.Field(arr, buf), "url", &ok);
    if (!ok) return;
    if (u != nil) [urls addObject:u];
  }
  [(__bridge NSWorkspace*)raw activateFileViewerSelectingURLs:urls];
  call.ReturnUndefined();
}

static void Workspace_iconForFile(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "iconForFile");
  if (!raw) return;
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  NSImage* img = [(__bridge NSWorkspace*)raw iconForFile:NSStringFromUtf16(u16)];
  call.ReturnNative({NacreKeep(img), "NSImage"});
}

static void Workspace_URLForApplicationWithBundleIdentifier(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "URLForApplicationWithBundleIdentifier");
  if (!raw) return;
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  NSURL* u = [(__bridge NSWorkspace*)raw URLForApplicationWithBundleIdentifier:NSStringFromUtf16(u16)];
  if (u == nil || u.absoluteString == nil) call.ReturnNull();
  else call.ReturnUtf16(Utf16FromNSString(u.absoluteString));
}

static void Workspace_URLForApplicationToOpenURL(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "URLForApplicationToOpenURL");
  if (!raw) return;
  bool ok = false;
  NSURL* target = WorkspaceURLFromArg(call, call.Arg(0), "url", &ok);
  if (!ok) return;
  if (target == nil) {
    call.ReturnNull();
    return;
  }
  NSURL* u = [(__bridge NSWorkspace*)raw URLForApplicationToOpenURL:target];
  if (u == nil || u.absoluteString == nil) call.ReturnNull();
  else call.ReturnUtf16(Utf16FromNSString(u.absoluteString));
}

static NSDictionary<NSString*, NSNotificationName>* WorkspaceEventTable(void) {
  static NSDictionary<NSString*, NSNotificationName>* table;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    table = @{
      @"willsleep": NSWorkspaceWillSleepNotification,
      @"didwake": NSWorkspaceDidWakeNotification,
      @"screensdidsleep": NSWorkspaceScreensDidSleepNotification,
      @"screensdidwake": NSWorkspaceScreensDidWakeNotification,
      @"sessiondidbecomeactive": NSWorkspaceSessionDidBecomeActiveNotification,
      @"sessiondidresignactive": NSWorkspaceSessionDidResignActiveNotification,
      @"accessibilitydisplayoptionsdidchange":
          NSWorkspaceAccessibilityDisplayOptionsDidChangeNotification,
    };
  });
  return table;
}

static NacreSubscribed WorkspaceSubscribe(id object, NSString* type, BOOL on, std::string* error) {
  (void)error;
  if (![object isKindOfClass:NSWorkspace.class]) return NacreSubscribed::NotMine;
  NSNotificationName noteName = WorkspaceEventTable()[type];
  if (noteName == nil) return NacreSubscribed::UnknownEvent;

  NSWorkspace* ws = (NSWorkspace*)object;
  NacreWorkspaceObserver* obs = objc_getAssociatedObject(ws, kNacreWorkspaceObserverKey);
  if (on) {
    if (obs == nil) {
      obs = [NacreWorkspaceObserver new];
      obs.workspace = ws;
      obs.tokens = [NSMutableDictionary dictionary];
      objc_setAssociatedObject(ws, kNacreWorkspaceObserverKey, obs,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
    if (obs.tokens[type] == nil) {
      __weak NSWorkspace* weakWs = ws;
      NSString* evType = [type copy];
      id tok = [ws.notificationCenter addObserverForName:noteName
                                                  object:nil
                                                   queue:NSOperationQueue.mainQueue
                                              usingBlock:^(NSNotification* _) {
        NSWorkspace* strongWs = weakWs;
        if (strongWs != nil) nacre_bridge::NacreEmitEvent(strongWs, "NSWorkspace", evType);
      }];
      obs.tokens[type] = tok;
    }
  } else if (obs != nil) {
    id tok = obs.tokens[type];
    if (tok != nil) {
      [ws.notificationCenter removeObserver:tok];
      [obs.tokens removeObjectForKey:type];
    }
    if (obs.tokens.count == 0) {
      objc_setAssociatedObject(ws, kNacreWorkspaceObserverKey, nil,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
  }
  return NacreSubscribed::Handled;
}

}  // namespace nacre_bridge

@interface NacreWorkspaceBridgeRegistration : NSObject
@end
@implementation NacreWorkspaceBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "NSWorkspace", {},
      {
          {"openURL", Workspace_openURL, nullptr},
          {"activateFileViewerSelectingURLs", Workspace_activateFileViewerSelectingURLs, nullptr},
          {"iconForFile", Workspace_iconForFile, nullptr},
          {"URLForApplicationWithBundleIdentifier",
           Workspace_URLForApplicationWithBundleIdentifier, nullptr},
          {"URLForApplicationToOpenURL", Workspace_URLForApplicationToOpenURL, nullptr},
      },
      {{"sharedWorkspace", Workspace_Static_sharedWorkspace_Get, nullptr, nullptr}},
      {});

  NacreDomain d;
  d.name = "workspace";
  d.classes = {NSWorkspace.class};
  d.subscribe = WorkspaceSubscribe;
  NacreRegisterDomain(d);
}
@end
