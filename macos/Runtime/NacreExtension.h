// The interface for capability packages.
//
// For a capability (Keychain, later Face ID, the camera…) to be split into its own framework, its
// native code can no longer #import the core's internal header NacreBridge.h: that holds the core's
// own dispatch tables and hundreds of declarations, and changes all the time. This header is **the
// minimal set carved out of it**: forced out by Keychain, it is everything from the core that
// Keychain uses.
//
// **App teams and third parties bringing in their own native code don't use this header**; they use
// the public NacreModule.h (a name, a set of methods and events, writable in ObjC and Swift). This
// header is for "exposing a native class completely to JS": binding classes ourselves and building
// capability packages.
//
// Usage (in the capability's own .mm):
//
//     #import <Nacre/NacreExtension.h>
//
//     @implementation MyCapabilityRegistration
//     + (void)load {
//       nacre_bridge::NacreRegisterAsyncMethodHandler(MyCallAsync);
//       nacre_bridge::NacreRegisterClassObjectHandler(MyClassObject);
//       nacre_bridge::NacreRegisterBuiltinParts(self);
//     }
//     @end
//
// This is an ObjC++ header (it has std::string), so Swift can't read it. Its visibility in the
// framework is private: it goes into PrivateHeaders, not the umbrella header, so ordinary hosts
// don't see it.
#pragma once

#import <Foundation/Foundation.h>

#include <string>
#include <vector>

#include "NativeBinding.h"
#include "NativeObjectRef.h"

// Nullability: unmarked pointers below are all "never null"; the ones that may be null are marked
// _Nullable one by one.
// Once a header marks even one, the compiler requires all of them to be marked; with only a few
// marked, every file including this header reports "missing nullability" for each one, more than
// eight thousand warnings per build of the 8 capability packages
NS_ASSUME_NONNULL_BEGIN

// Hands an ObjC object over as the raw pointer in a NativeObjectRef **while keeping it alive
// through the handover**.
//
// NativeObjectRef is just "pointer + class name" and doesn't own the object; what really owns it is
// the engine's WrapNative, which calls CFRetain only after it receives the pointer. Nobody owns it
// in between. Writing `{(__bridge void*)view.backgroundColor, "UIColor"}` is wrong: `__bridge`
// doesn't transfer ownership, and `view.backgroundColor` returns a temporary that ARC may release
// as soon as the statement ends, so what is handed over is a dangling pointer.
//
// **It never crashes in Debug, and always crashes in Release.** Without optimization the temporary
// stays in the autorelease pool (ARC's return-value handshake doesn't happen at -O0) and happens to
// live until the end of this run loop turn; with optimization it is destroyed immediately.
// Acceptance tests run only in Debug wouldn't catch it, while the delivered xcframework is Release:
// reading `box.backgroundColor` would crash.
//
// The fix is to put it into the autorelease pool explicitly: the object lives at least until the
// current pool drains. JS calls into the host synchronously, so everything from returning here to
// WrapNative owning it happens within the lifetime of the same pool.
//
// There is no case-by-case judgment of "does anyone else own this property's object": that is a
// UIKit implementation detail that may change with any system version. So every NativeObjectRef is
// created through here; check-api.sh watches that no bare (__bridge void*) creeps back in.
//
// It **doesn't handle anything across turns**: when an object is only used on a later turn of the
// main queue (deferred dispatch, asynchronous resolution), let the block capture the object itself
// and create the ref inside the block; see emitEvent:from:className:then: in NacreRuntime.mm.
static inline void* _Nullable NacreKeep(id _Nullable object) {
  return object != nil ? (void*)CFAutorelease(CFBridgingRetain(object)) : nullptr;
}

// Blob: the JS side only gets a handle; the bytes stay here in an NSData.
//
// Chrome needs cross-process transfer, UUIDs and quota management for this, because its data lives
// in the browser process and JS in the renderer process. We are in one process and hold the pointer
// directly; and this wrapper mechanism is already running: UIView and UIColor are both "small
// JS-side wrapper + real data on the native side + table of weak handles".
@interface NacreBlob : NSObject
@property(nonatomic, strong) NSData* data;
@property(nonatomic, copy) NSString* type;
@end

// The result of an asynchronous call. The four ways of settling correspond to Engine's four Settle*
// functions, and it settles only once.
// Every capability that "does the work in the background and then settles" uses it (file I/O,
// Keychain…).
// ObjC declarations can only be at global scope, so like NacreBlob it sits outside the namespace.
@interface NacreAsyncResult : NSObject
@property(nonatomic) BOOL isError;
@property(nonatomic, copy, nullable) NSString* errorName;
@property(nonatomic, copy, nullable) NSString* errorMessage;
/// The raw NSError values, for the facts that the name mapping doesn't cover
@property(nonatomic) NSInteger errorCode;
@property(nonatomic, copy, nullable) NSString* errorDomain;
/// non-nil -> SettleJSON
@property(nonatomic, strong, nullable) id json;
/// non-nil -> SettleBytes (zero-copy)
@property(nonatomic, strong, nullable) NSData* bytes;
/// otherwise -> SettleBool
@property(nonatomic) BOOL boolValue;
@end

typedef void (^NacreAsyncDone)(NacreAsyncResult* result);

namespace nacre_bridge {

// ---- JSON ----
inline NSString* NSStringFromUtf16(const std::u16string& s) {
  return [NSString stringWithCharacters:reinterpret_cast<const unichar*>(s.data())
                                 length:static_cast<NSUInteger>(s.size())];
}

inline std::u16string Utf16FromNSString(NSString* _Nullable s) {
  if (s == nil || s.length == 0) return {};
  std::u16string out(static_cast<size_t>(s.length), 0);
  [s getCharacters:reinterpret_cast<unichar*>(out.data())
             range:NSMakeRange(0, s.length)];
  return out;
}

// Values crossing the bridge are all JSON text. Capabilities use this to decode the argsJSON they
// receive
id _Nullable DecodeJSON(const std::string& json);
// The other direction: encodes a value as JSON text (the call channel's *out, the data events
// carry). The top level may be a string, number or boolean; nil encodes as null; things JSON can't
// represent (NSDate and the like) are first replaced with something it can, and anything that can't
// be encoded gives "null" without throwing
std::string EncodeJSON(id _Nullable value);

// ---- Reading arguments: the native layer only accepts values of the exact type ----
//
// The division of work: all conversion is done on the JS side, and native doesn't guess or convert.
// The three Require* below only check: when the type isn't the one required they write a sentence
// into error and return false.
//
// Normal use never reaches these errors (the built-in scripts have already converted the values);
// reaching one means the runtime itself missed a conversion, and the error points straight at which
// property or method.
bool RequireNumber(id _Nullable value, NSString* what, std::string* error);    // a finite number, not a boolean
bool RequireInteger(id _Nullable value, NSString* what, std::string* error);   // the above + no fractional part
bool RequireBool(id _Nullable value, NSString* what, std::string* error);      // only true / false

// The return value when reading an argument fails. Becomes the "empty value" of any return type;
// for functions returning bool / BOOL it is true: their convention is "returning true means I
// claimed it", and this did claim it, just with an error.
struct NacreFail {
  operator bool() const { return true; }
  template <class T> operator T() const { return T{}; }
};

// Usage:  view.alpha = NACRE_NUM(value, key);
//         [UIFont systemFontOfSize:NACRE_NUM(arg(0), sel)]
//
// Requires `std::string* error` in the current scope. When the type is wrong it **returns directly
// from the enclosing function** (return is allowed inside a GNU statement expression), so the
// native call after it never runs at all; it is not "call once with 0, then report an error".
//
// These three macros are here rather than only in the core's internal header so that capability
// packages can use them instead of each working around it (checking types themselves, calling
// NSJSONSerialization themselves).
#define NACRE_NUM(v, what)                                                    \
  ({                                                                          \
    id _nv = (v);                                                             \
    if (!nacre_bridge::RequireNumber(_nv, (what), error))                     \
      return nacre_bridge::NacreFail();                                       \
    [_nv doubleValue];                                                        \
  })
#define NACRE_INT(v, what)                                                    \
  ({                                                                          \
    id _nv = (v);                                                             \
    if (!nacre_bridge::RequireInteger(_nv, (what), error))                    \
      return nacre_bridge::NacreFail();                                       \
    [_nv integerValue];                                                       \
  })
#define NACRE_BOOL(v, what)                                                   \
  ({                                                                          \
    id _nv = (v);                                                             \
    if (!nacre_bridge::RequireBool(_nv, (what), error))                       \
      return nacre_bridge::NacreFail();                                       \
    [_nv boolValue];                                                          \
  })

// ---- Enums ----
// The name <-> value mapping can only live in the native layer: values follow the ABI
// (NSTextAlignment's Center is 1 on iOS and 2 on macOS), so mapping by index in JS would break on
// another platform.
NSString* JoinEnumNames(NSDictionary<NSString*, NSNumber*>* table);

// The two enum-table macros are in the header so that each capability domain can be its own .mm,
// the same rule as splitting the dispatch tables: files by capability domain, and only declarations
// are shared.
#define NACRE_ENUM_MAP(FuncName, Type, ...)                                   \
  static NSDictionary<NSString*, NSNumber*>* FuncName##Table(void) {          \
    static NSDictionary<NSString*, NSNumber*>* table;                         \
    static dispatch_once_t once;                                              \
    dispatch_once(&once, ^{ table = @{__VA_ARGS__}; });                       \
    return table;                                                             \
  }                                                                           \
  BOOL FuncName##FromName(NSString* name, Type* out) {                        \
    if (![name isKindOfClass:NSString.class]) return NO;                      \
    NSNumber* v = FuncName##Table()[name];                                    \
    if (v == nil) return NO;                                                  \
    *out = (Type)v.integerValue;                                              \
    return YES;                                                               \
  }                                                                           \
  NSString* NameFor##FuncName(Type value) {                                   \
    NSDictionary<NSString*, NSNumber*>* table = FuncName##Table();            \
    for (NSString* key in table) {                                            \
      if (table[key].integerValue == (NSInteger)value) return key;            \
    }                                                                         \
    return nil;                                                               \
  }                                                                           \
  NSString* NamesFor##FuncName(void) { return JoinEnumNames(FuncName##Table()); }

// For when only a declaration is needed, without a definition (the definition is in another .mm).
// Not needed if NACRE_ENUM_MAP was already written in the same file
#define NACRE_ENUM_DECL(FuncName, Type)                 \
  BOOL FuncName##FromName(NSString* name, Type* out);   \
  NSString* NameFor##FuncName(Type value);              \
  NSString* NamesFor##FuncName(void);

/// Error message for a wrong enum value, listing all the allowed values
std::string EnumError(NSString* what, id _Nullable given, NSString* choices);

static inline std::string NacreUTF8(NSString* _Nullable s) {
  const char* utf8 = s.UTF8String;
  return utf8 != nullptr ? std::string(utf8) : std::string();
}

/// A synchronous error (the sentence written into error) throws TypeError by default. To throw
/// another class, wrap it with this:
///   *error = NacreNamedError(@"RangeError", message);
///   *error = NacreNamedError(@"InvalidStateError", message);   // DOMException
/// The leading \x01 is a marker the engine recognizes (kNamedErrorMarker in core/engine/Engine.h)
static inline std::string NacreNamedError(NSString* _Nullable name, NSString* _Nullable message) {
  return std::string(1, '\x01') + NacreUTF8(name) + '\x01' + NacreUTF8(message);
}
// ---- Registering capability domains ----
//
// A hard-coded chain of ifs (one function per capability domain, asked in order "do you claim
// this") can't survive capabilities being split into separate frameworks: the core must no longer
// know the name Keychain. So the chain is a runtime table.
//
// Registration happens in the capability's own +load: it is always called once the framework is
// embedded, and the host **writes no code at all**. This is a rule of the delivery model: the host
// shell is designed never to need changes, and third-party native SDKs come in through the
// registration mechanism.
//
// The registries are function-local statics, so calling them during +load is safe (they are
// constructed on first use). Registration order is set by link order and isn't deterministic, but
// the classes each capability domain claims don't overlap, so order doesn't matter; the same
// conclusion as when the property dispatch table was split.
using NacreAsyncMethodHandler = bool (*)(id, const std::string&, const std::string&,
                                         const std::vector<void*>&, NacreAsyncDone);
using NacreClassObjectHandler = nacre::NativeObjectRef (*)(const std::string&,
                                                           const std::string&);
void NacreRegisterAsyncMethodHandler(NacreAsyncMethodHandler handler);
void NacreRegisterClassObjectHandler(NacreClassObjectHandler handler);

// ---- A capability's own built-in scripts ----
//
// A capability's JS half (class definitions, properties installed on application) lives in its own
// package: <capability>.framework/Builtin/parts/*.js, written the same way as the core's parts:
// each whole file is a function expression (function (ctx) { … }).
//
// The runtime runs them in order **after all of the core's parts have run**, with the same ctx, so
// everything the core exports (defineNativeClass, own, Application…) is available.
//
// Pass a class from this framework as the anchor, and the runtime finds the bundle with
// bundleForClass:. A class rather than an NSBundle, so that +load has less to do.
void NacreRegisterBuiltinParts(Class anchor);

// ---- Argument pack for method calls ----
// Scalars are in values (decoded from JSON, with null at object positions), and objects are in ptrs
// at the same indices.
struct NacreArgs {
  NSArray* _Nullable values;
  const std::vector<void*>* _Nullable ptrs;
  id _Nullable value(NSUInteger i) const {
    return values != nil && i < values.count ? values[i] : nil;
  }
  id _Nullable object(size_t i) const {
    return ptrs != nullptr && i < ptrs->size() ? (__bridge id)(*ptrs)[i] : nil;
  }
};

// ---- One table per domain ----
//
// What binding a group of classes (a "domain") takes: write a .mm, fill in an NacreDomain with this
// domain's handlers for each channel, and register it in its own +load. **Not a single character of
// the core's dispatcher, internal header or NacreRuntime.mm needs to change**, so that several
// groups of classes can be bound at the same time without conflicts.
//
//     @interface NacreSwitchDomain : NSObject
//     @end
//     @implementation NacreSwitchDomain
//     + (void)load {
//       nacre_bridge::NacreDomain d;
//       d.name = "switch";
//       d.classes = {UISwitch.class};
//       d.read = ReadSwitchProperty;
//       d.write = WriteSwitchProperty;
//       d.construct = SwitchConstruct;
//       nacre_bridge::NacreRegisterDomain(d);
//     }
//     @end
//
// Each channel follows the same convention as the per-domain functions in the core: "do you claim
// this":
//
//   read              returns nil for a name it doesn't know
//   write             returns YES when it handled it (wrote it, or filled in error)
//   readObject        an empty class_name means it doesn't know it
//   readObjectArray   only appends to refs; there is no "who claims it first"
//   the other bools   return true when handled (done, or filled in error)
//
// Leave unused channels empty. The dispatcher **asks the registered domains first, then goes
// through the core's own chain of ifs**.
//
// classes lists the classes this domain's instance channels serve: if the object is none of them
// (nor a subclass), this domain's instance channels are never asked. Adding members to an existing
// class also means listing that class here (the gesture domain lists UIView, because
// addGestureRecognizer: is a UIView method); whether a name is recognized is up to the handler. The
// three class-level channels (construct / classCall… / classObject) are routed by class name and
// ignore classes.
//
// When several domains claim the same object, the order of asking is deterministic: deeper
// inheritance first (subclasses before superclasses), equal depth sorted by name. It doesn't depend
// on +load order.
// The answer of a subscription handler.
//
//   NotMine       this object isn't mine; ask the next domain
//   Handled       mine, and handled: subscribed, unsubscribed, or failed (fill in error on failure)
//   UnknownEvent  mine, but I don't know this event name. Not an error: unknown event names
//                 count as custom events, and the JS side only registers the listener without
//                 subscribing on the native side. Don't fill in error with this answer
//
// It is a separate answer rather than an error sentence plus true: if the entry point recognized an
// error sentence that users never see, rewording it would change behavior.
//
// The first two can come straight from a bool: return false is NotMine, return true is Handled
struct NacreSubscribed {
  enum Kind { NotMine, Handled, UnknownEvent };
  Kind kind;
  NacreSubscribed(bool handled) : kind(handled ? Handled : NotMine) {}
  NacreSubscribed(Kind k) : kind(k) {}
};

struct NacreDomain {
  const char* _Nullable name = nullptr;
  std::vector<Class> classes;

  // Properties
  id _Nullable (*_Nullable read)(id object, NSString* key) = nullptr;
  BOOL (*_Nullable write)(id object, NSString* key, id _Nullable value, std::string* error) = nullptr;
  nacre::NativeObjectRef (*_Nullable readObject)(id object, const std::string& name) = nullptr;
  bool (*_Nullable writeObject)(id object, const std::string& name, id _Nullable value,
                      std::string* error) = nullptr;
  void (*_Nullable readObjectArray)(id object, const std::string& name,
                          std::vector<nacre::NativeObjectRef>& refs) = nullptr;
  bool (*_Nullable writeObjectArray)(id object, const std::string& name,
                           const std::vector<void*>& values, std::string* error) = nullptr;

  // Methods. sel is the full ObjC selector
  bool (*_Nullable callVoid)(id object, const std::string& name) = nullptr;
  bool (*_Nullable call)(id object, NSString* sel, const NacreArgs& args, std::string* out,
               std::string* error) = nullptr;
  bool (*_Nullable callObject)(id object, NSString* sel, const NacreArgs& args,
                     nacre::NativeObjectRef* out, std::string* error) = nullptr;
  bool (*_Nullable callObjectArray)(id object, NSString* sel, const NacreArgs& args,
                          std::vector<nacre::NativeObjectRef>* out,
                          std::string* error) = nullptr;
  bool (*_Nullable callAsync)(id object, const std::string& name, const std::string& argsJSON,
                    const std::vector<void*>& argPtrs, NacreAsyncDone done) = nullptr;

  // Class level
  bool (*_Nullable construct)(const std::string& className, const NacreArgs& args,
                    nacre::NativeObjectRef* out, std::string* error) = nullptr;
  bool (*_Nullable classCall)(const std::string& className, NSString* sel, const NacreArgs& args,
                    std::string* out, std::string* error) = nullptr;
  bool (*_Nullable classCallObject)(const std::string& className, NSString* sel,
                          const NacreArgs& args, nacre::NativeObjectRef* out,
                          std::string* error) = nullptr;
  nacre::NativeObjectRef (*_Nullable classObject)(const std::string& className,
                                        const std::string& name) = nullptr;

  // Event subscription. on = YES when an event name gets its first listener on the JS side, NO when
  // the last one is removed.
  // Answers one of three; see NacreSubscribed
  NacreSubscribed (*_Nullable subscribe)(id object, NSString* type, BOOL on, std::string* error) = nullptr;
};
void NacreRegisterDomain(const NacreDomain& domain);

// Direct V8 class / extension registration for native-bound classes (called from +load).
void NacreRegisterNativeClass(nacre::NativeClassDef def);
void NacreExtendNativeClass(const char* className,
                            std::vector<nacre::NativePropertyDef> properties,
                            std::vector<nacre::NativeMethodDef> methods,
                            std::vector<nacre::NativePropertyDef> staticProperties = {},
                            std::vector<nacre::NativeMethodDef> staticMethods = {});

// ---- Event output ----
// "Something happened natively; tell JS". Dispatched one turn later, like the core's other events.
// className is the JS class to wrap the object with when it has no wrapper yet.
// Three kinds of payload: none, a piece of JSON text (the extra fields on the event object), a
// native object.
//
// Events with a payload give eventClass: the JS class to build the event object with (a name like
// 'UIControlTouchEvent' that a built-in script registered with ctx.defineEventClass). "Which event
// is which class" is written in one place only, here. Without it (nullptr) it is a plain Event and
// the payload's fields can't be attached
struct NacreEventAttachment {
  std::string field;
  id _Nullable object = nil;
  const char* className = "NSObject";
};

void NacreEmitEvent(id object, const char* className, NSString* type);
void NacreEmitEventWithJSON(id object, const char* className, NSString* type,
                            NSString* _Nullable json, const char* _Nullable eventClass = nullptr,
                            const std::vector<NacreEventAttachment>& attachments = {});
void NacreEmitEventWithObject(id object, const char* className, NSString* type,
                              id _Nullable payload, const char* payloadClass,
                              const char* _Nullable eventClass = nullptr);

// ---- Synchronous callbacks: the system asks, JS answers on the spot ----
//
// The three NacreEmitEvent… above are "notifications": the system doesn't wait for an answer, and
// they are dispatched one turn later. The ones below are for when the system **is waiting for an
// answer**: they enter JS on the spot and return only when it has finished. Main thread only.
// Both timings work: the system asks while JS isn't running, or JS is calling native and native
// turns around and asks JS.
//
// The test is "is the system waiting for an answer": use these only when the callback has a return
// value, or the system uses the result the moment the callback returns; for things that just tell
// you something happened, use the ones above.
//
// "Should it" kind (should… delegate methods returning a boolean): dispatch a **cancelable** event
// on the spot; the return value is whether a listener called preventDefault(). No listener, a
// listener that throws, or no engine all return NO, i.e. treated as "yes", and the default behavior
// happens as usual.
// json is the fields the event carries (the text of a JSON object); pass nil if there are none.
BOOL NacreEmitEventSync(id object, const char* className, NSString* type,
                        NSString* _Nullable json, const char* _Nullable eventClass = nullptr,
                        const std::vector<NacreEventAttachment>& attachments = {});

// "Notification on the spot": the system isn't waiting for an answer, but at this moment it is
// doing something JS needs to follow along with. The first case is the keyboard: the system sends
// the notification inside the keyboard animation, and layout changes made by a listener at that
// time move together with the keyboard; changed one turn later, the animation is already over
// (measured on a real device). Dispatches a **not cancelable** event on the spot.
// Main thread only; off the main thread, or with no engine, nothing is dispatched
void NacreEmitEventNow(id object, const char* className, NSString* type,
                       NSString* _Nullable json, const char* _Nullable eventClass = nullptr);

// "A value needed on the spot": the system isn't asking yes or no but wants a value (where a scroll
// view should stop on release).
// Dispatches a **not cancelable** event on the spot; the field named field on the event object is
// writable, starting with the same-named item in json; after the listeners run, its value is
// encoded as JSON text and handed back. If the listeners didn't change it, changed it to something
// JSON can't represent, threw, or there is no engine or it isn't the main thread, nil is returned:
// the caller uses the system's original value, and must also check the shape of the returned value
// itself. Main thread only
NSString* _Nullable NacreEmitEventForAnswer(
    id object, const char* className, NSString* type, NSString* json, NSString* field,
    const char* _Nullable eventClass = nullptr,
    const std::vector<NacreEventAttachment>& attachments = {});

// The "a piece of code run on the spot" kind (UIKit takes a block and runs it inside the call): the
// JS side registers that code under a number (the built-in scripts' callWithBlock / registerBlock)
// and passes it along with the other arguments, and native calls this inside the block. argsJSON is
// the JSON text of the argument array; pass @"[]" for no arguments.
void NacreCallBlock(NSInteger blockId, NSString* argsJSON);
// The same thing, but called one turn later. For completions that "notify when done": the system
// isn't waiting for an answer, and like other notifications it shouldn't enter JS in the middle of
// a UIKit call.
void NacreCallBlockLater(NSInteger blockId, NSString* argsJSON);

// ---- Delegate slots: several parties sharing one delegate ----
//
// A UIKit object has a single delegate property, but several parties may each implement some of the
// delegate methods on one object: UICollectionView.delegate is also UIScrollView's delegate, the
// scroll event trampoline is in the core, and the list's events are in the list domain. Writing
// `object.delegate = mine` directly would push out whoever came first.
//
// These two functions let each party "add" its object to the slot: what actually sits in the slot
// is a forwarding object, and when the system asks for a method it is forwarded to the first party
// that implements it. The parties' methods shouldn't overlap (on overlap the one added first wins).
// When no party is left, delegate is cleared to nil.
//
// object must have a delegate property (setDelegate:). part is held strongly here until it is
// removed or object is released. After every addition or removal the delegate is set again: UIKit
// records which methods a delegate implements at the moment it is set, and without resetting, a
// newly added party wouldn't receive anything.
void NacreAddDelegatePart(id object, id part);
void NacreRemoveDelegatePart(id object, id part);

}  // namespace nacre_bridge

NS_ASSUME_NONNULL_END
