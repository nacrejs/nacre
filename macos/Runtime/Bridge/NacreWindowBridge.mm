// Handwritten constructor, methods, and delegate trampoline for NSWindow on macOS.
#import "NacreBridge.h"
#import <objc/runtime.h>

@interface NacreWindowDelegateProxy : NSObject <NSWindowDelegate>
@property(nonatomic, strong) NSMutableSet<NSString*>* types;
@end

@implementation NacreWindowDelegateProxy

- (void)emit:(NSString*)type window:(NSWindow*)window {
  if (![self.types containsObject:type] || window == nil) return;
  nacre_bridge::NacreEmitEvent(window, "NSWindow", type);
}

- (BOOL)windowShouldClose:(NSWindow*)sender {
  if (![self.types containsObject:@"windowshouldclose"]) return YES;
  return !nacre_bridge::NacreEmitEventSync(sender, "NSWindow", @"windowshouldclose", nil, nullptr);
}

- (void)windowWillClose:(NSNotification*)note {
  [self emit:@"windowwillclose" window:note.object];
}

- (void)windowDidResize:(NSNotification*)note {
  [self emit:@"windowdidresize" window:note.object];
}

- (void)windowDidMove:(NSNotification*)note {
  [self emit:@"windowdidmove" window:note.object];
}

- (void)windowDidBecomeKey:(NSNotification*)note {
  [self emit:@"windowdidbecomekey" window:note.object];
}

- (void)windowDidResignKey:(NSNotification*)note {
  [self emit:@"windowdidresignkey" window:note.object];
}

- (void)windowWillMiniaturize:(NSNotification*)note {
  [self emit:@"windowwillminiaturize" window:note.object];
}

- (void)windowDidMiniaturize:(NSNotification*)note {
  [self emit:@"windowdidminiaturize" window:note.object];
}

- (void)windowDidDeminiaturize:(NSNotification*)note {
  [self emit:@"windowdiddeminiaturize" window:note.object];
}

- (void)windowWillEnterFullScreen:(NSNotification*)note {
  [self emit:@"windowwillenterfullscreen" window:note.object];
}

- (void)windowDidEnterFullScreen:(NSNotification*)note {
  [self emit:@"windowdidenterfullscreen" window:note.object];
}

- (void)windowWillExitFullScreen:(NSNotification*)note {
  [self emit:@"windowwillexitfullscreen" window:note.object];
}

- (void)windowDidExitFullScreen:(NSNotification*)note {
  [self emit:@"windowdidexitfullscreen" window:note.object];
}

- (void)windowDidChangeBackingProperties:(NSNotification*)note {
  [self emit:@"windowdidchangebackingproperties" window:note.object];
}

@end

static const void* kNacreWindowDelegateKey = &kNacreWindowDelegateKey;

namespace nacre_bridge {

static NSDictionary<NSString*, NSNumber*>* StyleMaskTable(void) {
  static NSDictionary<NSString*, NSNumber*>* table;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    table = @{
      @"borderless": @(NSWindowStyleMaskBorderless),
      @"titled": @(NSWindowStyleMaskTitled),
      @"closable": @(NSWindowStyleMaskClosable),
      @"miniaturizable": @(NSWindowStyleMaskMiniaturizable),
      @"resizable": @(NSWindowStyleMaskResizable),
      @"unifiedTitleAndToolbar": @(NSWindowStyleMaskUnifiedTitleAndToolbar),
      @"fullScreen": @(NSWindowStyleMaskFullScreen),
      @"fullSizeContentView": @(NSWindowStyleMaskFullSizeContentView),
      @"utilityWindow": @(NSWindowStyleMaskUtilityWindow),
      @"docModalWindow": @(NSWindowStyleMaskDocModalWindow),
      @"nonactivatingPanel": @(NSWindowStyleMaskNonactivatingPanel),
      @"hudWindow": @(NSWindowStyleMaskHUDWindow),
    };
  });
  return table;
}

bool WindowStyleMaskFromNames(const std::vector<std::string>& names,
                              NSWindowStyleMask* out, std::string* bad) {
  NSWindowStyleMask mask = 0;
  NSDictionary<NSString*, NSNumber*>* table = StyleMaskTable();
  for (const std::string& n : names) {
    NSNumber* bit = table[@(n.c_str())];
    if (bit == nil) {
      if (bad) *bad = n;
      return false;
    }
    mask |= (NSWindowStyleMask)[bit unsignedIntegerValue];
  }
  *out = mask;
  return true;
}

static bool BackingStoreFromName(const std::string& name, NSBackingStoreType* out) {
  if (name == "buffered") { *out = NSBackingStoreBuffered; return true; }
  if (name == "retained") { *out = NSBackingStoreRetained; return true; }
  if (name == "nonretained") { *out = NSBackingStoreNonretained; return true; }
  return false;
}

void NacreWindow_Ctor(nacre::NativeCall& call, void*) {
  if (call.ArgCount() < 2 || call.IsNullOrUndefined(0) || call.IsNullOrUndefined(1)) {
    call.ThrowTypeError("new NSWindow requires (contentRect, { styleMask, backing, defer })");
    return;
  }
  nacre::JsValue rObj = call.Arg(0);
  if (!call.IsObjectValue(rObj)) {
    call.ThrowTypeError("NSWindow contentRect must be a CGRect");
    return;
  }
  double x = 0, y = 0, w = 0, h = 0;
  if (!call.ReadDoubleField(rObj, "x", "contentRect.x", &x)) return;
  if (!call.ReadDoubleField(rObj, "y", "contentRect.y", &y)) return;
  if (!call.ReadDoubleField(rObj, "width", "contentRect.width", &w)) return;
  if (!call.ReadDoubleField(rObj, "height", "contentRect.height", &h)) return;

  nacre::JsValue opts = call.Arg(1);
  if (!call.HasField(1, "styleMask") || !call.HasField(1, "backing") || !call.HasField(1, "defer")) {
    call.ThrowTypeError("new NSWindow options require { styleMask, backing, defer }");
    return;
  }
  std::vector<std::string> styleNames;
  if (!call.ReadStringArrayField(opts, "styleMask", "styleMask", &styleNames)) return;
  NSWindowStyleMask styleMask = 0;
  std::string badStyle;
  if (!WindowStyleMaskFromNames(styleNames, &styleMask, &badStyle)) {
    call.ThrowTypeError("unknown NSWindowStyleMask '" + badStyle + "'");
    return;
  }
  std::string backingName;
  if (!call.ReadStringField(opts, "backing", &backingName)) return;
  NSBackingStoreType backing = NSBackingStoreBuffered;
  if (!BackingStoreFromName(backingName, &backing)) {
    call.ThrowTypeError("unknown NSBackingStoreType '" + backingName + "'; expected buffered, retained, or nonretained");
    return;
  }
  nacre::JsValue deferVal = call.Field(opts, "defer");
  if (!call.IsBoolValue(deferVal)) {
    call.ThrowTypeError("defer must be a boolean");
    return;
  }
  bool defer = false;
  call.ReadBoolField(opts, "defer", false, &defer);

  NSWindow* win = [[NSWindow alloc] initWithContentRect:CGRectMake(x, y, w, h)
                                              styleMask:styleMask
                                                backing:backing
                                                  defer:defer ? YES : NO];
  // AppKit defaults releasedWhenClosed to YES for programmatically allocated windows, which causes
  // an extra release on -close under ARC/CFRetain. Keep it NO so JS/runtime ownership stays sound.
  win.releasedWhenClosed = NO;
  call.BindSelf({NacreKeep(win), "NSWindow"});
}

static void Window_setFrame(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "setFrame");
  if (!raw) return;
  NSWindow* win = (__bridge NSWindow*)raw;
  nacre::JsValue rObj = call.Arg(0);
  if (!call.IsObjectValue(rObj)) {
    call.ThrowTypeError("setFrame rect must be a CGRect");
    return;
  }
  double x = 0, y = 0, w = 0, h = 0;
  if (!call.ReadDoubleField(rObj, "x", "frameRect.x", &x)) return;
  if (!call.ReadDoubleField(rObj, "y", "frameRect.y", &y)) return;
  if (!call.ReadDoubleField(rObj, "width", "frameRect.width", &w)) return;
  if (!call.ReadDoubleField(rObj, "height", "frameRect.height", &h)) return;
  if (!call.HasField(1, "display")) {
    call.ThrowTypeError("setFrame needs { display }");
    return;
  }
  bool display = false;
  if (!call.ReadBoolField(call.Arg(1), "display", false, &display)) return;
  [win setFrame:CGRectMake(x, y, w, h) display:display ? YES : NO];
  call.ReturnUndefined();
}

static void RootWindowOnApp(nacre::NativeCall& call, bool own) {
  nacre::JsValue appVal =
      call.WrapObject({NacreKeep(NSApplication.sharedApplication), "NSApplication"});
  if (own) call.OwnOneOn(appVal, "windows", call.Self());
  else call.DisownOn(appVal, "windows", call.Self());
}

#define NACRE_WINDOW_SENDER_METHOD(MethodName, WindowRootMode)                  \
  static void Window_##MethodName(nacre::NativeCall& call, void*) {             \
    auto* raw = RequireBridgeSelf(call, #MethodName);                           \
    if (!raw) return;                                                           \
    NSWindow* win = (__bridge NSWindow*)raw;                                    \
    void* senderPtr = nullptr;                                                  \
    if (call.ArgCount() > 0 && !call.IsNullOrUndefined(0)) {                    \
      if (!call.AsNative(0, "NSObject", true, #MethodName, &senderPtr)) return; \
    }                                                                           \
    [win MethodName:(__bridge id)senderPtr];                                    \
    if ((WindowRootMode) > 0) RootWindowOnApp(call, true);                      \
    else if ((WindowRootMode) < 0 && !win.isVisible) RootWindowOnApp(call, false); \
    call.ReturnUndefined();                                                     \
  }

NACRE_WINDOW_SENDER_METHOD(makeKeyAndOrderFront, 1)
NACRE_WINDOW_SENDER_METHOD(orderFront, 1)
NACRE_WINDOW_SENDER_METHOD(orderOut, -1)
NACRE_WINDOW_SENDER_METHOD(miniaturize, 0)
NACRE_WINDOW_SENDER_METHOD(deminiaturize, 0)
NACRE_WINDOW_SENDER_METHOD(zoom, 0)
NACRE_WINDOW_SENDER_METHOD(toggleFullScreen, 0)
NACRE_WINDOW_SENDER_METHOD(performClose, -1)

static void Window_close(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "close");
  if (!raw) return;
  NSWindow* win = (__bridge NSWindow*)raw;
  [win close];
  RootWindowOnApp(call, false);
  call.ReturnUndefined();
}

static NacreSubscribed WindowSubscribe(id object, NSString* type, BOOL on, std::string* error) {
  (void)error;
  if (![object isKindOfClass:NSWindow.class]) return NacreSubscribed::NotMine;
  static NSSet<NSString*>* names;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    names = [NSSet setWithArray:@[
      @"windowdidresize", @"windowdidmove", @"windowdidbecomekey",
      @"windowdidresignkey", @"windowwillminiaturize", @"windowdidminiaturize",
      @"windowdiddeminiaturize", @"windowwillenterfullscreen", @"windowdidenterfullscreen",
      @"windowwillexitfullscreen", @"windowdidexitfullscreen",
      @"windowdidchangebackingproperties", @"windowwillclose", @"windowshouldclose",
    ]];
  });
  if (![names containsObject:type]) return NacreSubscribed::UnknownEvent;

  NSWindow* win = (NSWindow*)object;
  NacreWindowDelegateProxy* proxy = objc_getAssociatedObject(win, kNacreWindowDelegateKey);
  if (on) {
    if (proxy == nil) {
      proxy = [NacreWindowDelegateProxy new];
      proxy.types = [NSMutableSet set];
      objc_setAssociatedObject(win, kNacreWindowDelegateKey, proxy,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
      NacreAddDelegatePart(win, proxy);
    }
    [proxy.types addObject:type];
  } else if (proxy != nil) {
    [proxy.types removeObject:type];
    if (proxy.types.count == 0) {
      NacreRemoveDelegatePart(win, proxy);
      objc_setAssociatedObject(win, kNacreWindowDelegateKey, nil,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
  }
  return NacreSubscribed::Handled;
}

const char* ResponderClassName(NSResponder* responder) {
  if ([responder isKindOfClass:NSPanel.class]) return "NSPanel";
  if ([responder isKindOfClass:NSWindow.class]) return "NSWindow";
  if ([responder isKindOfClass:NSStatusBarButton.class]) return "NSStatusBarButton";
  if ([responder isKindOfClass:NSButton.class]) return "NSButton";
  if ([responder isKindOfClass:NSTextField.class]) return "NSTextField";
  if ([responder isKindOfClass:NSImageView.class]) return "NSImageView";
  if ([responder isKindOfClass:NSControl.class]) return "NSControl";
  if ([responder isKindOfClass:NSTextView.class]) return "NSTextView";
  if ([responder isKindOfClass:NSText.class]) return "NSText";
  if ([responder isKindOfClass:NSVisualEffectView.class]) return "NSVisualEffectView";
  if ([responder isKindOfClass:NSStackView.class]) return "NSStackView";
  if ([responder isKindOfClass:NSScrollView.class]) return "NSScrollView";
  if ([responder isKindOfClass:NSClipView.class]) return "NSClipView";
  if ([responder isKindOfClass:NSSplitView.class]) return "NSSplitView";
  if ([responder isKindOfClass:NSOutlineView.class]) return "NSOutlineView";
  if ([responder isKindOfClass:NSTableView.class]) return "NSTableView";
  if ([responder isKindOfClass:NSTableRowView.class]) return "NSTableRowView";
  Class wkCls = NSClassFromString(@"WKWebView");
  if (wkCls != Nil && [responder isKindOfClass:wkCls]) return "WKWebView";
  if ([responder isKindOfClass:NSView.class]) return "NSView";
  return "NSResponder";
}

void NacrePanel_Ctor(nacre::NativeCall& call, void*) {
  if (call.ArgCount() < 2 || call.IsNullOrUndefined(0) || call.IsNullOrUndefined(1)) {
    call.ThrowTypeError("new NSPanel requires (contentRect, { styleMask, backing, defer })");
    return;
  }
  nacre::JsValue rObj = call.Arg(0);
  if (!call.IsObjectValue(rObj)) {
    call.ThrowTypeError("NSPanel contentRect must be a CGRect");
    return;
  }
  double x = 0, y = 0, w = 0, h = 0;
  if (!call.ReadDoubleField(rObj, "x", "contentRect.x", &x)) return;
  if (!call.ReadDoubleField(rObj, "y", "contentRect.y", &y)) return;
  if (!call.ReadDoubleField(rObj, "width", "contentRect.width", &w)) return;
  if (!call.ReadDoubleField(rObj, "height", "contentRect.height", &h)) return;

  nacre::JsValue opts = call.Arg(1);
  if (!call.HasField(1, "styleMask") || !call.HasField(1, "backing") || !call.HasField(1, "defer")) {
    call.ThrowTypeError("new NSPanel options require { styleMask, backing, defer }");
    return;
  }
  std::vector<std::string> styleNames;
  if (!call.ReadStringArrayField(opts, "styleMask", "styleMask", &styleNames)) return;
  NSWindowStyleMask styleMask = 0;
  std::string badStyle;
  if (!WindowStyleMaskFromNames(styleNames, &styleMask, &badStyle)) {
    call.ThrowTypeError("unknown NSWindowStyleMask '" + badStyle + "'");
    return;
  }
  std::string backingName;
  if (!call.ReadStringField(opts, "backing", &backingName)) return;
  NSBackingStoreType backing = NSBackingStoreBuffered;
  if (!BackingStoreFromName(backingName, &backing)) {
    call.ThrowTypeError("unknown NSBackingStoreType '" + backingName + "'; expected buffered, retained, or nonretained");
    return;
  }
  nacre::JsValue deferVal = call.Field(opts, "defer");
  if (!call.IsBoolValue(deferVal)) {
    call.ThrowTypeError("defer must be a boolean");
    return;
  }
  bool defer = false;
  call.ReadBoolField(opts, "defer", false, &defer);

  NSPanel* panel = [[NSPanel alloc] initWithContentRect:CGRectMake(x, y, w, h)
                                              styleMask:styleMask
                                                backing:backing
                                                  defer:defer ? YES : NO];
  panel.releasedWhenClosed = NO;
  call.BindSelf({NacreKeep(panel), "NSPanel"});
}

static const char* WindowClassName(NSWindow* w) {
  if ([w isKindOfClass:NSOpenPanel.class]) return "NSOpenPanel";
  if ([w isKindOfClass:NSSavePanel.class]) return "NSSavePanel";
  if ([w isKindOfClass:NSPanel.class]) return "NSPanel";
  return "NSWindow";
}

static NSString* WindowModalResponseName(NSModalResponse resp) {
  if (resp == NSModalResponseOK) return @"OK";
  if (resp == NSModalResponseCancel) return @"cancel";
  if (resp == NSModalResponseContinue) return @"continue";
  if (resp == NSModalResponseStop) return @"stop";
  if (resp == NSModalResponseAbort) return @"abort";
  return @"cancel";
}

static bool WindowModalResponseFromName(const std::string& name, NSModalResponse* out) {
  if (name == "OK") { *out = NSModalResponseOK; return true; }
  if (name == "cancel") { *out = NSModalResponseCancel; return true; }
  if (name == "continue") { *out = NSModalResponseContinue; return true; }
  if (name == "stop") { *out = NSModalResponseStop; return true; }
  if (name == "abort") { *out = NSModalResponseAbort; return true; }
  return false;
}

static void Window_sheets_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "sheets");
  if (!raw) return;
  NSArray<NSWindow*>* list = ((__bridge NSWindow*)raw).sheets;
  std::vector<nacre::NativeObjectRef> refs;
  refs.reserve(list.count);
  for (NSWindow* w in list) refs.push_back({NacreKeep(w), WindowClassName(w)});
  call.ReturnNativeArray(refs);
}

static void Window_attachedSheet_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "attachedSheet");
  if (!raw) return;
  NSWindow* w = ((__bridge NSWindow*)raw).attachedSheet;
  if (w == nil) call.ReturnNull();
  else call.ReturnNative({NacreKeep(w), WindowClassName(w)});
}

static void Window_sheetParent_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "sheetParent");
  if (!raw) return;
  NSWindow* w = ((__bridge NSWindow*)raw).sheetParent;
  if (w == nil) call.ReturnNull();
  else call.ReturnNative({NacreKeep(w), WindowClassName(w)});
}

static void Window_endSheet(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "endSheet");
  if (!raw) return;
  NSWindow* win = (__bridge NSWindow*)raw;
  void* sheetPtr = nullptr;
  if (!call.AsNative(0, "NSWindow", false, "endSheet", &sheetPtr)) return;
  NSWindow* sheet = (__bridge NSWindow*)sheetPtr;
  if (call.ArgCount() > 1 && !call.IsNullOrUndefined(1) && call.HasField(1, "returnCode")) {
    nacre::JsValue rv = call.Field(call.Arg(1), "returnCode");
    if (call.DescribeValue(rv) != "undefined") {
      std::string codeName;
      if (!call.ReadStringField(call.Arg(1), "returnCode", &codeName)) return;
      NSModalResponse code = NSModalResponseOK;
      if (!WindowModalResponseFromName(codeName, &code)) {
        call.ThrowTypeError("unknown NSModalResponse '" + codeName + "'");
        return;
      }
      [win endSheet:sheet returnCode:code];
      call.ReturnUndefined();
      return;
    }
  }
  [win endSheet:sheet];
  call.ReturnUndefined();
}

static NacreAsyncResult* WindowAsyncJSON(id value) {
  NacreAsyncResult* r = [NacreAsyncResult new];
  r.json = value;
  return r;
}

static NacreAsyncResult* WindowAsyncError(NSString* name, NSString* message) {
  NacreAsyncResult* r = [NacreAsyncResult new];
  r.isError = YES;
  r.errorName = name;
  r.errorMessage = message;
  return r;
}

static bool WindowCallAsync(id object, const std::string& name, const std::string& argsJSON,
                            const std::vector<void*>& argPtrs, NacreAsyncDone done) {
  (void)argsJSON;
  if (![object isKindOfClass:NSWindow.class] || name != "beginSheet") return false;
  id sheetObj = argPtrs.size() > 0 && argPtrs[0] != nullptr ? (__bridge id)argPtrs[0] : nil;
  if (![sheetObj isKindOfClass:NSWindow.class]) {
    done(WindowAsyncError(@"TypeError", @"beginSheet requires an NSWindow"));
    return true;
  }
  [(NSWindow*)object beginSheet:(NSWindow*)sheetObj
              completionHandler:^(NSModalResponse returnCode) {
    NSString* resp = WindowModalResponseName(returnCode);
    done(WindowAsyncJSON(resp));
  }];
  return true;
}

static void Window_firstResponder_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "firstResponder");
  if (!raw) return;
  NSWindow* win = (__bridge NSWindow*)raw;
  NSResponder* r = win.firstResponder;
  if (r == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnNative({NacreKeep(r), ResponderClassName(r)});
}

static void Window_makeFirstResponder(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "makeFirstResponder");
  if (!raw) return;
  NSWindow* win = (__bridge NSWindow*)raw;
  void* rPtr = nullptr;
  if (!call.AsNative(0, "NSResponder", true, "makeFirstResponder", &rPtr)) return;
  BOOL ok = [win makeFirstResponder:(__bridge NSResponder*)rPtr];
  call.ReturnBool(ok == YES);
}

static void Window_displayLink(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "displayLink");
  if (!raw) return;
  NSWindow* win = (__bridge NSWindow*)raw;
  CADisplayLink* link = NacreCreateDisplayLink(win);
  call.ReturnNative({NacreKeep(link), "CADisplayLink"});
}

static void Window_animator(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "animator");
  if (!raw) return;
  NSWindow* win = (__bridge NSWindow*)raw;
  call.ReturnNative({NacreKeep([win animator]), WindowClassName(win)});
}

}  // namespace nacre_bridge

@interface NacreWindowBridgeRegistration : NSObject
@end
@implementation NacreWindowBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "NSWindow",
      {
          {"firstResponder", Window_firstResponder_Get, nullptr, nullptr},
          {"sheets", Window_sheets_Get, nullptr, nullptr},
          {"attachedSheet", Window_attachedSheet_Get, nullptr, nullptr},
          {"sheetParent", Window_sheetParent_Get, nullptr, nullptr},
      },
      {
          {"makeFirstResponder", Window_makeFirstResponder, nullptr},
          {"endSheet", Window_endSheet, nullptr},
          {"displayLink", Window_displayLink, nullptr},
          {"animator", Window_animator, nullptr},
          {"setFrame", Window_setFrame, nullptr},
          {"makeKeyAndOrderFront", Window_makeKeyAndOrderFront, nullptr},
          {"orderFront", Window_orderFront, nullptr},
          {"orderOut", Window_orderOut, nullptr},
          {"miniaturize", Window_miniaturize, nullptr},
          {"deminiaturize", Window_deminiaturize, nullptr},
          {"zoom", Window_zoom, nullptr},
          {"toggleFullScreen", Window_toggleFullScreen, nullptr},
          {"performClose", Window_performClose, nullptr},
          {"close", Window_close, nullptr},
      });

  NacreDomain d;
  d.name = "window";
  d.classes = {NSWindow.class};
  d.subscribe = WindowSubscribe;
  d.callAsync = WindowCallAsync;
  NacreRegisterDomain(d);
}
@end
