// NSApplication bridge and NSApplicationDelegate hooks for macOS.
#import "NacreBridge.h"
#import <objc/runtime.h>

namespace nacre_bridge {

static BOOL gTerminatesAfterLastWindowClosed = NO;

static NSString* ActivationPolicyName(NSApplicationActivationPolicy policy) {
  switch (policy) {
    case NSApplicationActivationPolicyRegular: return @"regular";
    case NSApplicationActivationPolicyAccessory: return @"accessory";
    case NSApplicationActivationPolicyProhibited: return @"prohibited";
  }
  return @"regular";
}

static bool ActivationPolicyFromName(const std::string& name, NSApplicationActivationPolicy* out) {
  if (name == "regular") { *out = NSApplicationActivationPolicyRegular; return true; }
  if (name == "accessory") { *out = NSApplicationActivationPolicyAccessory; return true; }
  if (name == "prohibited") { *out = NSApplicationActivationPolicyProhibited; return true; }
  return false;
}

static void App_Static_shared_Get(nacre::NativeCall& call, void*) {
  call.ReturnNative({NacreKeep(NSApplication.sharedApplication), "NSApplication"});
}

static void App_windows_Get(nacre::NativeCall& call, void*) {
  NSArray<NSWindow*>* wins = NSApplication.sharedApplication.windows;
  std::vector<nacre::NativeObjectRef> refs;
  refs.reserve(wins.count);
  for (NSWindow* w in wins) refs.push_back({NacreKeep(w), "NSWindow"});
  call.ReturnNativeArray(refs);
}

static void App_keyWindow_Get(nacre::NativeCall& call, void*) {
  call.ReturnNative({NacreKeep(NSApplication.sharedApplication.keyWindow), "NSWindow"});
}

static void App_mainWindow_Get(nacre::NativeCall& call, void*) {
  call.ReturnNative({NacreKeep(NSApplication.sharedApplication.mainWindow), "NSWindow"});
}

static void App_mainMenu_Get(nacre::NativeCall& call, void*) {
  call.ReturnOwnedNative("mainMenu", {NacreKeep(NSApplication.sharedApplication.mainMenu), "NSMenu"});
}

static void App_mainMenu_Set(nacre::NativeCall& call, void*) {
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "NSMenu", true, "mainMenu", &ptr)) return;
  NSApplication.sharedApplication.mainMenu = (__bridge NSMenu*)ptr;
  call.Own("mainMenu", call.Arg(0));
}

static void App_activationPolicy_Get(nacre::NativeCall& call, void*) {
  NSString* name = ActivationPolicyName(NSApplication.sharedApplication.activationPolicy);
  call.ReturnString(name.UTF8String);
}

static void App_activationPolicy_Set(nacre::NativeCall& call, void*) {
  std::string name;
  if (!call.AsString(0, &name)) return;
  NSApplicationActivationPolicy policy;
  if (!ActivationPolicyFromName(name, &policy)) {
    call.Warn("unknown NSApplicationActivationPolicy '" + name +
              "'; expected regular, accessory, or prohibited, ignored");
    return;
  }
  [NSApplication.sharedApplication setActivationPolicy:policy];
}

static void App_terminatesAfterLastWindowClosed_Get(nacre::NativeCall& call, void*) {
  call.ReturnBool(gTerminatesAfterLastWindowClosed == YES);
}

static void App_terminatesAfterLastWindowClosed_Set(nacre::NativeCall& call, void*) {
  if (call.ArgCount() < 1 || !call.IsBoolValue(call.Arg(0))) {
    call.ThrowTypeError("terminatesAfterLastWindowClosed must be a boolean");
    return;
  }
  bool val = false;
  if (!call.AsBool(0, &val)) return;
  gTerminatesAfterLastWindowClosed = val ? YES : NO;
}

static void App_activate(nacre::NativeCall& call, void*) {
  if (@available(macOS 14.0, *)) {
    [NSApplication.sharedApplication activate];
  } else {
    #pragma clang diagnostic push
    #pragma clang diagnostic ignored "-Wdeprecated-declarations"
    [NSApplication.sharedApplication activateIgnoringOtherApps:YES];
    #pragma clang diagnostic pop
  }
  call.ReturnUndefined();
}

static void App_hide(nacre::NativeCall& call, void*) {
  [NSApplication.sharedApplication hide:nil];
  call.ReturnUndefined();
}

static void App_unhide(nacre::NativeCall& call, void*) {
  [NSApplication.sharedApplication unhide:nil];
  call.ReturnUndefined();
}

static void App_terminate(nacre::NativeCall& call, void*) {
  [NSApplication.sharedApplication terminate:nil];
  call.ReturnUndefined();
}

static NSApplicationTerminateReply HookedShouldTerminate(id self, SEL _cmd, NSApplication* sender) {
  (void)self;
  (void)_cmd;
  BOOL prevented = NacreEmitEventSync(sender, "NSApplication", @"@shouldterminate", nil, nullptr);
  return prevented ? NSTerminateCancel : NSTerminateNow;
}

static BOOL HookedShouldTerminateAfterLastWindowClosed(id self, SEL _cmd, NSApplication* sender) {
  (void)self;
  (void)_cmd;
  (void)sender;
  return gTerminatesAfterLastWindowClosed;
}

static void HookedOpenURLs(id self, SEL _cmd, NSApplication* sender, NSArray<NSURL*>* urls) {
  (void)self;
  (void)_cmd;
  NSMutableArray<NSString*>* strs = [NSMutableArray arrayWithCapacity:urls.count];
  for (NSURL* u in urls) {
    if (u.absoluteString) [strs addObject:u.absoluteString];
  }
  NSDictionary* dict = @{
    @"url": strs.firstObject ?: @"",
    @"urls": strs,
  };
  NSData* data = [NSJSONSerialization dataWithJSONObject:dict options:0 error:nil];
  NSString* json = data ? [[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding] : @"{}";
  NacreEmitEventWithJSON(sender, "NSApplication", @"@openurls", json, nullptr);
}

static BOOL HookedShouldHandleReopen(id self, SEL _cmd, NSApplication* sender, BOOL hasVisibleWindows) {
  (void)self;
  (void)_cmd;
  NSString* json = hasVisibleWindows ? @"{\"hasVisibleWindows\":true}" : @"{\"hasVisibleWindows\":false}";
  BOOL prevented = NacreEmitEventSync(sender, "NSApplication", @"@reopen", json, nullptr);
  return prevented ? NO : YES;
}

void InstallAppDelegateHooks(id runtime) {
  (void)runtime;
  id<NSApplicationDelegate> delegate = NSApplication.sharedApplication.delegate;
  if (delegate == nil) return;
  Class cls = [delegate class];
  static NSMutableSet<Class>* patched;
  static dispatch_once_t once;
  dispatch_once(&once, ^{ patched = [NSMutableSet set]; });
  if ([patched containsObject:cls]) return;
  [patched addObject:cls];

  SEL selTerm = @selector(applicationShouldTerminate:);
  if (!class_getInstanceMethod(cls, selTerm)) {
    class_addMethod(cls, selTerm, (IMP)HookedShouldTerminate, "Q@:@");
  }
  SEL selLast = @selector(applicationShouldTerminateAfterLastWindowClosed:);
  if (!class_getInstanceMethod(cls, selLast)) {
    class_addMethod(cls, selLast, (IMP)HookedShouldTerminateAfterLastWindowClosed, "c@:@");
  }
  SEL selOpen = @selector(application:openURLs:);
  if (!class_getInstanceMethod(cls, selOpen)) {
    class_addMethod(cls, selOpen, (IMP)HookedOpenURLs, "v@:@@");
  }
  SEL selReopen = @selector(applicationShouldHandleReopen:hasVisibleWindows:);
  if (!class_getInstanceMethod(cls, selReopen)) {
    class_addMethod(cls, selReopen, (IMP)HookedShouldHandleReopen, "c@:@c");
  }
  // Re-assign delegate so AppKit re-caches respondsToSelector: flags.
  NSApplication.sharedApplication.delegate = nil;
  NSApplication.sharedApplication.delegate = delegate;
}

}  // namespace nacre_bridge

@interface NacreAppBridgeRegistration : NSObject
@end
@implementation NacreAppBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  nacre::NativeClassDef d;
  d.name = "NSApplication";
  d.super_name = "NSResponder";
  d.constructable = false;
  d.unconstructable_hint = "is a singleton";
  d.static_properties = {
      {"sharedApplication", App_Static_shared_Get, nullptr, nullptr},
  };
  d.properties = {
      {"windows", App_windows_Get, nullptr, nullptr},
      {"keyWindow", App_keyWindow_Get, nullptr, nullptr},
      {"mainWindow", App_mainWindow_Get, nullptr, nullptr},
      {"mainMenu", App_mainMenu_Get, App_mainMenu_Set, nullptr},
      {"activationPolicy", App_activationPolicy_Get, App_activationPolicy_Set, nullptr},
      {"terminatesAfterLastWindowClosed", App_terminatesAfterLastWindowClosed_Get,
       App_terminatesAfterLastWindowClosed_Set, nullptr},
  };
  d.methods = {
      {"activate", App_activate, nullptr},
      {"hide", App_hide, nullptr},
      {"unhide", App_unhide, nullptr},
      {"terminate", App_terminate, nullptr},
  };
  NacreRegisterNativeClass(std::move(d));
}
@end
