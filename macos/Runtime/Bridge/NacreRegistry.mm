// Domain & native-class registry and dispatchers (macOS).
#import "NacreBridge.h"

#import <objc/message.h>
#import <objc/runtime.h>

#include <algorithm>
#include <cstring>
#include <unordered_map>
#include <vector>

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

struct DomainEntry {
  NacreDomain domain;
  int depth = 0;
};

std::vector<DomainEntry>& Domains() {
  static std::vector<DomainEntry> domains;
  return domains;
}

bool& DomainsSorted() {
  static bool sorted = false;
  return sorted;
}

int ClassDepth(Class cls) {
  int depth = 0;
  for (Class c = cls; c != Nil; c = class_getSuperclass(c)) depth++;
  return depth;
}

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

bool NacreDomainWriteObject(id object, const std::string& name, id value, std::string* error) {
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
  bool sawUnknown = false;
  for (const DomainEntry& e : SortedDomains()) {
    if (e.domain.subscribe == nullptr || !Owns(e, object)) continue;
    NacreSubscribed answer = e.domain.subscribe(object, type, on, error);
    if (answer.kind == NacreSubscribed::Handled) {
      return answer;
    }
    if (answer.kind == NacreSubscribed::UnknownEvent) sawUnknown = true;
  }
  return sawUnknown ? NacreSubscribed::UnknownEvent : NacreSubscribed::NotMine;
}

// ---- Top-level dispatchers used by EngineHost ----

static bool gSawUnknownEnumValue = false;
static NSString* gUnknownEnumValue = nil;

void NacreClearUnknownEnumValue(void) {
  gSawUnknownEnumValue = false;
  gUnknownEnumValue = nil;
}

NSString* NacreTakeUnknownEnumValue(void) {
  if (!gSawUnknownEnumValue) return nil;
  NSString* v = gUnknownEnumValue;
  gSawUnknownEnumValue = false;
  gUnknownEnumValue = nil;
  return v;
}

std::string ReadNativePropertyJSON(id object, const std::string& name) {
  @autoreleasepool {
    NSString* key = @(name.c_str());
    id value = NacreDomainRead(object, key);
    if (value == nil) value = ReadWebSocketProperty(object, key);
    return EncodeJSON(value);
  }
}

void WriteNativeProperty(id object, const std::string& name, const std::string& json,
                         std::string* error, std::string* warning) {
  @autoreleasepool {
    NSString* key = @(name.c_str());
    id value = DecodeJSON(json);
    NacreClearUnknownEnumValue();
    if (!NacreDomainWrite(object, key, value, error) &&
        !WriteWebSocketProperty(object, key, value, error)) {
      *error = [NSString stringWithFormat:@"%@ has no writable property %@",
                                          NSStringFromClass([object class]), key].UTF8String;
    }
    NSString* bad = NacreTakeUnknownEnumValue();
    if (bad != nil && error->empty() && warning != nullptr) {
      *warning = [NSString stringWithFormat:@"ignored unknown enum value \"%@\" for %@",
                                            bad, key].UTF8String;
    }
  }
}

nacre::NativeObjectRef ReadNativeObjectProperty(id object, const std::string& name) {
  return NacreDomainReadObject(object, name);
}

void WriteNativeObjectProperty(id object, const std::string& name, void* value,
                               std::string* error) {
  if (!NacreDomainWriteObject(object, name, (__bridge id)value, error) &&
      error != nullptr && error->empty()) {
    *error = name + " is not a writable object property";
  }
}

std::vector<nacre::NativeObjectRef> ReadNativeObjectArrayProperty(id object,
                                                                 const std::string& name) {
  std::vector<nacre::NativeObjectRef> refs;
  NacreDomainReadObjectArray(object, name, refs);
  return refs;
}

void WriteNativeObjectArrayProperty(id object, const std::string& name,
                                    const std::vector<void*>& values, std::string* error) {
  if (!NacreDomainWriteObjectArray(object, name, values, error) &&
      error != nullptr && error->empty()) {
    *error = name + " is not a writable array property";
  }
}

nacre::NativeObjectRef ReadClassObjectProperty(const std::string& className,
                                               const std::string& name) {
  return NacreDispatchClassObject(className, name);
}

void CallVoidMethod(id object, const std::string& name) {
  NacreDomainCallVoid(object, name);
}

std::string CallMethod(id object, const std::string& name, const std::string& argsJSON,
                       const std::vector<void*>& argPtrs, std::string* error) {
  NSString* sel = @(name.c_str());
  id decoded = DecodeJSON(argsJSON);
  NSArray* args = [decoded isKindOfClass:NSArray.class] ? decoded : @[];
  std::string out;
  if (NacreDomainCall(object, sel, NacreArgs{args, &argPtrs}, &out, error)) return out;
  if (WebSocketCallMethod(object, sel, NacreArgs{args, &argPtrs}, &out, error)) return out;
  return "null";
}

nacre::NativeObjectRef CallObjectMethod(id object, const std::string& name,
                                        const std::string& argsJSON,
                                        const std::vector<void*>& argPtrs,
                                        std::string* error) {
  NSString* sel = @(name.c_str());
  id decoded = DecodeJSON(argsJSON);
  NSArray* args = [decoded isKindOfClass:NSArray.class] ? decoded : @[];
  nacre::NativeObjectRef out;
  NacreDomainCallObject(object, sel, NacreArgs{args, &argPtrs}, &out, error);
  return out;
}

std::vector<nacre::NativeObjectRef> CallObjectArrayMethod(id object, const std::string& name,
                                                          const std::string& argsJSON,
                                                          const std::vector<void*>& argPtrs,
                                                          std::string* error) {
  NSString* sel = @(name.c_str());
  id decoded = DecodeJSON(argsJSON);
  NSArray* args = [decoded isKindOfClass:NSArray.class] ? decoded : @[];
  std::vector<nacre::NativeObjectRef> out;
  NacreDomainCallObjectArray(object, sel, NacreArgs{args, &argPtrs}, &out, error);
  return out;
}

std::string CallClassMethod(const std::string& className, const std::string& name,
                            const std::string& argsJSON,
                            const std::vector<void*>& argPtrs, std::string* error) {
  NSString* sel = @(name.c_str());
  id decoded = DecodeJSON(argsJSON);
  NSArray* args = [decoded isKindOfClass:NSArray.class] ? decoded : @[];
  std::string out;
  NacreArgs pack{args, &argPtrs};
  if (NacreDomainClassCall(className, sel, pack, &out, error)) return out;
  if (IntlCallClassMethod(className, sel, pack, &out, error)) return out;
  return "null";
}

nacre::NativeObjectRef CallClassObjectMethod(const std::string& className,
                                             const std::string& name,
                                             const std::string& argsJSON,
                                             const std::vector<void*>& argPtrs,
                                             std::string* error) {
  NSString* sel = @(name.c_str());
  id decoded = DecodeJSON(argsJSON);
  NSArray* args = [decoded isKindOfClass:NSArray.class] ? decoded : @[];
  nacre::NativeObjectRef out;
  NacreDomainClassCallObject(className, sel, NacreArgs{args, &argPtrs}, &out, error);
  return out;
}

nacre::NativeObjectRef ConstructNative(const std::string& className,
                                       const std::string& argsJSON,
                                       const std::vector<void*>& argPtrs,
                                       std::string* error) {
  id decoded = DecodeJSON(argsJSON);
  NSArray* args = [decoded isKindOfClass:NSArray.class] ? decoded : @[];
  if (className == "WebSocket") {
    return WebSocketConstruct(args.count > 0 ? args[0] : nil, args.count > 1 ? args[1] : nil);
  }
  nacre::NativeObjectRef out;
  NacreDomainConstruct(className, NacreArgs{args, &argPtrs}, &out, error);
  return out;
}

// ---- Synchronous callbacks ----
void NacreSetSyncSinks(NacreSyncAsk ask, NacreBlockCall call) {
  SyncAsk() = [ask copy];
  BlockCall() = [call copy];
}

BOOL NacreEmitEventSync(id object, const char* className, NSString* type, NSString* json,
                        const char* eventClass,
                        const std::vector<NacreEventAttachment>& attachments) {
  NacreSyncAsk ask = SyncAsk();
  if (ask == nil || !NSThread.isMainThread) {
    if (ask != nil) WriteRuntimeLog([NSString stringWithFormat:
        @"sync event \"%@\" dropped: not on the main thread", type]);
    return NO;
  }
  return ask(object, className, type, json, YES, eventClass, attachments);
}

void NacreSetAnswerSink(NacreAnswerAsk ask) { AnswerAsk() = [ask copy]; }

NSString* NacreEmitEventForAnswer(id object, const char* className, NSString* type,
                                  NSString* json, NSString* field, const char* eventClass,
                                  const std::vector<NacreEventAttachment>& attachments) {
  NacreAnswerAsk ask = AnswerAsk();
  if (ask == nil || !NSThread.isMainThread) {
    if (ask != nil) WriteRuntimeLog([NSString stringWithFormat:
        @"event \"%@\" dropped: not on the main thread", type]);
    return nil;
  }
  return ask(object, className, type, json, field, eventClass, attachments);
}

void NacreEmitEventNow(id object, const char* className, NSString* type, NSString* json,
                       const char* eventClass) {
  NacreSyncAsk ask = SyncAsk();
  if (ask == nil || !NSThread.isMainThread) {
    if (ask != nil) WriteRuntimeLog([NSString stringWithFormat:
        @"event \"%@\" dropped: not on the main thread", type]);
    return;
  }
  ask(object, className, type, json, NO, eventClass, {});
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

namespace {
std::vector<NacreSyncResult>& SyncResultStack() {
  static std::vector<NacreSyncResult> stack;
  return stack;
}

std::vector<std::vector<NacreEventAttachment>>& EventAttachmentStack() {
  static std::vector<std::vector<NacreEventAttachment>> stack;
  return stack;
}
}  // namespace

ScopedEventAttachments::ScopedEventAttachments(std::vector<NacreEventAttachment> items) {
  EventAttachmentStack().push_back(std::move(items));
}

ScopedEventAttachments::~ScopedEventAttachments() {
  if (!EventAttachmentStack().empty()) EventAttachmentStack().pop_back();
}

bool TakeActiveEventAttachment(const std::string& field, nacre::NativeObjectRef* out) {
  if (EventAttachmentStack().empty()) return false;
  std::vector<NacreEventAttachment>& frame = EventAttachmentStack().back();
  for (auto it = frame.begin(); it != frame.end(); ++it) {
    if (it->field != field) continue;
    if (it->object != nil) {
      *out = {NacreKeep(it->object), it->className ? it->className : "NSObject"};
    } else {
      *out = {};
    }
    frame.erase(it);
    return true;
  }
  return false;
}

ScopedSyncResult::ScopedSyncResult() { SyncResultStack().push_back({}); }

ScopedSyncResult::~ScopedSyncResult() {
  if (!SyncResultStack().empty()) SyncResultStack().pop_back();
}

const NacreSyncResult& ScopedSyncResult::Result() const { return SyncResultStack().back(); }

void WriteActiveSyncResult(nacre::NativeCall& call) {
  if (SyncResultStack().empty()) return;
  NacreSyncResult& out = SyncResultStack().back();
  out = NacreSyncResult{};
  if (call.ArgCount() == 0) {
    out.kind = NacreSyncResult::Kind::Undefined;
    return;
  }
  nacre::JsValue v = call.Arg(0);
  if (call.IsNullOrUndefined(0)) {
    out.kind = call.DescribeValue(v) == "null" ? NacreSyncResult::Kind::Null
                                               : NacreSyncResult::Kind::Undefined;
    return;
  }
  if (call.IsBoolValue(v)) {
    bool b = false;
    call.AsBool(0, &b);
    out.kind = NacreSyncResult::Kind::Bool;
    out.boolValue = b;
    return;
  }
  if (call.IsNumberValue(v)) {
    double d = 0.0;
    call.AsDoubleValue(v, "callback result", &d);
    out.kind = NacreSyncResult::Kind::Number;
    out.numberValue = d;
    out.intValue = static_cast<int64_t>(d);
    return;
  }
  void* ptr = call.RawNativePtr(v);
  out.kind = NacreSyncResult::Kind::Object;
  out.objectValue = ptr != nullptr ? (__bridge id)ptr : nil;
}

// ---- Event outlet ----
void NacreSetEventSink(NacreEventSink sink) { EventSink() = [sink copy]; }

void NacreEmitEvent(id object, const char* className, NSString* type) {
  NacreEventSink sink = EventSink();
  if (sink != nil) sink(object, className, type, nil, nil, nullptr, nullptr, {});
}

void NacreEmitEventWithJSON(id object, const char* className, NSString* type,
                            NSString* json, const char* eventClass,
                            const std::vector<NacreEventAttachment>& attachments) {
  NacreEventSink sink = EventSink();
  if (sink != nil) {
    sink(object, className, type, json ?: @"null", nil, nullptr, eventClass, attachments);
  }
}

void NacreEmitEventWithObject(id object, const char* className, NSString* type,
                              id payload, const char* payloadClass, const char* eventClass) {
  NacreEventSink sink = EventSink();
  if (sink != nil) sink(object, className, type, nil, payload, payloadClass, eventClass, {});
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
