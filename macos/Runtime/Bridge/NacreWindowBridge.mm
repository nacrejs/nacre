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

#define NACRE_WINDOW_SENDER_METHOD(MethodName)                                \
  static void Window_##MethodName(nacre::NativeCall& call, void*) {           \
    auto* raw = RequireBridgeSelf(call, #MethodName);                         \
    if (!raw) return;                                                         \
    NSWindow* win = (__bridge NSWindow*)raw;                                  \
    void* senderPtr = nullptr;                                                \
    if (call.ArgCount() > 0 && !call.IsNullOrUndefined(0)) {                  \
      if (!call.AsNative(0, "NSObject", true, #MethodName, &senderPtr)) return; \
    }                                                                         \
    [win MethodName:(__bridge id)senderPtr];                                  \
    call.ReturnUndefined();                                                   \
  }

NACRE_WINDOW_SENDER_METHOD(makeKeyAndOrderFront)
NACRE_WINDOW_SENDER_METHOD(orderFront)
NACRE_WINDOW_SENDER_METHOD(orderOut)
NACRE_WINDOW_SENDER_METHOD(miniaturize)
NACRE_WINDOW_SENDER_METHOD(deminiaturize)
NACRE_WINDOW_SENDER_METHOD(zoom)
NACRE_WINDOW_SENDER_METHOD(toggleFullScreen)
NACRE_WINDOW_SENDER_METHOD(performClose)

static NacreSubscribed WindowSubscribe(id object, NSString* type, BOOL on, std::string* error) {
  (void)error;
  if (![object isKindOfClass:NSWindow.class]) return NacreSubscribed::NotMine;
  static NSSet<NSString*>* names;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    names = [NSSet setWithArray:@[
      @"windowdidresize", @"windowdidmove", @"windowdidbecomekey",
      @"windowdidresignkey", @"windowwillclose", @"windowshouldclose",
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
  if ([responder isKindOfClass:NSWindow.class]) return "NSWindow";
  if ([responder isKindOfClass:NSButton.class]) return "NSButton";
  if ([responder isKindOfClass:NSTextField.class]) return "NSTextField";
  if ([responder isKindOfClass:NSImageView.class]) return "NSImageView";
  if ([responder isKindOfClass:NSControl.class]) return "NSControl";
  if ([responder isKindOfClass:NSTextView.class]) return "NSTextView";
  if ([responder isKindOfClass:NSText.class]) return "NSText";
  if ([responder isKindOfClass:NSStackView.class]) return "NSStackView";
  if ([responder isKindOfClass:NSScrollView.class]) return "NSScrollView";
  if ([responder isKindOfClass:NSClipView.class]) return "NSClipView";
  if ([responder isKindOfClass:NSView.class]) return "NSView";
  return "NSResponder";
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
      },
      {
          {"makeFirstResponder", Window_makeFirstResponder, nullptr},
          {"setFrame", Window_setFrame, nullptr},
          {"makeKeyAndOrderFront", Window_makeKeyAndOrderFront, nullptr},
          {"orderFront", Window_orderFront, nullptr},
          {"orderOut", Window_orderOut, nullptr},
          {"miniaturize", Window_miniaturize, nullptr},
          {"deminiaturize", Window_deminiaturize, nullptr},
          {"zoom", Window_zoom, nullptr},
          {"toggleFullScreen", Window_toggleFullScreen, nullptr},
          {"performClose", Window_performClose, nullptr},
      });

  NacreDomain d;
  d.name = "window";
  d.classes = {NSWindow.class};
  d.subscribe = WindowSubscribe;
  NacreRegisterDomain(d);
}
@end
