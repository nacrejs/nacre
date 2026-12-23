// One domain: network status. application.network (the Network class in JS, which cannot be new'd).
//
// iOS's network status API is the Network framework's C functions (nw_path_monitor), not an ObjC
// class, so there is nothing low-level to expose as is. This is an upper-layer API of our own,
// shaped after the Web's navigator.onLine and navigator.connection:
//   isConnected   whether connected (the path is usable)
//   type          'wifi' | 'cellular' | 'wired' | 'other' | 'none'
//   isExpensive   metered (cellular, personal hotspot)
//   change        one of the three above changed. A native notification, dispatched
//                 on the next turn per the rules
//
// The monitor runs on its own serial queue, and its first report arrives asynchronously. main.js
// runs synchronously right at startup and may read before the first report: in that case it waits
// outside that queue, up to 100 ms, for the initial value. What it waits on is a background queue,
// not the main thread, so it cannot deadlock.
#import "NacreBridge.h"

#import <Network/Network.h>

@interface NacreNetwork : NSObject
+ (instancetype)shared;
@property(atomic) BOOL subscribed;
- (NSDictionary*)snapshot;
@end

@implementation NacreNetwork {
  nw_path_monitor_t _monitor;
  dispatch_queue_t _queue;
  dispatch_semaphore_t _first;
  BOOL _ready;
  BOOL _connected;
  BOOL _expensive;
  NSString* _type;
}

+ (instancetype)shared {
  static NacreNetwork* shared;
  static dispatch_once_t once;
  dispatch_once(&once, ^{ shared = [NacreNetwork new]; });
  return shared;
}

- (instancetype)init {
  if ((self = [super init])) {
    _type = @"none";
    _first = dispatch_semaphore_create(0);
    _queue = dispatch_queue_create("nacre.network", DISPATCH_QUEUE_SERIAL);
    _monitor = nw_path_monitor_create();
    nw_path_monitor_set_queue(_monitor, _queue);
    __weak NacreNetwork* weakSelf = self;
    nw_path_monitor_set_update_handler(_monitor, ^(nw_path_t path) {
      [weakSelf update:path];
    });
    nw_path_monitor_start(_monitor);
  }
  return self;
}

// On the monitor's queue
- (void)update:(nw_path_t)path {
  const BOOL connected = nw_path_get_status(path) == nw_path_status_satisfied;
  NSString* type = @"none";
  if (connected) {
    if (nw_path_uses_interface_type(path, nw_interface_type_wifi)) {
      type = @"wifi";
    } else if (nw_path_uses_interface_type(path, nw_interface_type_cellular)) {
      type = @"cellular";
    } else if (nw_path_uses_interface_type(path, nw_interface_type_wired)) {
      type = @"wired";
    } else {
      type = @"other";
    }
  }
  const BOOL expensive = nw_path_is_expensive(path);
  BOOL changed = NO;
  BOOL first = NO;
  @synchronized(self) {
    first = !_ready;
    changed = !first && (connected != _connected || expensive != _expensive ||
                         ![type isEqualToString:_type]);
    _connected = connected;
    _expensive = expensive;
    _type = type;
    _ready = YES;
  }
  if (first) dispatch_semaphore_signal(_first);
  if (changed && self.subscribed) {
    dispatch_async(dispatch_get_main_queue(), ^{
      nacre_bridge::NacreEmitEvent(self, "Network", @"change");
    });
  }
}

- (NSDictionary*)snapshot {
  BOOL ready;
  @synchronized(self) { ready = _ready; }
  if (!ready) {
    dispatch_semaphore_wait(_first, dispatch_time(DISPATCH_TIME_NOW, 100 * NSEC_PER_MSEC));
    // Once the wait is satisfied, give the signal back so later waiters do not block
    @synchronized(self) {
      if (_ready) dispatch_semaphore_signal(_first);
    }
  }
  @synchronized(self) {
    return @{@"isConnected": @(_connected), @"type": _type, @"isExpensive": @(_expensive)};
  }
}

@end

namespace nacre_bridge {

static void Network_isConnected_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("isConnected: Illegal invocation"); return; }
  NSDictionary* now = [(__bridge NacreNetwork*)raw snapshot];
  call.ReturnBool([now[@"isConnected"] isEqual:@YES]);
}

static void Network_type_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("type: Illegal invocation"); return; }
  NSDictionary* now = [(__bridge NacreNetwork*)raw snapshot];
  call.ReturnUtf16(Utf16FromNSString(now[@"type"] ?: @"none"));
}

static void Network_isExpensive_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("isExpensive: Illegal invocation"); return; }
  NSDictionary* now = [(__bridge NacreNetwork*)raw snapshot];
  call.ReturnBool([now[@"isExpensive"] isEqual:@YES]);
}

static void Network_Static_shared_Get(nacre::NativeCall& call, void*) {
  call.ReturnOwnedNative("shared", {NacreKeep(NacreNetwork.shared), "Network"});
}

static NacreSubscribed NetworkSubscribe(id object, NSString* type, BOOL on, std::string* error) {
  if (![object isKindOfClass:NacreNetwork.class]) return false;
  if (![type isEqualToString:@"change"]) return NacreSubscribed::UnknownEvent;
  ((NacreNetwork*)object).subscribed = on;
  return true;
}

}  // namespace nacre_bridge

@interface NacreNetworkDomain : NSObject
@end
@implementation NacreNetworkDomain
+ (void)load {
  using namespace nacre_bridge;
  nacre::NativeClassDef def;
  def.name = "Network";
  def.super_name = "EventTarget";
  def.constructable = false;
  def.unconstructable_hint = "is created by the runtime, not by new";
  def.properties = {
      {"isConnected", Network_isConnected_Get, nullptr, nullptr},
      {"type", Network_type_Get, nullptr, nullptr},
      {"isExpensive", Network_isExpensive_Get, nullptr, nullptr},
  };
  def.static_properties = {
      {"__shared", Network_Static_shared_Get, nullptr, nullptr},
  };
  NacreRegisterNativeClass(std::move(def));

  nacre_bridge::NacreDomain d;
  d.name = "network";
  d.classes = {NacreNetwork.class};
  d.subscribe = nacre_bridge::NetworkSubscribe;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
