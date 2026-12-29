// Internal interface of the macOS capability-exposure layer.
#pragma once

#import <AppKit/AppKit.h>
#import <QuartzCore/QuartzCore.h>

#include <memory>
#include <mutex>
#include <string>
#include <vector>

#include "Engine.h"
#import "../NacreExtension.h"

@class NacreBlob;
typedef void (^NacreWebSocketEmit)(id task, NSString* type, NSString* json,
                                   NacreBlob* blob, const char* eventClass);

namespace nacre_bridge {

struct AppSnapshot {
  std::string infoJSON;
  std::mutex mutex;
  std::string environmentJSON = "{}";
};

// ---- Logging, time, text, crypto, enums ----
void WriteJSLog(nacre::LogLevel level, const std::string& message);
void WriteRuntimeLog(NSString* message);
double NowMs();
NSString* NacreDecodeUtf8(NSData* data);
bool FillRandom(void* bytes, size_t length);
bool CryptoOperation(const nacre::CryptoRequest& request, std::vector<uint8_t>* out);
void NacreClearUnknownEnumValue(void);
NSString* _Nullable NacreTakeUnknownEnumValue(void);

// ---- JSON and structs ----
id SanitizeForJSON(id value);
NSDictionary* PointToJSON(CGPoint p);
NSDictionary* SizeToJSON(CGSize z);
NSDictionary* InsetsToJSON(NSEdgeInsets i);
NSDictionary* RectToJSON(CGRect r);
NSDictionary* TransformToJSON(CGAffineTransform t);
NSDictionary* Transform3DToJSON(CATransform3D t);
NSDictionary* FrameRateRangeToJSON(CAFrameRateRange r);
CGPoint JSONToPoint(id v);
CGSize JSONToSize(id v);
CGRect JSONToRect(id v);
NSEdgeInsets JSONToInsets(id v);
CGAffineTransform JSONToTransform(id v);
CATransform3D JSONToTransform3D(id v);
CAFrameRateRange JSONToFrameRateRange(id v);

double SafeNumber(id value);

static inline void* RequireBridgeSelf(nacre::NativeCall& call, const char* what) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(call.IsInstance()
        ? std::string(what) + ": no native object is attached"
        : std::string(what) + ": Illegal invocation");
    return nullptr;
  }
  return raw;
}

static inline bool ReadBridgeCGPointValue(nacre::NativeCall& call, nacre::JsValue v,
                                            const char* what, CGPoint* out,
                                            bool prefix_fields = false) {
  if (!call.IsObjectValue(v)) {
    call.ThrowTypeError(std::string(what) + " must be a CGPoint");
    return false;
  }
  double x = 0.0;
  double y = 0.0;
  std::string x_what = prefix_fields ? std::string(what) + ".x" : what;
  std::string y_what = prefix_fields ? std::string(what) + ".y" : what;
  if (!call.ReadDoubleField(v, "x", x_what.c_str(), &x)) return false;
  if (!call.ReadDoubleField(v, "y", y_what.c_str(), &y)) return false;
  *out = CGPointMake(x, y);
  return true;
}

// ---- AppKit bridge helpers ----
const char* LayerClassName(CALayer* _Nullable layer);
const char* AnimationClassName(CAAnimation* _Nullable anim);
CADisplayLink* _Nullable NacreCreateDisplayLink(id owner);
const char* AnchorClassName(NSLayoutAnchor* _Nullable anchor);
const char* GestureRecognizerClassName(NSGestureRecognizer* _Nullable recognizer);
const char* ResponderClassName(NSResponder* _Nullable responder);
void InstallAppDelegateHooks(id runtime);
bool WindowStyleMaskFromNames(const std::vector<std::string>& names,
                              NSWindowStyleMask* out, std::string* bad);

// ---- Environment snapshot ----
void RebuildEnvironment(const std::shared_ptr<AppSnapshot>& snapshot);
std::string InfoDictionaryJSON();
void NacreSetScriptsDirectory(NSURL* directory);

// ---- Dispatch ----
id ReadNativeProperty(id object, const std::string& name);
std::string ReadNativePropertyJSON(id object, const std::string& name);
void WriteNativeProperty(id object, const std::string& name, const std::string& json,
                         std::string* error, std::string* warning);
nacre::NativeObjectRef ReadNativeObjectProperty(id object, const std::string& name);
void WriteNativeObjectProperty(id object, const std::string& name, void* value,
                               std::string* error);
std::vector<nacre::NativeObjectRef> ReadNativeObjectArrayProperty(id object, const std::string& name);
void WriteNativeObjectArrayProperty(id object, const std::string& name,
                                    const std::vector<void*>& values, std::string* error);
nacre::NativeObjectRef ReadClassObjectProperty(const std::string& className, const std::string& name);
void CallVoidMethod(id object, const std::string& name);
std::string CallMethod(id object, const std::string& name, const std::string& argsJSON,
                       const std::vector<void*>& argPtrs, std::string* error);
nacre::NativeObjectRef CallObjectMethod(id object, const std::string& name,
                                        const std::string& argsJSON,
                                        const std::vector<void*>& argPtrs,
                                        std::string* error);
std::vector<nacre::NativeObjectRef> CallObjectArrayMethod(
    id object, const std::string& name, const std::string& argsJSON,
    const std::vector<void*>& argPtrs, std::string* error);
std::string CallClassMethod(const std::string& className, const std::string& name,
                            const std::string& argsJSON,
                            const std::vector<void*>& argPtrs, std::string* error);
nacre::NativeObjectRef CallClassObjectMethod(const std::string& className,
                                             const std::string& name,
                                             const std::string& argsJSON,
                                             const std::vector<void*>& argPtrs,
                                             std::string* error);
nacre::NativeObjectRef ConstructNative(const std::string& className,
                                       const std::string& argsJSON,
                                       const std::vector<void*>& args,
                                       std::string* error);

// ---- WebSocket ----
void WebSocketSetEmitter(NacreWebSocketEmit emit);
nacre::NativeObjectRef WebSocketConstruct(id urlValue, id options);
id ReadWebSocketProperty(id object, NSString* key);
BOOL WriteWebSocketProperty(id object, NSString* key, id value, std::string* error);
bool WebSocketCallMethod(id object, NSString* sel, const NacreArgs& args,
                         std::string* out, std::string* error);
bool WebSocketCallAsync(id object, const std::string& name, const std::string& argsJSON,
                        const std::vector<void*>& argPtrs, NacreAsyncDone done);

// ---- Intl ----
bool IntlCallClassMethod(const std::string& className, NSString* sel, const NacreArgs& args,
                         std::string* out, std::string* error);
bool IntlDateCallClassMethod(NSString* sel, const NacreArgs& args, std::string* out,
                             std::string* error);
bool IntlPluralCallClassMethod(NSString* sel, const NacreArgs& args, std::string* out,
                               std::string* error);

// ---- Capability domain dispatch ----
NSArray<NSBundle*>* NacreRegisteredPartBundles();
bool NacreDispatchAsyncMethod(id object, const std::string& name, const std::string& argsJSON,
                              const std::vector<void*>& argPtrs, NacreAsyncDone done);
nacre::NativeObjectRef NacreDispatchClassObject(const std::string& className,
                                                const std::string& name);

id NacreDomainRead(id object, NSString* key);
bool NacreDomainWrite(id object, NSString* key, id value, std::string* error);
nacre::NativeObjectRef NacreDomainReadObject(id object, const std::string& name);
bool NacreDomainWriteObject(id object, const std::string& name, id value, std::string* error);
void NacreDomainReadObjectArray(id object, const std::string& name,
                                std::vector<nacre::NativeObjectRef>& refs);
bool NacreDomainWriteObjectArray(id object, const std::string& name,
                                 const std::vector<void*>& values, std::string* error);
bool NacreDomainCallVoid(id object, const std::string& name);
bool NacreDomainCall(id object, NSString* sel, const NacreArgs& args, std::string* out,
                     std::string* error);
bool NacreDomainCallObject(id object, NSString* sel, const NacreArgs& args,
                           nacre::NativeObjectRef* out, std::string* error);
bool NacreDomainCallObjectArray(id object, NSString* sel, const NacreArgs& args,
                                std::vector<nacre::NativeObjectRef>* out,
                                std::string* error);
bool NacreDomainConstruct(const std::string& className, const NacreArgs& args,
                          nacre::NativeObjectRef* out, std::string* error);
bool NacreDomainClassCall(const std::string& className, NSString* sel,
                          const NacreArgs& args, std::string* out, std::string* error);
bool NacreDomainClassCallObject(const std::string& className, NSString* sel,
                                const NacreArgs& args, nacre::NativeObjectRef* out,
                                std::string* error);
NacreSubscribed NacreDomainSubscribe(id object, NSString* type, BOOL on, std::string* error);

void NacreInstallNativeClasses(nacre::Engine* engine);

typedef void (^NacreEventSink)(id object, const char* className, NSString* type,
                               NSString* json, id payload, const char* payloadClass,
                               const char* eventClass,
                               const std::vector<NacreEventAttachment>& attachments);
void NacreSetEventSink(NacreEventSink sink);

typedef BOOL (^NacreSyncAsk)(id object, const char* className, NSString* type,
                             NSString* json, BOOL cancelable, const char* eventClass,
                             const std::vector<NacreEventAttachment>& attachments);
typedef void (^NacreBlockCall)(NSInteger blockId, NSString* argsJSON, BOOL later);
void NacreSetSyncSinks(NacreSyncAsk ask, NacreBlockCall call);
typedef NSString* _Nullable (^NacreAnswerAsk)(
    id object, const char* className, NSString* type, NSString* json, NSString* field,
    const char* eventClass, const std::vector<NacreEventAttachment>& attachments);
void NacreSetAnswerSink(NacreAnswerAsk ask);

class ScopedEventAttachments {
 public:
  explicit ScopedEventAttachments(std::vector<NacreEventAttachment> items);
  ~ScopedEventAttachments();
  ScopedEventAttachments(const ScopedEventAttachments&) = delete;
  ScopedEventAttachments& operator=(const ScopedEventAttachments&) = delete;
};

bool TakeActiveEventAttachment(const std::string& field, nacre::NativeObjectRef* out);

// Shared synchronous JS return channel (stack-scoped to support nested native-to-JS calls).
struct NacreSyncResult {
  enum class Kind { Unset, Undefined, Null, Bool, Number, Object };
  Kind kind = Kind::Unset;
  bool boolValue = false;
  double numberValue = 0.0;
  int64_t intValue = 0;
  id objectValue = nil;

  bool HasValue() const { return kind != Kind::Unset; }
  bool IsNullOrUndefined() const {
    return kind == Kind::Unset || kind == Kind::Undefined || kind == Kind::Null;
  }
};

class ScopedSyncResult {
 public:
  ScopedSyncResult();
  ~ScopedSyncResult();
  ScopedSyncResult(const ScopedSyncResult&) = delete;
  ScopedSyncResult& operator=(const ScopedSyncResult&) = delete;
  const NacreSyncResult& Result() const;
};

void WriteActiveSyncResult(nacre::NativeCall& call);

// ---- File system ----
bool FileSystemCallAsync(id object, const std::string& name, const std::string& argsJSON,
                         const std::vector<void*>& argPtrs, NacreAsyncDone done);

// ---- URL ----
std::string ParseURL(const std::string& text, const std::string& base);

}  // namespace nacre_bridge
