// Remote notifications: application.remoteNotifications (@nacrejs/push).
//
// Registering with Apple, getting the device token, and silent pushes (waking the app in the
// background to fetch data). Visible notifications (banners, sounds) arriving and being tapped
// are dispatched by @nacrejs/user-notifications' notification center, remote and local alike;
// this package doesn't handle them.
//
// The system hands these three things to **the app delegate** (UIApplicationDelegate), not the
// notification center:
//   application:didRegisterForRemoteNotificationsWithDeviceToken:     got the token
//   application:didFailToRegisterForRemoteNotificationsWithError:     registration failed
//   application:didReceiveRemoteNotification:fetchCompletionHandler:  silent push
//
// The app delegate is a class in the host shell, which is designed never to need changes. So,
// following how openurl adds methods to the scene delegate (NacreOpenURL.mm), this package adds
// these three methods to that class at runtime: ones it doesn't implement are added, and ones it
// does are wrapped, calling the original first and then forwarding to JS.
//
// The moment to add them is -[UIApplication setDelegate:]: UIKit notes which methods the delegate
// answers at the moment the delegate is set, and may not ask about methods added later. So +load
// swizzles setDelegate: and patches the delegate's class before the original implementation runs.
// +load runs before main(), when the delegate isn't set yet.
//
// This is a capability package compiled into a separate framework, using only the header meant
// for capability packages (NacreExtension.h).
#import <Nacre/NacreExtension.h>

#import <Foundation/Foundation.h>
#import <UIKit/UIKit.h>
#import <objc/runtime.h>

namespace {

const char* const kClass = "RemoteNotifications";

NSString* HexFromData(NSData* data) {
  const unsigned char* bytes = (const unsigned char*)data.bytes;
  NSMutableString* hex = [NSMutableString stringWithCapacity:data.length * 2];
  for (NSUInteger i = 0; i < data.length; i++) [hex appendFormat:@"%02x", bytes[i]];
  return hex;
}

NacreAsyncResult* Failure(NSString* name, NSString* message) {
  NacreAsyncResult* r = [NacreAsyncResult new];
  r.isError = YES;
  r.errorName = name;
  r.errorMessage = message;
  return r;
}

}  // namespace

// The native object wrapped by application.remoteNotifications. An app-level singleton, used only
// on the main thread
@interface NacrePushHub : NSObject
+ (instancetype)shared;
@property(nonatomic, copy, nullable) NSString* token;
// Those waiting for the result of register()
@property(nonatomic, strong) NSMutableArray<NacreAsyncDone>* pending;
// Events the JS side subscribes to
@property(nonatomic) BOOL wantsTokenChange;
@property(nonatomic) BOOL wantsPush;
// Silent pushes: number -> the completion handler the system gave. Called once all waitUntil
// promises on the JS side have settled
@property(nonatomic, strong) NSMutableDictionary<NSNumber*, void (^)(UIBackgroundFetchResult)>* fetches;
@property(nonatomic) NSInteger nextFetch;
@end

@implementation NacrePushHub

+ (instancetype)shared {
  static NacrePushHub* shared;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    shared = [NacrePushHub new];
    shared.pending = [NSMutableArray array];
    shared.fetches = [NSMutableDictionary dictionary];
  });
  return shared;
}

- (void)receivedToken:(NSData*)data {
  NSString* hex = HexFromData(data);
  const BOOL changed = ![hex isEqualToString:self.token ?: @""];
  self.token = hex;
  NSArray<NacreAsyncDone>* waiting = [self.pending copy];
  [self.pending removeAllObjects];
  for (NacreAsyncDone done in waiting) {
    NacreAsyncResult* r = [NacreAsyncResult new];
    r.json = hex;
    done(r);
  }
  if (changed && self.wantsTokenChange) {
    nacre_bridge::NacreEmitEvent(self, kClass, @"tokenchange");
  }
}

- (void)failedToRegister:(NSError*)error {
  NSArray<NacreAsyncDone>* waiting = [self.pending copy];
  [self.pending removeAllObjects];
  for (NacreAsyncDone done in waiting) {
    // Doesn't map to any Web name: the upper layer falls back to OperationError, and the system's raw
    // value goes into cause
    NacreAsyncResult* r = Failure(@"OperationError", error.localizedDescription ?: @"registration failed");
    r.errorCode = error.code;
    r.errorDomain = error.domain ?: @"";
    done(r);
  }
}

// Silent push. With no listener, tell the system "no new data" on the spot; with listeners, keep
// the completion handler and send an internal event to JS (JS builds a PushEvent there, waits for
// waitUntil, and calls back once settled)
- (void)receivedPush:(NSDictionary*)payload
          completion:(void (^)(UIBackgroundFetchResult))completion {
  if (!self.wantsPush) {
    completion(UIBackgroundFetchResultNoData);
    return;
  }
  const NSInteger number = ++self.nextFetch;
  self.fetches[@(number)] = [completion copy];
  id data = [NSJSONSerialization isValidJSONObject:payload] ? payload : @{};
  NSString* json = @(nacre_bridge::EncodeJSON(@{@"id": @(number), @"data": data}).c_str());
  nacre_bridge::NacreEmitEventWithJSON(self, kClass, @"@push", json);
}

- (void)finishPush:(NSInteger)number result:(NSString*)result {
  void (^completion)(UIBackgroundFetchResult) = self.fetches[@(number)];
  if (completion == nil) return;   // Already handed over
  [self.fetches removeObjectForKey:@(number)];
  UIBackgroundFetchResult value = UIBackgroundFetchResultNoData;
  if ([result isEqualToString:@"newData"]) value = UIBackgroundFetchResultNewData;
  if ([result isEqualToString:@"failed"]) value = UIBackgroundFetchResultFailed;
  completion(value);
}

@end

// ---- Adding methods to the app delegate ----
namespace {

// Classes already patched. Each class is patched only once
NSMutableSet<Class>* PatchedClasses(void) {
  static NSMutableSet<Class>* set = [NSMutableSet set];
  return set;
}

// Adds selector to cls: if it (or a superclass) has an implementation, wrap it and call the
// original first; otherwise add it
void Patch(Class cls, SEL selector, id block) {
  Method existing = class_getInstanceMethod(cls, selector);
  struct objc_method_description description = protocol_getMethodDescription(
      @protocol(UIApplicationDelegate), selector, NO, YES);
  const char* types = existing != NULL ? method_getTypeEncoding(existing) : description.types;
  IMP replacement = imp_implementationWithBlock(block);
  if (existing == NULL) {
    class_addMethod(cls, selector, replacement, types);
    return;
  }
  // The implementation may be on a superclass: add a copy to this class first, then replace this
  // class's own
  IMP original = method_getImplementation(existing);
  if (!class_addMethod(cls, selector, replacement, types)) {
    method_setImplementation(existing, replacement);
  }
  objc_setAssociatedObject(cls, selector, [NSValue valueWithPointer:(const void*)original],
                           OBJC_ASSOCIATION_RETAIN_NONATOMIC);
}

IMP OriginalOf(Class cls, SEL selector) {
  for (Class c = cls; c != Nil; c = class_getSuperclass(c)) {
    NSValue* value = objc_getAssociatedObject(c, selector);
    if (value != nil) return (IMP)value.pointerValue;
  }
  return NULL;
}

void PatchDelegateClass(Class cls) {
  if (cls == Nil || [PatchedClasses() containsObject:cls]) return;
  [PatchedClasses() addObject:cls];

  SEL token = @selector(application:didRegisterForRemoteNotificationsWithDeviceToken:);
  Patch(cls, token, ^(id me, UIApplication* app, NSData* data) {
    IMP original = OriginalOf(object_getClass(me), token);
    if (original != NULL) ((void (*)(id, SEL, UIApplication*, NSData*))original)(me, token, app, data);
    [NacrePushHub.shared receivedToken:data];
  });

  SEL fail = @selector(application:didFailToRegisterForRemoteNotificationsWithError:);
  Patch(cls, fail, ^(id me, UIApplication* app, NSError* error) {
    IMP original = OriginalOf(object_getClass(me), fail);
    if (original != NULL) ((void (*)(id, SEL, UIApplication*, NSError*))original)(me, fail, app, error);
    [NacrePushHub.shared failedToRegister:error];
  });

  // Silent push: the completion handler can be called only once. If the delegate implements this
  // method itself, it answers the system; JS's push event is still dispatched, but its waitUntil no
  // longer decides the result
  SEL fetch = @selector(application:didReceiveRemoteNotification:fetchCompletionHandler:);
  Patch(cls, fetch, ^(id me, UIApplication* app, NSDictionary* payload,
                      void (^completion)(UIBackgroundFetchResult)) {
    IMP original = OriginalOf(object_getClass(me), fetch);
    if (original != NULL) {
      ((void (*)(id, SEL, UIApplication*, NSDictionary*, void (^)(UIBackgroundFetchResult)))original)(
          me, fetch, app, payload, completion);
      [NacrePushHub.shared receivedPush:payload completion:^(UIBackgroundFetchResult) {}];
      return;
    }
    [NacrePushHub.shared receivedPush:payload completion:completion];
  });
}

}  // namespace

namespace nacre_bridge {

static void Push_token_Get(nacre::NativeCall& call, void*) {
  if (!call.SelfPtr()) { call.ThrowTypeError("token: Illegal invocation"); return; }
  NSString* t = NacrePushHub.shared.token;
  if (t == nil) call.ReturnNull();
  else call.ReturnUtf16(Utf16FromNSString(t));
}

static void Push_isRegistered_Get(nacre::NativeCall& call, void*) {
  if (!call.SelfPtr()) { call.ThrowTypeError("isRegistered: Illegal invocation"); return; }
  call.ReturnBool(UIApplication.sharedApplication.isRegisteredForRemoteNotifications);
}

static void Push_unregister(nacre::NativeCall& call, void*) {
  if (!call.SelfPtr()) { call.ThrowTypeError("unregister: Illegal invocation"); return; }
  [UIApplication.sharedApplication unregisterForRemoteNotifications];
  call.ReturnUndefined();
}

static void Push_finishPush(nacre::NativeCall& call, void*) {
  if (!call.SelfPtr()) return;
  int64_t pushId = 0;
  std::string result;
  if (!call.AsInt64(0, "id", &pushId) || !call.AsString(1, &result)) return;
  [NacrePushHub.shared finishPush:(NSInteger)pushId result:@(result.c_str())];
  call.ReturnUndefined();
}

static void Push_Static_shared_Get(nacre::NativeCall& call, void*) {
  call.ReturnOwnedNative("shared", {NacreKeep(NacrePushHub.shared), kClass});
}

static bool PushCallAsync(id object, const std::string& name, const std::string& argsJSON,
                          const std::vector<void*>& argPtrs, NacreAsyncDone done) {
  if (![object isKindOfClass:NacrePushHub.class]) return false;
  if (name != "registerForRemoteNotifications") return false;
  const BOOL first = NacrePushHub.shared.pending.count == 0;
  [NacrePushHub.shared.pending addObject:[done copy]];
  if (!first) return true;
  PatchDelegateClass(object_getClass(UIApplication.sharedApplication.delegate));
  [UIApplication.sharedApplication registerForRemoteNotifications];
  return true;
}

static NacreSubscribed PushSubscribe(id object, NSString* type, BOOL on, std::string* error) {
  if (![object isKindOfClass:NacrePushHub.class]) return false;
  if ([type isEqualToString:@"tokenchange"]) {
    NacrePushHub.shared.wantsTokenChange = on;
    return true;
  }
  if ([type isEqualToString:@"push"]) {
    NacrePushHub.shared.wantsPush = on;
    return true;
  }
  return NacreSubscribed::UnknownEvent;
}

}  // namespace nacre_bridge

// ---- Registration ----
@interface NacrePushRegistration : NSObject
@end
@implementation NacrePushRegistration
+ (void)load {
  using namespace nacre_bridge;
  nacre::NativeClassDef def;
  def.name = "RemoteNotifications";
  def.super_name = "EventTarget";
  def.constructable = false;
  def.unconstructable_hint = "is created by the runtime, not by new";
  def.properties = {
      {"token", Push_token_Get, nullptr, nullptr},
      {"isRegistered", Push_isRegistered_Get, nullptr, nullptr},
  };
  def.methods = {
      {"unregister", Push_unregister, nullptr},
      {"__finishPush", Push_finishPush, nullptr},
  };
  def.static_properties = {
      {"__shared", Push_Static_shared_Get, nullptr, nullptr},
  };
  NacreRegisterNativeClass(std::move(def));

  NacreDomain d;
  d.name = "push";
  d.classes = {NacrePushHub.class};
  d.callAsync = PushCallAsync;
  d.subscribe = PushSubscribe;
  NacreRegisterDomain(d);
  NacreRegisterBuiltinParts(self);

  Method setDelegate = class_getInstanceMethod(UIApplication.class, @selector(setDelegate:));
  __block IMP original = method_getImplementation(setDelegate);
  method_setImplementation(setDelegate, imp_implementationWithBlock(^(UIApplication* app, id delegate) {
    if (delegate != nil) PatchDelegateClass(object_getClass(delegate));
    ((void (*)(id, SEL, id))original)(app, @selector(setDelegate:), delegate);
  }));
}
@end
