// Native modules: the layer through which app teams and third parties bring in their own native
// code.
//
// The external interface is the public NacreModule.h (plain ObjC, usable from Swift too): one name
// per module, with synchronous methods, asynchronous methods and events under it. This file
// implements it, plus the piece that connects it to the bridge.
//
// **It is not a new bridge channel.** To the bridge this is just another domain: one native object
// (NacreModuleHub, application.nativeModules on the JS side) that claims the call, callAsync and
// classObject channels and one internal event. Every module call goes through this one object, with
// the module name and method name as arguments. So the core dispatcher, the engine and
// NacreRuntime.mm did not change by a single character.
//
// How values cross the bridge: arguments, return values and event data are all JSON text. JSON
// cannot represent binary data (NSData), so it is split in two: that position in the tree holds
// null, and a separate table records "which position, base64 content". Both directions use the same
// format; the JS half is in Builtin/parts/28-native-modules.js.
#import "NacreBridge.h"

#import "../NacreModule.h"

#import <objc/runtime.h>
#import <os/lock.h>

#include <atomic>

NSErrorDomain const NacreModuleErrorDomain = @"NacreModuleErrorDomain";
NSErrorUserInfoKey const NacreModuleErrorNameKey = @"NacreModuleErrorName";
// Only errors made by +errorWithName:message:code: carry a code; ones made by the initializer
// without code have no code property on the JS side
static NSString* const kNacreModuleErrorHasCodeKey = @"NacreModuleErrorHasCode";

// One method: its handler, and whether it is synchronous or asynchronous
@interface NacreModuleMethodEntry : NSObject
@property(nonatomic) BOOL isAsync;
@property(nonatomic, copy) id handler;
@end

@implementation NacreModuleMethodEntry
@end

@interface NacreModule () {
 @public
  NSMutableDictionary<NSString*, NacreModuleMethodEntry*>* _methods;
  NSMutableSet<NSString*>* _events;
  std::atomic<bool> _registered;
}
@end

// The native object wrapped by application.nativeModules on the JS side. There is only one.
//
// listening records which events JS is currently listening to ("module name\nevent name"): events
// nobody listens to do not cross the bridge. Read and written only on the main thread: JS calls
// write it, and the main-thread half of event emission reads it.
@interface NacreModuleHub : NSObject
@property(nonatomic, strong) NSMutableSet<NSString*>* listening;
+ (instancetype)shared;
@end

@implementation NacreModuleHub
+ (instancetype)shared {
  static NacreModuleHub* hub;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    hub = [NacreModuleHub new];
    hub.listening = [NSMutableSet set];
  });
  return hub;
}
@end

namespace nacre_bridge {
namespace {

// ---- Registry ----
//
// Registration can happen on any thread at any time (in +load, when a Swift provider is found, when
// the host calls it itself), so there is a lock. The table itself is a static local in a function:
// +load runs before file-level global objects are constructed (see the passage at the top of
// NacreRegistry.mm). The lock is constant-initialized, so it does not have this problem
os_unfair_lock gModulesLock = OS_UNFAIR_LOCK_INIT;

NSMutableDictionary<NSString*, NacreModule*>* Modules() {
  static NSMutableDictionary<NSString*, NacreModule*>* table = [NSMutableDictionary dictionary];
  return table;
}

NacreModule* FindModule(NSString* name) {
  if (![name isKindOfClass:NSString.class]) return nil;
  os_unfair_lock_lock(&gModulesLock);
  NacreModule* module = Modules()[name];
  os_unfair_lock_unlock(&gModulesLock);
  return module;
}

NSArray<NSString*>* ModuleNames() {
  os_unfair_lock_lock(&gModulesLock);
  NSArray<NSString*>* names = Modules().allKeys;
  os_unfair_lock_unlock(&gModulesLock);
  return [names sortedArrayUsingSelector:@selector(compare:)];
}

void Warn(NSString* text) {
  WriteRuntimeLog([@"native module warning: " stringByAppendingString:text]);
}

// The same warning is printed only once. Used by event emission, since an event may fire every
// frame
void WarnOnce(NSString* text) {
  static NSMutableSet<NSString*>* seen = [NSMutableSet set];
  static os_unfair_lock lock = OS_UNFAIR_LOCK_INIT;
  os_unfair_lock_lock(&lock);
  const bool first = ![seen containsObject:text];
  if (first) [seen addObject:text];
  os_unfair_lock_unlock(&lock);
  if (first) Warn(text);
}

// ---- Modules written in Swift: find the framework's principal class ----
//
// Swift has no +load, so it cannot "register as soon as it is loaded". The convention is that a
// module's framework sets its principal class (NSPrincipalClass in Info.plist) to a class
// conforming to NacreModuleProvider. The first time JS uses application.nativeModules we get here
// and look through the frameworks embedded in the app one by one.
//
// Only the app's own Frameworks directory is examined, not every class in the process: that
// directory holds just the core, capability packages and modules, and each Info.plist is read once.
// Sorted by file name, so the discovery order is the same on every launch.
bool ConformsToProvider(Class cls) {
  Protocol* provider = @protocol(NacreModuleProvider);
  for (Class c = cls; c != Nil; c = class_getSuperclass(c)) {
    if (class_conformsToProtocol(c, provider)) return true;
  }
  return false;
}

void LoadProviders() {
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    NSURL* directory = NSBundle.mainBundle.privateFrameworksURL;
    if (directory == nil) return;
    NSArray<NSURL*>* found =
        [NSFileManager.defaultManager contentsOfDirectoryAtURL:directory
                                    includingPropertiesForKeys:nil
                                                       options:NSDirectoryEnumerationSkipsHiddenFiles
                                                         error:nil];
    found = [found sortedArrayUsingComparator:^NSComparisonResult(NSURL* a, NSURL* b) {
      return [a.lastPathComponent compare:b.lastPathComponent];
    }];
    for (NSURL* url in found) {
      if (![url.pathExtension isEqualToString:@"framework"]) continue;
      NSBundle* bundle = [NSBundle bundleWithURL:url];
      NSString* className = [bundle objectForInfoDictionaryKey:@"NSPrincipalClass"];
      if (![className isKindOfClass:NSString.class] || className.length == 0) continue;
      // A principal class not meant for us (other frameworks have their own) is skipped; not an
      // error
      Class cls = NSClassFromString(className);
      if (cls == Nil || !ConformsToProvider(cls)) continue;
      if (class_getClassMethod(cls, @selector(nacreModules)) == nullptr) continue;
      NSArray* modules = nil;
      @try {
        modules = [(Class<NacreModuleProvider>)cls nacreModules];
      } @catch (NSException* e) {
        Warn([NSString stringWithFormat:@"+[%@ nacreModules] raised %@: %@", className, e.name,
                                        e.reason ?: @"(no reason)"]);
        continue;
      }
      if (![modules isKindOfClass:NSArray.class]) continue;
      for (id module in modules) {
        if ([module isKindOfClass:NacreModule.class]) [NacreModule registerModule:module];
      }
    }
  });
}

// ---- Values: native -> JS ----

bool IsBooleanNumber(id given) {
  return [given isKindOfClass:NSNumber.class] &&
         CFGetTypeID((__bridge CFTypeRef)given) == CFBooleanGetTypeID();
}

// A position as used in error messages: [0].items[2]
NSString* DescribePath(NSArray* path) {
  if (path.count == 0) return @"the value itself";
  NSMutableString* text = [NSMutableString string];
  for (id step in path) {
    if ([step isKindOfClass:NSNumber.class]) [text appendFormat:@"[%@]", step];
    else if (text.length == 0) [text appendFormat:@"%@", step];
    else [text appendFormat:@".%@", step];
  }
  return text;
}

// Nesting this deep usually means a native container contains itself. The JSON side has a depth
// limit too
const int kMaxDepth = 256;

// Turn a native value into a tree that can be encoded as JSON directly. NSData positions hold
// NSNull, and an entry [position, base64] is recorded in bytes. If something cannot cross the
// bridge, return nil and let *problem say what is at which position. **Nothing is replaced or
// dropped**: values that silently become null are the hardest to track down.
id Outgoing(id given, NSMutableArray* path, NSMutableArray* bytes,
            NSString* __autoreleasing* problem) {
  if (given == nil || given == NSNull.null) return NSNull.null;
  if (path.count > kMaxDepth) {
    *problem = @"nested more than 256 levels deep (does a container contain itself?)";
    return nil;
  }
  if ([given isKindOfClass:NSString.class]) {
    // A lone surrogate cannot be encoded as UTF-8, so not as JSON either
    if (![given canBeConvertedToEncoding:NSUTF8StringEncoding]) {
      *problem = [NSString stringWithFormat:@"a string with an unpaired surrogate at %@",
                                            DescribePath(path)];
      return nil;
    }
    return given;
  }
  if ([given isKindOfClass:NSNumber.class]) {
    if (!IsBooleanNumber(given) && !isfinite([(NSNumber*)given doubleValue])) {
      *problem = [NSString stringWithFormat:@"a number that is not finite at %@",
                                            DescribePath(path)];
      return nil;
    }
    return given;
  }
  if ([given isKindOfClass:NSData.class]) {
    [bytes addObject:@[[path copy], [(NSData*)given base64EncodedStringWithOptions:0]]];
    return NSNull.null;
  }
  if ([given isKindOfClass:NSArray.class]) {
    NSArray* list = given;
    NSMutableArray* out = [NSMutableArray arrayWithCapacity:list.count];
    for (NSUInteger i = 0; i < list.count; i++) {
      [path addObject:@(i)];
      id item = Outgoing(list[i], path, bytes, problem);
      [path removeLastObject];
      if (item == nil) return nil;
      [out addObject:item];
    }
    return out;
  }
  if ([given isKindOfClass:NSDictionary.class]) {
    NSDictionary* map = given;
    NSMutableDictionary* out = [NSMutableDictionary dictionaryWithCapacity:map.count];
    for (id key in map) {
      if (![key isKindOfClass:NSString.class]) {
        *problem = [NSString stringWithFormat:@"a dictionary key that is not a string (%@) at %@",
                                              NSStringFromClass([key class]), DescribePath(path)];
        return nil;
      }
      if (![key canBeConvertedToEncoding:NSUTF8StringEncoding]) {
        *problem = [NSString stringWithFormat:@"a dictionary key with an unpaired surrogate at %@",
                                              DescribePath(path)];
        return nil;
      }
      [path addObject:key];
      id item = Outgoing(map[key], path, bytes, problem);
      [path removeLastObject];
      if (item == nil) return nil;
      out[key] = item;
    }
    return out;
  }
  *problem = [NSString stringWithFormat:@"%@ at %@", NSStringFromClass([given class]),
                                        DescribePath(path)];
  return nil;
}

// ---- Values: JS -> native ----

// Replace the position path points to in the tree with replacement. The tree consists of immutable
// containers decoded by NSJSONSerialization, so each level along the way is copied
id ReplaceAtPath(id node, NSArray* path, NSUInteger depth, id replacement) {
  if (depth == path.count) return replacement;
  id step = path[depth];
  if ([node isKindOfClass:NSArray.class] && [step isKindOfClass:NSNumber.class]) {
    const NSUInteger index = [(NSNumber*)step unsignedIntegerValue];
    if (index >= [(NSArray*)node count]) return node;
    NSMutableArray* copy = [node mutableCopy];
    copy[index] = ReplaceAtPath(copy[index], path, depth + 1, replacement);
    return copy;
  }
  if ([node isKindOfClass:NSDictionary.class] && [step isKindOfClass:NSString.class]) {
    if ([(NSDictionary*)node objectForKey:step] == nil) return node;
    NSMutableDictionary* copy = [node mutableCopy];
    copy[step] = ReplaceAtPath(copy[step], path, depth + 1, replacement);
    return copy;
  }
  return node;
}

// Arguments from JS: tree is the argument array (binary positions are null), bytes is the
// [position, base64] table. Reassemble an NSArray with NSData at the binary positions
NSArray* IncomingArguments(id tree, id bytes) {
  id arguments = [tree isKindOfClass:NSArray.class] ? tree : @[];
  if ([bytes isKindOfClass:NSArray.class]) {
    for (id entry in (NSArray*)bytes) {
      if (![entry isKindOfClass:NSArray.class] || [(NSArray*)entry count] != 2) continue;
      id path = entry[0];
      id text = entry[1];
      if (![path isKindOfClass:NSArray.class] || ![text isKindOfClass:NSString.class]) continue;
      NSData* data = [[NSData alloc] initWithBase64EncodedString:text options:0];
      arguments = ReplaceAtPath(arguments, path, 0, data ?: [NSData data]);
    }
  }
  return arguments;
}

// ---- The result envelope ----
//
// The return of a synchronous call and the settlement of an asynchronous one both reach JS as this
// same kind of object:
//   { ok: true,  value: tree, bytes?: [[position, base64], …] }
//   { ok: false, error: { name, message, code?, domain? } }
// Errors do not go through the channel's own error outlet (that only becomes a TypeError and cannot
// carry name and code); the JS half builds the Error from this data

NSDictionary* Failure(NSString* name, NSString* message) {
  return @{@"ok": @NO, @"error": @{@"name": name ?: @"Error", @"message": message ?: @""}};
}

// What an NSError looks like on the JS side.
//   Made by +errorWithName:message:(code:): name, message, and code only if one was given
//   An NSError from elsewhere (a third-party SDK): name is Error, message is
//   localizedDescription, code and domain carried as is (no facts are lost)
NSDictionary* DescribeError(id given) {
  if (![given isKindOfClass:NSError.class]) {
    return @{@"name": @"Error", @"message": @"the native module reported an error without details"};
  }
  NSError* error = given;
  NSMutableDictionary* info = [NSMutableDictionary dictionary];
  id name = error.userInfo[NacreModuleErrorNameKey];
  info[@"name"] = [name isKindOfClass:NSString.class] && [name length] > 0 ? name : @"Error";
  NSString* message = error.localizedDescription ?: @"";
  info[@"message"] = [message canBeConvertedToEncoding:NSUTF8StringEncoding] ? message : @"";
  const bool ours = [error.domain isEqualToString:NacreModuleErrorDomain];
  if (!ours) {
    info[@"code"] = @(error.code);
    info[@"domain"] = error.domain ?: @"";
  } else if ([error.userInfo[kNacreModuleErrorHasCodeKey] isEqual:@YES]) {
    info[@"code"] = @(error.code);
  }
  return info;
}

// label is "which method of which module", used in error messages
NSDictionary* Success(id result, NSString* label) {
  NSMutableArray* bytes = [NSMutableArray array];
  NSString* problem = nil;
  id tree = Outgoing(result, [NSMutableArray array], bytes, &problem);
  if (tree == nil) {
    return Failure(@"TypeError",
                   [NSString stringWithFormat:@"%@ returned a value that cannot be passed to "
                                              @"JavaScript: %@. Only null, booleans, numbers, "
                                              @"strings, arrays, dictionaries and NSData can cross",
                                              label, problem]);
  }
  return bytes.count > 0 ? @{@"ok": @YES, @"value": tree, @"bytes": bytes}
                         : @{@"ok": @YES, @"value": tree};
}

NSString* Label(NSString* module, NSString* method) {
  return [NSString stringWithFormat:@"native module \"%@\" method \"%@\"", module, method];
}

// Find the method to call. If it is not found, or sync and async are mixed up, return nil and put
// the error in *failure. The JS half already checks before crossing the bridge, so these errors are
// normally unreachable; they stay because the JS half's method table is a copy taken at get()
NacreModuleMethodEntry* FindMethod(NSString* moduleName, NSString* methodName, bool wantAsync,
                                   NSDictionary* __autoreleasing* failure) {
  NacreModule* module = FindModule(moduleName);
  if (module == nil) {
    *failure = Failure(@"TypeError",
                       [NSString stringWithFormat:@"no native module named \"%@\"", moduleName]);
    return nil;
  }
  NacreModuleMethodEntry* entry =
      [methodName isKindOfClass:NSString.class] ? module->_methods[methodName] : nil;
  if (entry == nil) {
    *failure = Failure(@"TypeError",
                       [NSString stringWithFormat:@"native module \"%@\" has no method \"%@\"",
                                                  moduleName, methodName]);
    return nil;
  }
  if (entry.isAsync != wantAsync) {
    *failure = Failure(@"TypeError",
                       [NSString stringWithFormat:@"\"%@\" is %@ method of native module \"%@\"; "
                                                  @"use %@ instead",
                                                  methodName,
                                                  entry.isAsync ? @"an async" : @"a sync",
                                                  moduleName,
                                                  entry.isAsync ? @"callAsync()" : @"call()"]);
    return nil;
  }
  return entry;
}

NSDictionary* ExceptionFailure(NSString* label, NSException* e) {
  Warn([NSString stringWithFormat:@"%@ raised %@: %@", label, e.name, e.reason ?: @"(no reason)"]);
  return Failure(e.name ?: @"Error", e.reason ?: @"the native module raised an exception");
}

// Synchronous call. The handler runs on the spot (which is the main thread here, since JS calls in
// from the main thread)
NSDictionary* InvokeSync(NSString* moduleName, NSString* methodName, id tree, id bytes) {
  NSDictionary* failure = nil;
  NacreModuleMethodEntry* entry = FindMethod(moduleName, methodName, false, &failure);
  if (entry == nil) return failure;
  NSString* label = Label(moduleName, methodName);
  NSArray* arguments = IncomingArguments(tree, bytes);
  id result = nil;
  @try {
    result = ((NacreModuleMethod)entry.handler)(arguments);
  } @catch (NSException* e) {
    return ExceptionFailure(label, e);
  }
  // Returning an NSError means an error
  if ([result isKindOfClass:NSError.class]) return @{@"ok": @NO, @"error": DescribeError(result)};
  return Success(result, label);
}

}  // namespace
}  // namespace nacre_bridge

// The outcome of one asynchronous call. The resolve and reject blocks share one of these.
//
// It is responsible for three things: only the first call counts (later ones are ignored with a
// warning); handing the result to the channel's done (done may be called on any thread; settling
// back on the main thread is NacreRuntime's business); and if both blocks are released without
// either having been called, rejecting the Promise here so it does not hang forever.
@interface NacreModuleSettler : NSObject
- (instancetype)initWithLabel:(NSString*)label done:(NacreAsyncDone)done;
- (void)resolve:(id)value;
- (void)reject:(id)error;
- (void)fail:(NSDictionary*)failure;
@end

@implementation NacreModuleSettler {
  std::atomic<bool> _settled;
  NacreAsyncDone _done;
  NSString* _label;
}

- (instancetype)initWithLabel:(NSString*)label done:(NacreAsyncDone)done {
  if ((self = [super init])) {
    _label = [label copy];
    _done = [done copy];
    _settled = false;
  }
  return self;
}

- (BOOL)claim:(NSString*)what {
  if (!_settled.exchange(true)) return YES;
  nacre_bridge::Warn([NSString stringWithFormat:
      @"%@: %@ was called after the call had already been settled; ignored", _label, what]);
  return NO;
}

- (void)send:(NSDictionary*)envelope {
  NacreAsyncResult* result = [NacreAsyncResult new];
  result.json = envelope;
  _done(result);
}

- (void)resolve:(id)value {
  if (![self claim:@"resolve"]) return;
  // Hand back a block of binary data directly: it takes the channel's byte path, without base64.
  // The ArrayBuffer JS gets is writable, so what is handed over must be memory belonging only to
  // it: copy the bytes into a new NSData. copy is not enough: copying an immutable NSData returns
  // the same object, so if the module keeps that data (a cache, a constant), a change in JS would
  // change the module's copy, and handing the same data over twice would make two ArrayBuffers
  // affect each other.
  // Empty data takes the path below (zero-length memory has no address to hand over)
  if ([value isKindOfClass:NSData.class] && [(NSData*)value length] > 0) {
    NSData* given = value;
    NacreAsyncResult* result = [NacreAsyncResult new];
    result.bytes = [[NSData alloc] initWithBytes:given.bytes length:given.length];
    _done(result);
    return;
  }
  [self send:nacre_bridge::Success(value, _label)];
}

- (void)reject:(id)error {
  if (![self claim:@"reject"]) return;
  [self send:@{@"ok": @NO, @"error": nacre_bridge::DescribeError(error)}];
}

- (void)fail:(NSDictionary*)failure {
  if (_settled.exchange(true)) return;
  [self send:failure];
}

- (void)dealloc {
  if (_settled.exchange(true)) return;
  nacre_bridge::Warn([NSString stringWithFormat:
      @"%@ released both callbacks without calling resolve or reject; the promise was rejected",
      _label]);
  [self send:nacre_bridge::Failure(
      @"Error", [NSString stringWithFormat:
          @"%@ finished without calling resolve or reject", _label])];
}

@end

@implementation NacreModule

- (instancetype)initWithName:(NSString*)name {
  if ((self = [super init])) {
    _name = [name isKindOfClass:NSString.class] ? [name copy] : @"";
    _methods = [NSMutableDictionary dictionary];
    _events = [NSMutableSet set];
    _registered = false;
  }
  return self;
}

- (BOOL)isRegistered {
  return _registered.load() ? YES : NO;
}

// Methods and events can only be added before registration: JS copies the method table at get() and
// cannot see anything added later. Ignored with a warning, rather than half-working
- (BOOL)canAdd:(NSString*)what named:(id)name {
  if (_registered.load()) {
    nacre_bridge::Warn([NSString stringWithFormat:
        @"module \"%@\" is already registered; %@ \"%@\" was ignored (add everything before "
        @"registering)", _name, what, name]);
    return NO;
  }
  if (![name isKindOfClass:NSString.class] || [name length] == 0) {
    nacre_bridge::Warn([NSString stringWithFormat:
        @"module \"%@\": a %@ needs a non-empty name; ignored", _name, what]);
    return NO;
  }
  return YES;
}

- (void)add:(NSString*)name handler:(id)handler async:(BOOL)isAsync {
  if (![self canAdd:@"method" named:name]) return;
  if (handler == nil) {
    nacre_bridge::Warn([NSString stringWithFormat:
        @"module \"%@\": method \"%@\" has no handler; ignored", _name, name]);
    return;
  }
  if (_methods[name] != nil) {
    nacre_bridge::Warn([NSString stringWithFormat:
        @"module \"%@\" already has a method \"%@\"; the second one was ignored", _name, name]);
    return;
  }
  NacreModuleMethodEntry* entry = [NacreModuleMethodEntry new];
  entry.isAsync = isAsync;
  entry.handler = handler;
  _methods[name] = entry;
}

- (void)addMethod:(NSString*)name handler:(NacreModuleMethod)handler {
  [self add:name handler:handler async:NO];
}

- (void)addAsyncMethod:(NSString*)name handler:(NacreModuleAsyncMethod)handler {
  [self add:name handler:handler async:YES];
}

- (void)addEvent:(NSString*)type {
  if (![self canAdd:@"event" named:type]) return;
  if ([type hasPrefix:@"@"]) {
    nacre_bridge::Warn([NSString stringWithFormat:
        @"module \"%@\": event names starting with @ are reserved for the runtime; \"%@\" was "
        @"ignored", _name, type]);
    return;
  }
  [_events addObject:type];
}

- (void)emitEvent:(NSString*)type detail:(id)detail {
  if (![type isKindOfClass:NSString.class]) return;
  if (!_registered.load()) {
    nacre_bridge::WarnOnce([NSString stringWithFormat:
        @"module \"%@\" emitted \"%@\" before it was registered; dropped", _name, type]);
    return;
  }
  if (![_events containsObject:type]) {
    nacre_bridge::WarnOnce([NSString stringWithFormat:
        @"module \"%@\" emitted \"%@\", which it never declared with addEvent; dropped",
        _name, type]);
    return;
  }
  // The data is encoded right on the calling thread: detail may be a mutable container, and reading
  // it later might not give what it was at the moment of emission
  NSMutableArray* bytes = [NSMutableArray array];
  NSString* problem = nil;
  id tree = nacre_bridge::Outgoing(detail, [NSMutableArray array], bytes, &problem);
  if (tree == nil) {
    nacre_bridge::Warn([NSString stringWithFormat:
        @"module \"%@\" emitted \"%@\" with a detail that cannot be passed to JavaScript (%@); "
        @"the event was dropped", _name, type, problem]);
    return;
  }
  NSMutableDictionary* payload =
      [@{@"module": _name, @"type": type, @"detail": tree} mutableCopy];
  if (bytes.count > 0) payload[@"bytes"] = bytes;
  std::string encoded = nacre_bridge::EncodeJSON(payload);
  NSString* json = [[NSString alloc] initWithBytes:encoded.data()
                                            length:encoded.size()
                                          encoding:NSUTF8StringEncoding];
  NSString* key = [NSString stringWithFormat:@"%@\n%@", _name, type];
  dispatch_block_t deliver = ^{
    NacreModuleHub* hub = NacreModuleHub.shared;
    // Nobody listening: do not cross the bridge
    if (![hub.listening containsObject:key]) return;
    // Names starting with @ are internal events: they are not dispatched to the hub's listeners but
    // handed to a handler registered in the part, which forwards them to the matching module
    // object. The outlet itself is deferred by one turn
    nacre_bridge::NacreEmitEventWithJSON(hub, "NativeModules", @"@nativemodule", json);
  };
  // Already on the main thread: do not take a detour, so events emitted on the same thread stay in
  // order
  if (NSThread.isMainThread) deliver();
  else dispatch_async(dispatch_get_main_queue(), deliver);
}

+ (BOOL)registerModule:(NacreModule*)module {
  if (![module isKindOfClass:NacreModule.class]) return NO;
  if (module.name.length == 0) {
    nacre_bridge::Warn(@"a module needs a non-empty name; it was not registered");
    return NO;
  }
  NSString* problem = nil;
  os_unfair_lock_lock(&nacre_bridge::gModulesLock);
  NSMutableDictionary<NSString*, NacreModule*>* table = nacre_bridge::Modules();
  if (module->_registered.load()) {
    problem = [NSString stringWithFormat:@"module \"%@\" is already registered", module.name];
  } else if (table[module.name] != nil) {
    // The first registration wins and is not overwritten: which one would overwrite which depends
    // on load order, which is not deterministic
    problem = [NSString stringWithFormat:
        @"a module named \"%@\" is already registered; the second one was not registered",
        module.name];
  } else {
    table[module.name] = module;
    module->_registered = true;
  }
  os_unfair_lock_unlock(&nacre_bridge::gModulesLock);
  if (problem != nil) {
    nacre_bridge::Warn(problem);
    return NO;
  }
  return YES;
}

+ (NSError*)errorWithName:(NSString*)name message:(NSString*)message {
  return [NSError errorWithDomain:NacreModuleErrorDomain
                             code:0
                         userInfo:@{
                           NacreModuleErrorNameKey: name ?: @"Error",
                           NSLocalizedDescriptionKey: message ?: @"",
                         }];
}

+ (NSError*)errorWithName:(NSString*)name message:(NSString*)message code:(NSInteger)code {
  return [NSError errorWithDomain:NacreModuleErrorDomain
                             code:code
                         userInfo:@{
                           NacreModuleErrorNameKey: name ?: @"Error",
                           NSLocalizedDescriptionKey: message ?: @"",
                           kNacreModuleErrorHasCodeKey: @YES,
                         }];
}

+ (BOOL)isBoolean:(id)value {
  return nacre_bridge::IsBooleanNumber(value) ? YES : NO;
}

@end

// ---- Connecting to the bridge ----
namespace nacre_bridge {
namespace {

static void Modules_Static_shared_Get(nacre::NativeCall& call, void*) {
  LoadProviders();
  call.ReturnOwnedNative("shared", {NacreKeep(NacreModuleHub.shared), "NativeModules"});
}

static void Modules_names_Get(nacre::NativeCall& call, void*) {
  if (!call.SelfPtr()) { call.ThrowTypeError("names: Illegal invocation"); return; }
  call.ReturnJson(EncodeJSON(ModuleNames()));
}

static void Modules_describe(nacre::NativeCall& call, void*) {
  if (!call.SelfPtr()) { call.ThrowTypeError("describe: Illegal invocation"); return; }
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  NacreModule* module = FindModule(NSStringFromUtf16(u16));
  if (module == nil) {
    call.ReturnNull();
    return;
  }
  NSMutableArray<NSString*>* sync = [NSMutableArray array];
  NSMutableArray<NSString*>* async = [NSMutableArray array];
  for (NSString* name in module->_methods) {
    [module->_methods[name].isAsync ? async : sync addObject:name];
  }
  SEL compare = @selector(compare:);
  call.ReturnJson(EncodeJSON(@{
    @"sync": [sync sortedArrayUsingSelector:compare],
    @"async": [async sortedArrayUsingSelector:compare],
    @"events": [module->_events.allObjects sortedArrayUsingSelector:compare],
  }));
}

static void Modules_callSync(nacre::NativeCall& call, void*) {
  if (!call.SelfPtr()) { call.ThrowTypeError("call: Illegal invocation"); return; }
  std::u16string modU16, methodU16;
  std::string packedTree, packedBytes;
  if (!call.AsUtf16(0, &modU16) || !call.AsUtf16(1, &methodU16) ||
      !call.AsPacked(2, &packedTree) || !call.AsPacked(3, &packedBytes)) {
    return;
  }
  call.ReturnJson(EncodeJSON(InvokeSync(NSStringFromUtf16(modU16), NSStringFromUtf16(methodU16),
                                       DecodeJSON(packedTree), DecodeJSON(packedBytes))));
}

static void Modules_listen(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("listen: Illegal invocation"); return; }
  NacreModuleHub* hub = (__bridge NacreModuleHub*)raw;
  std::u16string modU16, typeU16;
  bool on = false;
  if (!call.AsUtf16(0, &modU16) || !call.AsUtf16(1, &typeU16) || !call.AsBool(2, &on)) return;
  NSString* moduleName = NSStringFromUtf16(modU16);
  NSString* type = NSStringFromUtf16(typeU16);
  if (moduleName.length == 0 || type.length == 0) {
    call.ThrowTypeError("listen needs a module name and an event type");
    return;
  }
  NSString* key = [NSString stringWithFormat:@"%@\n%@", moduleName, type];
  if (on) [hub.listening addObject:key];
  else [hub.listening removeObject:key];
  call.ReturnUndefined();
}

// Call an asynchronous method. The handler runs on the main thread on the spot; it may call resolve
// / reject whenever and on whatever thread it likes
bool ModulesCallAsync(id object, const std::string& name, const std::string& argsJSON,
                      const std::vector<void*>& argPtrs, NacreAsyncDone done) {
  if (![object isKindOfClass:NacreModuleHub.class] || name != "callAsync") return false;
  id decoded = DecodeJSON(argsJSON);
  NSArray* args = [decoded isKindOfClass:NSArray.class] ? decoded : @[];
  id (^at)(NSUInteger) = ^id(NSUInteger index) {
    return index < args.count ? args[index] : nil;
  };
  NSString* moduleName = [at(0) isKindOfClass:NSString.class] ? at(0) : nil;
  NSString* methodName = [at(1) isKindOfClass:NSString.class] ? at(1) : nil;
  NacreModuleSettler* settler =
      [[NacreModuleSettler alloc] initWithLabel:Label(moduleName, methodName) done:done];
  NSDictionary* failure = nil;
  NacreModuleMethodEntry* entry = FindMethod(moduleName, methodName, true, &failure);
  if (entry == nil) {
    [settler fail:failure];
    return true;
  }
  NSArray* arguments = IncomingArguments(at(2), at(3));
  @try {
    ((NacreModuleAsyncMethod)entry.handler)(
        arguments, ^(id value) { [settler resolve:value]; },
        ^(NSError* problem) { [settler reject:problem]; });
  } @catch (NSException* e) {
    [settler fail:ExceptionFailure(Label(moduleName, methodName), e)];
  }
  return true;
}

}  // namespace
}  // namespace nacre_bridge

@interface NacreModulesDomain : NSObject
@end

@implementation NacreModulesDomain
+ (void)load {
  using namespace nacre_bridge;
  nacre::NativeClassDef def;
  def.name = "NativeModules";
  def.super_name = nullptr;
  def.constructable = false;
  def.unconstructable_hint = "is created by the runtime, not by new";
  def.properties = {
      {"names", Modules_names_Get, nullptr, nullptr},
  };
  def.methods = {
      {"__describe", Modules_describe, nullptr},
      {"__callSync", Modules_callSync, nullptr},
      {"__listen", Modules_listen, nullptr},
  };
  def.static_properties = {
      {"__shared", Modules_Static_shared_Get, nullptr, nullptr},
  };
  NacreRegisterNativeClass(std::move(def));

  NacreDomain d;
  d.name = "native-modules";
  d.classes = {NacreModuleHub.class};
  d.callAsync = ModulesCallAsync;
  NacreRegisterDomain(d);
}
@end
