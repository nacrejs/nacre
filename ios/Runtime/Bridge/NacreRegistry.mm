// The registry of capability domains.
//
// A dispatch chain hard-coded in the core as a series of ifs (`if (KeychainCallAsync(…)) return;`)
// would force the core to know every capability's name, and capabilities could never be split out.
// But "capabilities can be split out" is a requirement of the delivery model: an app that does not
// use Keychain should neither link Security nor declare anything for it.
//
// So it is a runtime table instead: each capability puts its function pointers in from its own
// +load, and the core just asks each in turn whether it claims the call. The core does not know the
// name of a single capability.
//
// The table is a static local inside a function, not a file-level global object: **+load runs
// before global objects are constructed**, so a global would hit the static initialization order
// problem (registering into a vector not yet constructed, which is then cleared by its
// construction, without a word). A function-local static is constructed on first call, so it does
// not have this problem.
#import "NacreBridge.h"

#import <objc/message.h>
#import <objc/runtime.h>

#include <algorithm>
#include <cstring>
#include <unordered_map>
#import <vector>

// The object actually placed in the delegate slot: it implements no delegate method itself, and
// forwards whatever the system asks about to the first party that implements it (see the notes on
// NacreAddDelegatePart in NacreExtension.h).
//
// Forwarding goes through forwardingTargetForSelector:, the cheapest tier of message forwarding: no
// NSInvocation is built, the message is simply resent to another receiver. scrollViewDidScroll:
// arrives every frame, so this matters.
@interface NacreDelegateMux : NSObject
@property(nonatomic, strong) NSMutableArray* parts;
@end

@implementation NacreDelegateMux

- (id)partFor:(SEL)selector {
  for (id part in self.parts) {
    if ([part respondsToSelector:selector]) return part;
  }
  return nil;
}

// UIKit uses this at the moment the delegate is set to ask "which methods are implemented" and
// records the answer
- (BOOL)respondsToSelector:(SEL)selector {
  return [super respondsToSelector:selector] || [self partFor:selector] != nil;
}

- (id)forwardingTargetForSelector:(SEL)selector {
  return [self partFor:selector];
}

- (BOOL)conformsToProtocol:(Protocol*)protocol {
  if ([super conformsToProtocol:protocol]) return YES;
  for (id part in self.parts) {
    if ([part conformsToProtocol:protocol]) return YES;
  }
  return NO;
}

@end

static const void* kNacreDelegateMuxKey = &kNacreDelegateMuxKey;

namespace nacre_bridge {

// Set delegate again: clear it and put it back, so UIKit asks again which methods are implemented
// (setting the same object again is treated as unchanged and skipped by some classes)
static void ResetDelegate(id object, id delegate) {
  SEL setter = @selector(setDelegate:);
  if (![object respondsToSelector:setter]) return;
  auto send = (void (*)(id, SEL, id))objc_msgSend;
  send(object, setter, nil);
  if (delegate != nil) send(object, setter, delegate);
}

void NacreAddDelegatePart(id object, id part) {
  if (object == nil || part == nil) return;
  NacreDelegateMux* mux = objc_getAssociatedObject(object, kNacreDelegateMuxKey);
  if (mux == nil) {
    mux = [NacreDelegateMux new];
    mux.parts = [NSMutableArray array];
    objc_setAssociatedObject(object, kNacreDelegateMuxKey, mux,
                             OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  }
  if ([mux.parts indexOfObjectIdenticalTo:part] != NSNotFound) return;
  [mux.parts addObject:part];
  ResetDelegate(object, mux);
}

void NacreRemoveDelegatePart(id object, id part) {
  if (object == nil || part == nil) return;
  NacreDelegateMux* mux = objc_getAssociatedObject(object, kNacreDelegateMuxKey);
  if (mux == nil) return;
  const NSUInteger at = [mux.parts indexOfObjectIdenticalTo:part];
  if (at == NSNotFound) return;
  [mux.parts removeObjectAtIndex:at];
  if (mux.parts.count == 0) {
    ResetDelegate(object, nil);
    objc_setAssociatedObject(object, kNacreDelegateMuxKey, nil,
                             OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  } else {
    ResetDelegate(object, mux);
  }
}

namespace {

std::vector<NacreAsyncMethodHandler>& AsyncMethodHandlers() {
  static std::vector<NacreAsyncMethodHandler> handlers;
  return handlers;
}

std::vector<NacreClassObjectHandler>& ClassObjectHandlers() {
  static std::vector<NacreClassObjectHandler> handlers;
  return handlers;
}

std::vector<Class>& BuiltinPartAnchors() {
  static std::vector<Class> anchors;
  return anchors;
}

// ---- Domains ----
struct DomainEntry {
  NacreDomain domain;
  int depth = 0;   // the deepest inheritance level among the classes it handles, for sorting
};

std::vector<DomainEntry>& Domains() {
  static std::vector<DomainEntry> domains;
  return domains;
}

// Registration happens in +load (in no fixed order), so sorting is deferred to the first dispatch
bool& DomainsSorted() {
  static bool sorted = false;
  return sorted;
}

int ClassDepth(Class cls) {
  int depth = 0;
  for (Class c = cls; c != Nil; c = class_getSuperclass(c)) depth++;
  return depth;
}

// Order of asking: deeper inheritance first (subclasses before superclasses), ties broken by name.
// Neither depends on the order of +load, so it is the same on every launch and every device.
const std::vector<DomainEntry>& SortedDomains() {
  std::vector<DomainEntry>& domains = Domains();
  if (!DomainsSorted()) {
    std::stable_sort(domains.begin(), domains.end(),
                     [](const DomainEntry& a, const DomainEntry& b) {
                       if (a.depth != b.depth) return a.depth > b.depth;
                       return std::strcmp(a.domain.name, b.domain.name) < 0;
                     });
    DomainsSorted() = true;
  }
  return domains;
}

// Whether this domain's instance channel handles this object
bool Owns(const DomainEntry& entry, id object) {
  for (Class cls : entry.domain.classes) {
    if ([object isKindOfClass:cls]) return true;
  }
  return false;
}

NacreEventSink __strong& EventSink() {
  static NacreEventSink sink = nil;
  return sink;
}

NacreSyncAsk __strong& SyncAsk() {
  static NacreSyncAsk ask = nil;
  return ask;
}

NacreAnswerAsk __strong& AnswerAsk() {
  static NacreAnswerAsk ask = nil;
  return ask;
}

NacreBlockCall __strong& BlockCall() {
  static NacreBlockCall call = nil;
  return call;
}

struct NativeExtendEntry {
  const char* className = nullptr;
  std::vector<nacre::NativePropertyDef> properties;
  std::vector<nacre::NativeMethodDef> methods;
  std::vector<nacre::NativePropertyDef> staticProperties;
  std::vector<nacre::NativeMethodDef> staticMethods;
};

std::vector<nacre::NativeClassDef>& RegisteredNativeClasses() {
  static auto* list = new std::vector<nacre::NativeClassDef>();
  return *list;
}

std::vector<NativeExtendEntry>& RegisteredNativeExtensions() {
  static auto* list = new std::vector<NativeExtendEntry>();
  return *list;
}

int NativeClassDepth(const std::string& name,
                     const std::unordered_map<std::string, std::string>& parents, int guard = 0) {
  if (guard > 64) return 0;
  auto it = parents.find(name);
  if (it == parents.end() || it->second.empty() || it->second == "EventTarget") return 0;
  return 1 + NativeClassDepth(it->second, parents, guard + 1);
}

}  // namespace

void NacreRegisterNativeClass(nacre::NativeClassDef def) {
  if (def.name == nullptr || def.name[0] == '\0') return;
  RegisteredNativeClasses().push_back(std::move(def));
}

void NacreExtendNativeClass(const char* className,
                            std::vector<nacre::NativePropertyDef> properties,
                            std::vector<nacre::NativeMethodDef> methods,
                            std::vector<nacre::NativePropertyDef> staticProperties,
                            std::vector<nacre::NativeMethodDef> staticMethods) {
  if (className == nullptr || className[0] == '\0') return;
  RegisteredNativeExtensions().push_back({className, std::move(properties), std::move(methods),
                                          std::move(staticProperties), std::move(staticMethods)});
}

void NacreInstallNativeClasses(nacre::Engine* engine) {
  if (engine == nullptr) return;
  const auto& classes = RegisteredNativeClasses();
  if (!classes.empty()) {
    std::unordered_map<std::string, std::string> parents;
    for (const auto& cls : classes) {
      if (cls.name && cls.super_name) parents[cls.name] = cls.super_name;
    }
    std::vector<size_t> order(classes.size());
    for (size_t i = 0; i < classes.size(); i++) order[i] = i;
    std::stable_sort(order.begin(), order.end(), [&](size_t a, size_t b) {
      return NativeClassDepth(classes[a].name, parents) <
             NativeClassDepth(classes[b].name, parents);
    });
    for (size_t i : order) engine->RegisterClass(classes[i]);
  }
  for (const auto& ext : RegisteredNativeExtensions()) {
    engine->ExtendClass(ext.className, ext.properties, ext.methods, ext.staticProperties,
                        ext.staticMethods);
  }
}

void NacreRegisterDomain(const NacreDomain& domain) {
  if (domain.name == nullptr) return;
  DomainEntry entry;
  entry.domain = domain;
  for (Class cls : domain.classes) entry.depth = std::max(entry.depth, ClassDepth(cls));
  Domains().push_back(entry);
  DomainsSorted() = false;
}

id NacreDomainRead(id object, NSString* key) {
  for (const DomainEntry& e : SortedDomains()) {
    if (e.domain.read == nullptr || !Owns(e, object)) continue;
    id value = e.domain.read(object, key);
    if (value != nil) return value;
  }
  return nil;
}

bool NacreDomainWrite(id object, NSString* key, id value, std::string* error) {
  for (const DomainEntry& e : SortedDomains()) {
    if (e.domain.write == nullptr || !Owns(e, object)) continue;
    if (e.domain.write(object, key, value, error)) return true;
  }
  return false;
}

nacre::NativeObjectRef NacreDomainReadObject(id object, const std::string& name) {
  for (const DomainEntry& e : SortedDomains()) {
    if (e.domain.readObject == nullptr || !Owns(e, object)) continue;
    nacre::NativeObjectRef ref = e.domain.readObject(object, name);
    if (!ref.class_name.empty()) return ref;
  }
  return {};
}

bool NacreDomainWriteObject(id object, const std::string& name, id value,
                            std::string* error) {
  for (const DomainEntry& e : SortedDomains()) {
    if (e.domain.writeObject == nullptr || !Owns(e, object)) continue;
    if (e.domain.writeObject(object, name, value, error)) return true;
  }
  return false;
}

void NacreDomainReadObjectArray(id object, const std::string& name,
                                std::vector<nacre::NativeObjectRef>& refs) {
  for (const DomainEntry& e : SortedDomains()) {
    if (e.domain.readObjectArray == nullptr || !Owns(e, object)) continue;
    e.domain.readObjectArray(object, name, refs);
  }
}

bool NacreDomainWriteObjectArray(id object, const std::string& name,
                                 const std::vector<void*>& values, std::string* error) {
  for (const DomainEntry& e : SortedDomains()) {
    if (e.domain.writeObjectArray == nullptr || !Owns(e, object)) continue;
    if (e.domain.writeObjectArray(object, name, values, error)) return true;
  }
  return false;
}

bool NacreDomainCallVoid(id object, const std::string& name) {
  for (const DomainEntry& e : SortedDomains()) {
    if (e.domain.callVoid == nullptr || !Owns(e, object)) continue;
    if (e.domain.callVoid(object, name)) return true;
  }
  return false;
}

bool NacreDomainCall(id object, NSString* sel, const NacreArgs& args, std::string* out,
                     std::string* error) {
  for (const DomainEntry& e : SortedDomains()) {
    if (e.domain.call == nullptr || !Owns(e, object)) continue;
    if (e.domain.call(object, sel, args, out, error)) return true;
  }
  return false;
}

bool NacreDomainCallObject(id object, NSString* sel, const NacreArgs& args,
                           nacre::NativeObjectRef* out, std::string* error) {
  for (const DomainEntry& e : SortedDomains()) {
    if (e.domain.callObject == nullptr || !Owns(e, object)) continue;
    if (e.domain.callObject(object, sel, args, out, error)) return true;
  }
  return false;
}

bool NacreDomainCallObjectArray(id object, NSString* sel, const NacreArgs& args,
                                std::vector<nacre::NativeObjectRef>* out,
                                std::string* error) {
  for (const DomainEntry& e : SortedDomains()) {
    if (e.domain.callObjectArray == nullptr || !Owns(e, object)) continue;
    if (e.domain.callObjectArray(object, sel, args, out, error)) return true;
  }
  return false;
}

bool NacreDomainConstruct(const std::string& className, const NacreArgs& args,
                          nacre::NativeObjectRef* out, std::string* error) {
  for (const DomainEntry& e : SortedDomains()) {
    if (e.domain.construct == nullptr) continue;
    if (e.domain.construct(className, args, out, error)) return true;
  }
  return false;
}

bool NacreDomainClassCall(const std::string& className, NSString* sel,
                          const NacreArgs& args, std::string* out, std::string* error) {
  for (const DomainEntry& e : SortedDomains()) {
    if (e.domain.classCall == nullptr) continue;
    if (e.domain.classCall(className, sel, args, out, error)) return true;
  }
  return false;
}

bool NacreDomainClassCallObject(const std::string& className, NSString* sel,
                                const NacreArgs& args, nacre::NativeObjectRef* out,
                                std::string* error) {
  for (const DomainEntry& e : SortedDomains()) {
    if (e.domain.classCallObject == nullptr) continue;
    if (e.domain.classCallObject(className, sel, args, out, error)) return true;
  }
  return false;
}

NacreSubscribed NacreDomainSubscribe(id object, NSString* type, BOOL on, std::string* error) {
  for (const DomainEntry& e : SortedDomains()) {
    if (e.domain.subscribe == nullptr || !Owns(e, object)) continue;
    NacreSubscribed answer = e.domain.subscribe(object, type, on, error);
    if (answer.kind != NacreSubscribed::NotMine) return answer;
  }
  return false;
}

// ---- Synchronous callbacks ----
void NacreSetSyncSinks(NacreSyncAsk ask, NacreBlockCall call) {
  SyncAsk() = [ask copy];
  BlockCall() = [call copy];
}

BOOL NacreEmitEventSync(id object, const char* className, NSString* type, NSString* json,
                        const char* eventClass) {
  NacreSyncAsk ask = SyncAsk();
  // Not on the main thread: do not enter JS, since JS only runs on the main thread. Treat it as
  // "yes" and log a line
  if (ask == nil || !NSThread.isMainThread) {
    if (ask != nil) WriteRuntimeLog([NSString stringWithFormat:
        @"sync event \"%@\" dropped: not on the main thread", type]);
    return NO;
  }
  return ask(object, className, type, json, YES, eventClass);
}

void NacreSetAnswerSink(NacreAnswerAsk ask) { AnswerAsk() = [ask copy]; }

NSString* NacreEmitEventForAnswer(id object, const char* className, NSString* type,
                                  NSString* json, NSString* field, const char* eventClass) {
  NacreAnswerAsk ask = AnswerAsk();
  if (ask == nil || !NSThread.isMainThread) {
    if (ask != nil) WriteRuntimeLog([NSString stringWithFormat:
        @"event \"%@\" dropped: not on the main thread", type]);
    return nil;
  }
  return ask(object, className, type, json, field, eventClass);
}

void NacreEmitEventNow(id object, const char* className, NSString* type, NSString* json,
                       const char* eventClass) {
  NacreSyncAsk ask = SyncAsk();
  if (ask == nil || !NSThread.isMainThread) {
    if (ask != nil) WriteRuntimeLog([NSString stringWithFormat:
        @"event \"%@\" dropped: not on the main thread", type]);
    return;
  }
  ask(object, className, type, json, NO, eventClass);
}

void NacreCallBlock(NSInteger blockId, NSString* argsJSON) {
  NacreBlockCall call = BlockCall();
  if (call == nil) return;
  if (!NSThread.isMainThread) {
    WriteRuntimeLog(@"sync block call dropped: not on the main thread");
    return;
  }
  call(blockId, argsJSON ?: @"[]", NO);
}

void NacreCallBlockLater(NSInteger blockId, NSString* argsJSON) {
  NacreBlockCall call = BlockCall();
  if (call != nil) call(blockId, argsJSON ?: @"[]", YES);
}

// ---- Event outlet ----
void NacreSetEventSink(NacreEventSink sink) { EventSink() = [sink copy]; }

void NacreEmitEvent(id object, const char* className, NSString* type) {
  NacreEventSink sink = EventSink();
  if (sink != nil) sink(object, className, type, nil, nil, nullptr, nullptr);
}

void NacreEmitEventWithJSON(id object, const char* className, NSString* type,
                            NSString* json, const char* eventClass) {
  NacreEventSink sink = EventSink();
  if (sink != nil) sink(object, className, type, json ?: @"null", nil, nullptr, eventClass);
}

void NacreEmitEventWithObject(id object, const char* className, NSString* type,
                              id payload, const char* payloadClass, const char* eventClass) {
  NacreEventSink sink = EventSink();
  if (sink != nil) sink(object, className, type, nil, payload, payloadClass, eventClass);
}

void NacreRegisterAsyncMethodHandler(NacreAsyncMethodHandler handler) {
  if (handler != nullptr) AsyncMethodHandlers().push_back(handler);
}

void NacreRegisterClassObjectHandler(NacreClassObjectHandler handler) {
  if (handler != nullptr) ClassObjectHandlers().push_back(handler);
}

void NacreRegisterBuiltinParts(Class anchor) {
  if (anchor != Nil) BuiltinPartAnchors().push_back(anchor);
}

NSArray<NSBundle*>* NacreRegisteredPartBundles() {
  NSMutableArray<NSBundle*>* bundles = [NSMutableArray array];
  for (Class anchor : BuiltinPartAnchors()) {
    NSBundle* bundle = [NSBundle bundleForClass:anchor];
    if (bundle != nil && ![bundles containsObject:bundle]) [bundles addObject:bundle];
  }
  // The order of +load is decided by link order and is not deterministic, while parts should run in
  // the same order every time; otherwise "occasionally wrong" bugs would be impossible to track
  // down. Sort by package name
  [bundles sortUsingComparator:^NSComparisonResult(NSBundle* a, NSBundle* b) {
    return [a.bundlePath.lastPathComponent compare:b.bundlePath.lastPathComponent];
  }];
  return bundles;
}

bool NacreDispatchAsyncMethod(id object, const std::string& name, const std::string& argsJSON,
                              const std::vector<void*>& argPtrs, NacreAsyncDone done) {
  for (NacreAsyncMethodHandler handler : AsyncMethodHandlers()) {
    if (handler(object, name, argsJSON, argPtrs, done)) return true;
  }
  for (const DomainEntry& e : SortedDomains()) {
    if (e.domain.callAsync == nullptr || !Owns(e, object)) continue;
    if (e.domain.callAsync(object, name, argsJSON, argPtrs, done)) return true;
  }
  return false;
}

nacre::NativeObjectRef NacreDispatchClassObject(const std::string& className,
                                                const std::string& name) {
  for (NacreClassObjectHandler handler : ClassObjectHandlers()) {
    nacre::NativeObjectRef ref = handler(className, name);
    if (!ref.class_name.empty()) return ref;
  }
  for (const DomainEntry& e : SortedDomains()) {
    if (e.domain.classObject == nullptr) continue;
    nacre::NativeObjectRef ref = e.domain.classObject(className, name);
    if (!ref.class_name.empty()) return ref;
  }
  return {};
}

}  // namespace nacre_bridge
