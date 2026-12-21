#import "NacreRuntime.h"
#import "NacreRuntimeInternal.h"
#import "NacreFetchService.h"

#import <UIKit/UIKit.h>
#import <os/log.h>
#import <objc/runtime.h>

#include <memory>
#include <mutex>
#include <string>

#include "Engine.h"   // core/engine/

#include "Bridge/NacreBridge.h"

using namespace nacre_bridge;


// ---- Entry guard: ObjC exceptions must not cross the host interface ----
//
// Every entry point where the engine calls into native code is wrapped. Argument type problems are
// already caught earlier by the NACRE_NUM macros; this catches what is left, the exceptions UIKit
// throws itself (adding a view as its own subview, an out-of-range index…). Once caught, they
// become a TypeError that JS can catch, and the process does not exit.
//
// The cost, stated openly: when UIKit throws internally, its state may already be inconsistent. So
// this is a safety net, not a fix. Each time this path is taken it logs a runtime line, and that
// call site deserves its own handling later (check before calling, or catch it on the spot with a
// readable error message, as insertSublayer and pushViewController do).
static std::string DescribeException(const char* where, NSException* e) {
  NSString* text = [NSString stringWithFormat:@"%s raised %@: %@", where, e.name,
                                              e.reason ?: @"(no reason)"];
  WriteRuntimeLog([@"native exception caught, " stringByAppendingString:text]);
  return text.UTF8String;
}

// `where` is only used in the error message and the log. `error` may be nullptr (that entry point
// has no error channel, e.g. reading a property); then it only logs and returns an empty value.
// Safety net for direct native bindings (RegisterClass / ExtendClass). Runs on every direct
// C++ trampoline invocation so uncaught NSExceptions inside UIKit/Foundation become JS TypeErrors
// instead of aborting the process.
static std::string GuardObjCNativeCall(const char* where, void (*invoke)(void* ctx), void* ctx) {
  @try {
    invoke(ctx);
    return {};
  } @catch (NSException* e) {
    return DescribeException(where ? where : "native", e);
  }
}

template <class Fn>
static auto Guarded(const char* where, std::string* error, Fn&& fn) -> decltype(fn()) {
  @try {
    return fn();
  } @catch (NSException* e) {
    std::string text = DescribeException(where, e);
    if (error != nullptr && error->empty()) *error = text;
    return decltype(fn())();
  }
}


// Whether this scene should be handed to JS. Only window scenes with a **public role** count: the
// app's own and those of external displays.
//
// The system also connects some internal scenes; they are UIWindowScenes too and post the same
// notifications. One was observed on iOS 26: the first time the keyboard appears,
// _UIKeyboardWindowScene connects, with session role _UIScreenBasedSceneSession. Checking only "is
// it a UIWindowScene" forwarded it to JS as sceneconnect, and since main.js usually builds its
// window and page in that event, a second set was built on the keyboard's scene. This scene does
// not appear on iOS 27.
static BOOL IsAppFacingScene(UIScene* scene) {
  if (![scene isKindOfClass:UIWindowScene.class]) return NO;
  UISceneSessionRole role = scene.session.role;
  return [role isEqualToString:UIWindowSceneSessionRoleApplication] ||
         [role isEqualToString:UIWindowSceneSessionRoleExternalDisplayNonInteractive];
}

@implementation NacreRuntime {
  BOOL _started;
  // JS runs on the main thread, so all of these are created, used and destroyed only on the main
  // thread
  std::shared_ptr<std::unique_ptr<nacre::Engine>> _engine;
  std::shared_ptr<AppSnapshot> _snapshot;
  NSMutableArray* _observers;
  // When the main thread is about to go idle, hand the time to V8 for incremental GC
  CFRunLoopObserverRef _idleObserver;
  // All state and logic of network requests live in it (NacreFetchService.mm)
  NacreFetchService* _fetch;
  // Concurrent, for heavy work such as decoding. Networking and reading Blob contents share this
  // one
  dispatch_queue_t _fetchWorkQueue;

  // The "generation" of timer wakeups. The order in which timers fire is decided by the Engine's
  // heap; this only handles "waking up".
  //
  // Why not reuse one timer through dispatch_source: FireDueTimers runs entirely inside the wakeup
  // callback, and at its end it schedules the next wakeup, which means resetting the source from
  // inside its own handler. In practice that drops the new appointment, so the timer fires only
  // once.
  //
  // Instead, each wakeup is a new block from dispatch_after (dispatch_async when the delay is
  // zero), and the generation invalidates old appointments. The cost is that an invalidated block
  // still runs idle once at its original time, but it only does one integer comparison.
  //
  // dispatch_after and the dispatch_async in postToJS: both submit to the main queue, FIFO by
  // enqueue time (verified in practice), so the order between timers and native events is
  // deterministic.
  uint64_t _wakeupGeneration;
}

- (instancetype)init {
  if ((self = [super init])) {
    _engine = std::make_shared<std::unique_ptr<nacre::Engine>>();
    _snapshot = std::make_shared<AppSnapshot>();
    _observers = [NSMutableArray array];
    _fetchWorkQueue = dispatch_queue_create(
        "nacre.fetch.work", DISPATCH_QUEUE_CONCURRENT);
    _fetch = [[NacreFetchService alloc] initWithEngine:_engine workQueue:_fetchWorkQueue];
  }
  return self;
}

// ---- crypto.subtle ----

- (void)cryptoOp:(nacre::CryptoRequest)request callId:(int)callId {
  auto engine = _engine;
  auto shared = std::make_shared<nacre::CryptoRequest>(std::move(request));
  dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED, 0), ^{
    std::vector<uint8_t> out;
    const bool ok = CryptoOperation(*shared, &out);
    const size_t length = out.size();
    void* copy = ok && length > 0 ? malloc(length) : nullptr;
    const bool noMemory = ok && length > 0 && copy == nullptr;
    if (copy != nullptr) memcpy(copy, out.data(), length);
    std::fill(out.begin(), out.end(), 0);
    dispatch_async(dispatch_get_main_queue(), ^{
      if (!*engine) {
        free(copy);
        return;
      }
      if (noMemory) {
        (*engine)->RejectCall(callId, "RangeError", "not enough memory for the result");
      } else if (!ok) {
        (*engine)->RejectCall(callId, "OperationError", "the operation failed");
      } else {
        (*engine)->SettleBytes(
            callId, copy, length, [](void* d, size_t len, void* info) { free(d); }, nullptr);
      }
    });
  });
}

// ---- Blob ----

- (void)readObjectAsync:(id)object kind:(const std::string&)kindText callId:(int)callId {
  auto engine = _engine;
  NSString* kind = @(kindText.c_str());
  if (![object isKindOfClass:NacreBlob.class]) {
    dispatch_async(dispatch_get_main_queue(), ^{
      if (*engine) (*engine)->RejectCall(callId, "TypeError", "this object has no content to read");
    });
    return;
  }
  NSData* data = ((NacreBlob*)object).data;
  // Decoding goes to the concurrent queue: UTF-8 decoding of a large Blob is real CPU work and
  // drops frames on the main thread. arrayBuffer needs a copy (see below), also done in the
  // background.
  dispatch_async(_fetchWorkQueue, ^{
    if ([kind isEqualToString:@"text"]) {
      // UTF-8 decoding as on the Web (the TextCodec in core/engine, the same one TextDecoder uses):
      // invalid bytes become U+FFFD and a leading BOM is removed. The system decoder turns the
      // whole string into an empty string if a single byte is invalid
      NSString* text = NacreDecodeUtf8(data);
      const std::string json = EncodeJSON(text);
      dispatch_async(dispatch_get_main_queue(), ^{
        if (*engine) (*engine)->SettleJSON(callId, json);
      });
    } else {
      // **Copy** before handing it to V8. A Blob is immutable, but the ArrayBuffer handed out is
      // writable: handing out the Blob's own memory (zero-copy) means that when JS modifies the
      // buffer it read, the Blob's contents change with it, and two reads return the same memory.
      //
      // The path that reads a network response's bytes directly (fetchReadBody) and the path that
      // reads files stay zero-copy: the memory they hand out has only this one user and nobody
      // touches it after the read. The copy is made on this background queue and does not occupy
      // the main thread
      const size_t length = data.length;
      void* copy = length > 0 ? malloc(length) : nullptr;
      const bool failed = length > 0 && copy == nullptr;
      if (copy != nullptr) memcpy(copy, data.bytes, length);
      dispatch_async(dispatch_get_main_queue(), ^{
        if (!*engine) {
          free(copy);
          return;
        }
        if (failed) {
          (*engine)->RejectCall(callId, "RangeError",
                                "not enough memory to copy the Blob's bytes");
          return;
        }
        (*engine)->SettleBytes(
            callId, copy, length,
            [](void* d, size_t len, void* info) { free(d); }, nullptr);
      });
    }
  });
}

// Concatenate segments of bytes in order. String segments were already encoded to UTF-8 bytes by
// the built-in script, so only bytes arrive here. On out-of-memory, writes the RangeError message
// into `error` (out of memory and text too long are always RangeError). Compute the total length
// first and allocate once: when appendBytes fails to allocate it throws an Objective-C exception,
// and it is hard to tell whether that was out of memory
nacre::NativeObjectRef CreateBlob(
    const std::vector<std::pair<const void*, size_t>>& parts,
    const std::string& type, std::string* error) {
  size_t total = 0;
  for (const auto& part : parts) total += part.second;
  NSData* out = [NSData data];
  if (total > 0) {
    auto* bytes = static_cast<uint8_t*>(malloc(total));
    if (bytes == nullptr) {
      if (error != nullptr) {
        *error = std::string(1, nacre::kNamedErrorMarker) + "RangeError" + nacre::kNamedErrorMarker +
                 "out of memory: could not allocate " + std::to_string(total) + " bytes";
      }
      return {};
    }
    size_t offset = 0;
    for (const auto& part : parts) {
      // The pointer of a zero-length segment may be null
      if (part.second > 0) memcpy(bytes + offset, part.first, part.second);
      offset += part.second;
    }
    out = [NSData dataWithBytesNoCopy:bytes length:total freeWhenDone:YES];
  }
  NacreBlob* blob = [NacreBlob new];
  blob.data = out;
  blob.type = @(type.c_str());
  return {(void*)CFAutorelease(CFBridgingRetain(blob)), "Blob"};
}


- (void)startWithScriptsDirectory:(NSURL *)directory {
  if (_started) return;
  _started = YES;
  NacreSetScriptsDirectory(directory);

  // Environment snapshot. JS now shares the thread with UIKit and could read directly, but keeping
  // the snapshot lets environmentJSON get everything at once, with fewer round trips to UIKit.
  _snapshot->infoJSON = InfoDictionaryJSON();
  RebuildEnvironment(_snapshot);

  // When another app or a link opens us, the system only tells the scene delegate. Patch the
  // delegate's class now: this is didFinishLaunching, no scene has connected yet, so a link
  // delivered with a cold launch is still caught
  InstallOpenURLForwarding();

  auto engine = _engine;
  auto snapshot = _snapshot;
  NSURL* dir = [directory copy];
  __weak NacreRuntime* weakSelf = self;

  // 1. Initialize V8, create the Isolate / Context, prepare the global object
  [self postToJS:^{
    double t0 = NowMs();
    nacre::Engine::InitializeV8Once();
    double t1 = NowMs();

    nacre::EngineHost host;
    host.guard_native_call = GuardObjCNativeCall;
    host.log = WriteJSLog;
    host.app_info_json = [snapshot]() { return snapshot->infoJSON; };
    host.app_environment_json = [snapshot]() {
      std::lock_guard<std::mutex> lock(snapshot->mutex);
      return snapshot->environmentJSON;
    };
    // The system wants the answer through completionHandler, so this is naturally async and returns
    // a Promise
    host.open_url = [weakSelf](const std::string& url, int callId) {
      NSString* text = [NSString stringWithUTF8String:url.c_str()];
      NSURL* target = text.length ? [NSURL URLWithString:text] : nil;
      NacreRuntime* strongSelf = weakSelf;
      if (!strongSelf) return;
      if (!target) {
        [strongSelf settleCall:callId with:NO];
        return;
      }
      [UIApplication.sharedApplication openURL:target
                                       options:@{}
                             completionHandler:^(BOOL success) {
                               [strongSelf settleCall:callId with:success];
                             }];
    };
    // JS and UIKit share a thread; write directly, no thread switch needed
    host.set_idle_timer_disabled = [snapshot](bool disabled) {
      UIApplication.sharedApplication.idleTimerDisabled = disabled;
      RebuildEnvironment(snapshot);
    };

    // Reference counting of native objects. Always a strong reference: while the JS wrapper is
    // alive the native object is not released, so there are no dangling pointers. The worst case is
    // only stale data (e.g. a scene that has already disconnected).
    host.retain_native = [](void* ptr) {
      if (ptr) CFRetain((CFTypeRef)ptr);
    };
    host.release_native = [](void* ptr) {
      if (ptr) CFRelease((CFTypeRef)ptr);
    };
    host.app_scenes = []() {
      std::vector<nacre::NativeObjectRef> refs;
      for (UIScene* scene in UIApplication.sharedApplication.connectedScenes) {
        if (!IsAppFacingScene(scene)) continue;
        refs.push_back({NacreKeep(scene), "UIWindowScene"});
      }
      return refs;
    };
    host.read_property = [](void* ptr, const std::string& name) {
      return Guarded(name.c_str(), nullptr, [&] {
        return ReadNativeProperty((__bridge id)ptr, name);
      });
    };
    host.write_property = [](void* ptr, const std::string& name,
                             const std::string& json, std::string* error,
                             std::string* warning) {
      Guarded(name.c_str(), error, [&] {
        WriteNativeProperty((__bridge id)ptr, name, json, error, warning);
      });
    };
    host.read_object_property = [](void* ptr, const std::string& name) {
      return Guarded(name.c_str(), nullptr, [&] {
        return ReadNativeObjectProperty((__bridge id)ptr, name);
      });
    };
    host.write_object_property = [](void* ptr, const std::string& name, void* value,
                                    std::string* error) {
      Guarded(name.c_str(), error, [&] {
        WriteNativeObjectProperty((__bridge id)ptr, name, value, error);
      });
    };
    host.construct_native = [](const std::string& className,
                              const std::string& argsJSON,
                              const std::vector<void*>& args, std::string* error) {
      return Guarded(className.c_str(), error, [&] {
        return ConstructNative(className, argsJSON, args, error);
      });
    };
    host.call_method = [](void* ptr, const std::string& name,
                          const std::string& argsJSON,
                          const std::vector<void*>& argPtrs, std::string* error) {
      return Guarded(name.c_str(), error, [&] {
        return CallMethod((__bridge id)ptr, name, argsJSON, argPtrs, error);
      });
    };
    host.call_object_method = [](void* ptr, const std::string& name,
                                 const std::string& argsJSON,
                                 const std::vector<void*>& argPtrs,
                                 std::string* error) {
      return Guarded(name.c_str(), error, [&] {
        return CallObjectMethod((__bridge id)ptr, name, argsJSON, argPtrs, error);
      });
    };
    host.read_object_array_property = [](void* ptr, const std::string& name) {
      return Guarded(name.c_str(), nullptr, [&] {
        return ReadNativeObjectArrayProperty((__bridge id)ptr, name);
      });
    };
    host.write_object_array_property = [](void* ptr, const std::string& name,
                                          const std::vector<void*>& values,
                                          std::string* error) {
      Guarded(name.c_str(), error, [&] {
        WriteNativeObjectArrayProperty((__bridge id)ptr, name, values, error);
      });
    };
    host.set_event_subscription = [weakSelf](void* ptr, const std::string& type,
                                             bool on, std::string* error) {
      NacreRuntime* strongSelf = weakSelf;
      if (!strongSelf) return;
      // There are three answers (see NacreSubscribed). "This event name is unknown" is not an
      // error: it is treated as a custom event, as with EventTarget in a browser. Native then does
      // nothing and JS only registers the listener. Real errors (an exception thrown by the system,
      // an object that no longer exists) fill `error` and are reported as usual. Reserved names
      // starting with @ are already rejected on the JS side
      Guarded("addEventListener", error, [&] {
        [strongSelf setSubscription:(__bridge id)ptr type:type on:on error:error];
      });
    };
    host.call_object_array_method = [](void* ptr, const std::string& name,
                                       const std::string& argsJSON,
                                       const std::vector<void*>& argPtrs,
                                       std::string* error) {
      return Guarded(name.c_str(), error, [&] {
        return CallObjectArrayMethod((__bridge id)ptr, name, argsJSON, argPtrs, error);
      });
    };
    host.call_class_object_method = [](const std::string& className,
                                       const std::string& name,
                                       const std::string& argsJSON,
                                       const std::vector<void*>& argPtrs,
                                       std::string* error) {
      return Guarded(name.c_str(), error, [&] {
        return CallClassObjectMethod(className, name, argsJSON, argPtrs, error);
      });
    };
    host.call_class_method = [](const std::string& className, const std::string& name,
                                const std::string& argsJSON,
                                const std::vector<void*>& argPtrs,
                                std::string* error) {
      return Guarded(name.c_str(), error, [&] {
        return CallClassMethod(className, name, argsJSON, argPtrs, error);
      });
    };
    // Event outlets for registered domains (NacreEmitEvent…). The three payload kinds map to the
    // three emitEvent overloads
    NacreSetEventSink(^(id object, const char* className, NSString* type, NSString* json,
                        id payload, const char* payloadClass, const char* eventClass) {
      NacreRuntime* strongSelf = weakSelf;
      if (strongSelf == nil) return;
      if (json != nil) {
        [strongSelf emitEvent:type
                         from:object
                    className:className
                         json:json.UTF8String
                   eventClass:eventClass];
      } else if (payloadClass != nullptr) {
        [strongSelf emitEvent:type
                         from:object
                    className:className
                         with:payload
                 payloadClass:payloadClass
                   eventClass:eventClass];
      } else {
        [strongSelf emitEvent:type from:object className:className then:nil];
      }
    });
    // Synchronous callbacks (NacreEmitEventSync / NacreCallBlock…): the system is waiting for an
    // answer, so **no queueing**, JS is entered on the spot. All other events are deferred one turn
    // so JS is never entered in the middle of a UIKit call; here UIKit itself demands an immediate
    // answer, so there is no other way.
    //
    // Two situations: JS is not running (the system asks from the run loop), or JS is calling
    // native and native asks back (nested). Tasks posted by the platform are only processed at the
    // outermost level; when nested, the outer level processes them itself after returning
    NacreSetSyncSinks(
        ^BOOL(id object, const char* className, NSString* type, NSString* json, BOOL cancelable,
              const char* eventClass) {
          NacreRuntime* strongSelf = weakSelf;
          if (strongSelf == nil) return NO;
          auto engine = strongSelf->_engine;
          if (!*engine) return NO;
          const bool nested = (*engine)->IsInJS();
          const bool prevented = (*engine)->EmitObjectEventWithJSON(
              {NacreKeep(object), className}, type.UTF8String,
              json != nil ? json.UTF8String : "null", cancelable == YES,
              eventClass != nullptr ? eventClass : "");
          if (!nested) (*engine)->PumpMessageLoop();
          return prevented ? YES : NO;
        },
        ^(NSInteger blockId, NSString* argsJSON, BOOL later) {
          NacreRuntime* strongSelf = weakSelf;
          if (strongSelf == nil) return;
          auto engine = strongSelf->_engine;
          const int block = (int)blockId;
          std::string args = argsJSON.UTF8String ?: "[]";
          if (later) {
            [strongSelf postToJS:^{
              if (*engine) (*engine)->CallBlock(block, args);
            }];
            return;
          }
          if (!*engine) return;
          const bool nested = (*engine)->IsInJS();
          (*engine)->CallBlock(block, args);
          if (!nested) (*engine)->PumpMessageLoop();
        });
    // "Needs a value on the spot": enters JS on the spot like the ask above, only what comes back
    // is the value of one field on the event
    NacreSetAnswerSink(^NSString*(id object, const char* className, NSString* type,
                                  NSString* json, NSString* field, const char* eventClass) {
      NacreRuntime* strongSelf = weakSelf;
      if (strongSelf == nil) return nil;
      auto engine = strongSelf->_engine;
      if (!*engine) return nil;
      const bool nested = (*engine)->IsInJS();
      const std::string answer = (*engine)->EmitObjectEventForAnswer(
          {NacreKeep(object), className}, type.UTF8String,
          json != nil ? json.UTF8String : "null", field.UTF8String,
          eventClass != nullptr ? eventClass : "");
      if (!nested) (*engine)->PumpMessageLoop();
      return answer.empty() ? nil : @(answer.c_str());
    });
    // WebSocket's event outlet. That file does not know NacreRuntime, so it is plugged in here
    WebSocketSetEmitter(^(id task, NSString* type, NSString* json, NacreBlob* blob,
                          const char* eventClass) {
      NacreRuntime* strongSelf = weakSelf;
      if (strongSelf == nil) return;
      if (blob != nil) {
        [strongSelf emitEvent:type
                         from:task
                    className:"WebSocket"
                         with:blob
                 payloadClass:"Blob"
                   eventClass:eventClass];
      } else if (json != nil) {
        [strongSelf emitEvent:type
                         from:task
                    className:"WebSocket"
                         json:json.UTF8String
                   eventClass:eventClass];
      } else {
        [strongSelf emitEvent:type from:task className:"WebSocket" then:nil];
      }
    });
    // Web view event outlet, same as above
    WebViewSetEmitter(^(id contents, NSString* type, NSString* json, const char* eventClass) {
      NacreRuntime* strongSelf = weakSelf;
      if (strongSelf == nil) return;
      if (json != nil) {
        [strongSelf emitEvent:type
                         from:contents
                    className:"WebContents"
                         json:json.UTF8String
                   eventClass:eventClass];
      } else {
        [strongSelf emitEvent:type from:contents className:"WebContents" then:nil];
      }
    });
    // Session's event outlet (cookies changed). Same approach
    WebSessionSetEmitter(^(id session, NSString* type, NSString* json, const char* eventClass) {
      [weakSelf emitEvent:type from:session className:"Session" then:nil];
    });
    // The cancelable one (will-navigate): after dispatching, hand back "was it canceled". It goes
    // through postToJS, so `answer` is always called; if the engine is gone, it counts as not
    // canceled
    WebViewSetAsker(^(id contents, NSString* type, NSString* json, const char* eventClass,
                      void (^answer)(BOOL prevented)) {
      NacreRuntime* strongSelf = weakSelf;
      if (strongSelf == nil) {
        answer(NO);
        return;
      }
      auto engine = strongSelf->_engine;
      std::string t = type.UTF8String;
      std::string payload = json.UTF8String ?: "null";
      std::string eventCls = eventClass != nullptr ? eventClass : "";
      [strongSelf postToJS:^{
        BOOL prevented = NO;
        if (*engine) {
          prevented = (*engine)->EmitObjectEventWithJSON(
              {NacreKeep(contents), "WebContents"}, t, payload, false, eventCls);
        }
        answer(prevented);
      }];
    });
    host.read_class_object_property = [](const std::string& className,
                                         const std::string& name) {
      return Guarded(name.c_str(), nullptr, [&] {
        return ReadClassObjectProperty(className, name);
      });
    };
    host.fetch_start = [weakSelf](const std::string& url, const std::string& options,
                                  void* body, int callId) -> int {
      NacreRuntime* strongSelf = weakSelf;
      if (!strongSelf) return 0;
      return [strongSelf->_fetch fetchStart:url options:options body:(__bridge id)body callId:callId];
    };
    host.fetch_read_body = [weakSelf](int requestId, const std::string& kind,
                                      int callId) {
      NacreRuntime* strongSelf = weakSelf;
      if (strongSelf) [strongSelf->_fetch fetchReadBody:requestId kind:kind callId:callId];
    };
    host.fetch_cancel = [weakSelf](int requestId) {
      NacreRuntime* strongSelf = weakSelf;
      if (strongSelf) [strongSelf->_fetch fetchCancel:requestId];
    };
    host.fetch_release = [weakSelf](int requestId) {
      NacreRuntime* strongSelf = weakSelf;
      if (strongSelf) [strongSelf->_fetch fetchRelease:requestId];
    };
    host.read_object_async = [weakSelf](void* ptr, const std::string& kind,
                                        int callId) {
      NacreRuntime* strongSelf = weakSelf;
      if (strongSelf) [strongSelf readObjectAsync:(__bridge id)ptr kind:kind callId:callId];
    };
    host.create_blob = [](const std::vector<std::pair<const void*, size_t>>& parts,
                          const std::string& type, std::string* error) {
      return Guarded("new Blob", error, [&] {
        return CreateBlob(parts, type, error);
      });
    };
    host.parse_url = [](const std::string& url, const std::string& base) {
      return ParseURL(url, base);
    };
    host.fill_random = [](void* bytes, size_t length) { return FillRandom(bytes, length); };
    // crypto.subtle: run on a background queue (PBKDF2 with many iterations takes a while), settle
    // on the main thread. The result is copied into memory V8 takes over
    host.crypto_op = [weakSelf](nacre::CryptoRequest request, int callId) {
      NacreRuntime* strongSelf = weakSelf;
      if (strongSelf) [strongSelf cryptoOp:std::move(request) callId:callId];
    };
    // "Call me after delay_ms". Each call overrides the previous appointment; a negative value
    // cancels.
    host.schedule_wakeup = [weakSelf](double delayMs) {
      NacreRuntime* strongSelf = weakSelf;
      if (strongSelf) [strongSelf scheduleWakeupAfter:delayMs];
    };
    // Queue a task at the tail of the main queue. Deferred settlement of unhandled rejections goes
    // this way.
    host.post_task = [weakSelf](std::function<void()> task) {
      NacreRuntime* strongSelf = weakSelf;
      if (!strongSelf) return;
      auto engine = strongSelf->_engine;
      dispatch_async(dispatch_get_main_queue(), ^{
        if (*engine) task();
      });
    };
    host.call_void_method = [](void* ptr, const std::string& name, std::string* error) {
      Guarded(name.c_str(), error, [&] { CallVoidMethod((__bridge id)ptr, name); });
    };
    auto callAsync = [weakSelf](void* ptr, const std::string& name,
                                 const std::string& argsJSON,
                                 const std::vector<void*>& argPtrs, int callId) {
      NacreRuntime* strongSelf = weakSelf;
      if (!strongSelf) return;
      id object = (__bridge id)ptr;
      // File I/O. NacreFileSystem.mm dispatches to a background queue itself and calls `done` on a
      // **background thread** when finished; settling back on the main thread is done here, because
      // that file does not know NacreRuntime.
      {
        auto engine = strongSelf->_engine;
        // Files and Keychain share this settling code: both "do the work in the background, then
        // come back to the main thread"
        NacreAsyncDone settle = ^(NacreAsyncResult* r) {
              if (r.isError) {
                std::string errName = r.errorName.length ? r.errorName.UTF8String : "Error";
                std::string errMessage = r.errorMessage.length ? r.errorMessage.UTF8String : "";
                // The facts the name mapping does not cover are passed through as is, as an escape
                // hatch
                std::string detail = EncodeJSON(@{@"code": @(r.errorCode),
                                                  @"domain": r.errorDomain ?: @""});
                [strongSelf postToJS:^{
                  if (*engine) (*engine)->RejectCall(callId, errName, errMessage, detail);
                }];
              } else if (r.bytes != nil) {
                // Zero-copy, the same path as fetch's arrayBuffer
                NSData* data = r.bytes;
                const void* bytes = data.bytes;
                const size_t length = data.length;
                void* owned = (void*)CFBridgingRetain(data);
                [strongSelf postToJS:^{
                  if (!*engine) {
                    CFRelease(owned);
                    return;
                  }
                  (*engine)->SettleBytes(
                      callId, (void*)bytes, length,
                      [](void* d, size_t len, void* info) { CFRelease(info); }, owned);
                }];
              } else if (r.json != nil) {
                std::string json = EncodeJSON(r.json);
                [strongSelf postToJS:^{
                  if (*engine) (*engine)->SettleJSON(callId, json);
                }];
              } else {
                BOOL value = r.boolValue;
                [strongSelf postToJS:^{
                  if (*engine) (*engine)->SettleBool(callId, value);
                }];
              }
        };
        // Ask the registered capability domains first. They register in their own +load, and the
        // core does not know their names: for capabilities to be split into separate frameworks,
        // they cannot be hard-coded here any more. The few cases below are still hard-coded;
        // whoever next touches one of those domains should switch it to registration.
        if (NacreDispatchAsyncMethod(object, name, argsJSON, argPtrs, settle)) return;
        if (FileSystemCallAsync(object, name, argsJSON, argPtrs, settle)) return;
        // WebSocket send / ping. The call completes on the **main thread**, but the reply arrives
        // on NSURLSession's queue, so it too has to settle back on the main thread
        if (WebSocketCallAsync(object, name, argsJSON, argPtrs, settle)) return;
      }
      if ([object isKindOfClass:UIViewController.class] &&
          name == "presentViewController") {
        NSArray* args = DecodeJSON(argsJSON);
        BOOL animated = [args isKindOfClass:NSArray.class] && args.count > 1
                            ? [args[1] isEqual:@YES] : NO;
        UIViewController* host = (UIViewController*)object;
        id first = argPtrs.empty() ? nil : (__bridge id)argPtrs[0];
        UIViewController* modal =
            [first isKindOfClass:UIViewController.class] ? (UIViewController*)first : nil;
        if (modal == nil) {
          [strongSelf settleCall:callId with:NO];
          return;
        }
        // The subscription may have been attached before present; only now does
        // presentationController exist
        [host presentViewController:modal
                           animated:animated
                         completion:^{
                           [strongSelf installPresentationDelegate:modal];
                           [strongSelf settleCall:callId with:YES];
                         }];
        // presentationController exists as soon as presentation starts; no need to wait for the
        // animation to finish
        [strongSelf installPresentationDelegate:modal];
        return;
      }
      if ([object isKindOfClass:UIViewController.class] &&
          name == "dismissViewController") {
        NSArray* args = DecodeJSON(argsJSON);
        BOOL animated = [args isKindOfClass:NSArray.class] && args.count > 0
                            ? [args[0] isEqual:@YES] : NO;
        [(UIViewController*)object dismissViewControllerAnimated:animated
                                                      completion:^{
          [strongSelf settleCall:callId with:YES];
        }];
        return;
      }
      if ([object isKindOfClass:UIScene.class] && name == "openURL") {
        NSArray* args = DecodeJSON(argsJSON);
        NSString* text = [args isKindOfClass:NSArray.class] ? args.firstObject : nil;
        NSURL* url = [text isKindOfClass:NSString.class] ? [NSURL URLWithString:text] : nil;
        if (!url) {
          [strongSelf settleCall:callId with:NO];
          return;
        }
        [(UIScene*)object openURL:url
                          options:nil
                completionHandler:^(BOOL success) {
                  [strongSelf settleCall:callId with:success];
                }];
        return;
      }
      // Image decoding happens **at draw time** by default, that is, on the main thread. These two
      // methods move decoding to the background and hand back the prepared image when done. JS is
      // already competing for time on the main thread; large images that skip this path drop
      // frames.
      if ([object isKindOfClass:UIImage.class]) {
        UIImage* image = (UIImage*)object;
        if (name == "prepareForDisplay") {
          // Animated images need every frame decoded, otherwise all frames are decoded on the main
          // thread the first time they are shown
          if (NacreFramesOfImage(image) != nil) {
            NacrePrepareFramesForDisplay(image, ^(UIImage* ready) {
              [strongSelf settleCall:callId withObject:ready className:"UIImage"];
            });
            return;
          }
          [image prepareForDisplayWithCompletionHandler:^(UIImage* ready) {
            [strongSelf settleCall:callId withObject:ready className:"UIImage"];
          }];
          return;
        }
        if (name == "prepareThumbnailOfSize:") {
          id decoded = DecodeJSON(argsJSON);
          NSArray* args = [decoded isKindOfClass:NSArray.class] ? decoded : @[];
          CGSize size = JSONToSize(args.firstObject);
          if (NacreFramesOfImage(image) != nil) {
            NacrePrepareFramesThumbnail(image, size, ^(UIImage* ready) {
              [strongSelf settleCall:callId withObject:ready className:"UIImage"];
            });
            return;
          }
          [image prepareThumbnailOfSize:size
                      completionHandler:^(UIImage* ready) {
                        [strongSelf settleCall:callId
                                    withObject:ready
                                     className:"UIImage"];
                      }];
          return;
        }
      }
      [strongSelf settleCall:callId with:NO];
    };
    // Async entry points must not let exceptions escape either. Once caught, reject that Promise;
    // otherwise it hangs forever and JS never even gets a timeout
    host.call_async = [weakSelf, callAsync](void* ptr, const std::string& name,
                                            const std::string& argsJSON,
                                            const std::vector<void*>& argPtrs,
                                            int callId) {
      @try {
        callAsync(ptr, name, argsJSON, argPtrs, callId);
      } @catch (NSException* e) {
        std::string text = DescribeException(name.c_str(), e);
        NacreRuntime* strongSelf = weakSelf;
        if (!strongSelf) return;
        auto engine = strongSelf->_engine;
        [strongSelf postToJS:^{
          if (*engine) (*engine)->RejectCall(callId, "Error", text, "null");
        }];
      }
    };
    *engine = std::make_unique<nacre::Engine>(std::move(host));
    nacre_bridge::NacreInstallNativeClasses(engine->get());
    double t2 = NowMs();

    // The first line carries Nacre's own version: reading logs and crash reports requires knowing
    // which version was running. NACRE_VERSION is defined at compile time from project.yml; when
    // another project includes this file without defining it, write unknown instead of failing the
    // build
#ifndef NACRE_VERSION
#define NACRE_VERSION "unknown"
#endif
    WriteRuntimeLog([NSString stringWithFormat:@"Nacre %s, V8 %s initialized in %.1f ms, context ready in %.1f ms",
                                               NACRE_VERSION, nacre::Engine::V8Version(), t1 - t0, t2 - t1]);
  }];

  // Whether the built-in scripts were installed. Set when step 2 fails; step 3 checks it to decide
  // whether to run main.js. Both tasks are on the main queue and their order is deterministic, so a
  // plain shared bool is enough
  auto builtinFailed = std::make_shared<bool>(false);

  // 2. Run the built-in scripts, installing EventTarget / Event / Application / application
  [self postToJS:^{
    if (!*engine) return;
    // The built-in scripts are in the **runtime's own bundle**, not the app's bundle: the runtime
    // is built as a framework and Builtin/parts/ travels with it
    NSBundle* runtimeBundle = [NSBundle bundleForClass:NacreRuntime.class];
    // The built-in script is split into several parts under Builtin/parts/, each a function
    // expression.
    //
    // The core's own parts run first, then those registered by capability packages (Keychain and so
    // on, each under <capability>.framework/Builtin/parts/). They share one ctx, so capability
    // packages can reach what the core exports; the reverse order would not work, because
    // capabilities attach properties to Application, which must already be defined by then.
    //
    // Each group = (script name prefix, bundle). Script names use a nacre:… prefix instead of the
    // file path: a call stack then shows at a glance that it is runtime-internal and which package
    // it came from, the same idea as Node's node:internal/….
    NSMutableArray<NSArray*>* groups = [NSMutableArray array];
    [groups addObject:@[@"nacre:internal/parts/", runtimeBundle]];
    for (NSBundle* bundle in NacreRegisteredPartBundles()) {
      NSString* label = bundle.bundlePath.lastPathComponent.stringByDeletingPathExtension;
      [groups addObject:@[[NSString stringWithFormat:@"nacre:%@/parts/", label], bundle]];
    }

    double t0 = NowMs();
    NSMutableArray<NSString*>* counts = [NSMutableArray array];
    for (NSArray* group in groups) {
      NSString* prefix = group[0];
      NSBundle* bundle = group[1];
      // **The order is set by file names** (00-, 01-…), so they must be sorted:
      // URLsForResourcesWithExtension: does not guarantee an order.
      //
      // The core's scripts live in two places: iOS's own in Builtin/parts/, and the shared ones
      // (the repository's core/builtin/parts/, the Web-standard batch), which end up as parts/ at
      // the bundle root. Both are merged and sorted together, so splitting them changed neither the
      // execution order nor the script names
      NSMutableArray<NSURL*>* found = [NSMutableArray array];
      [found addObjectsFromArray:
          [bundle URLsForResourcesWithExtension:@"js" subdirectory:@"Builtin/parts"] ?: @[]];
      if (groups.firstObject == group) {
        [found addObjectsFromArray:
            [bundle URLsForResourcesWithExtension:@"js" subdirectory:@"parts"] ?: @[]];
      }
      NSArray<NSURL*>* parts =
          [found sortedArrayUsingComparator:^NSComparisonResult(NSURL* a, NSURL* b) {
            return [a.lastPathComponent compare:b.lastPathComponent];
          }];
      // Having no part at all is fatal too: without the core there is no API at all; a capability
      // package that registered but shipped no scripts is a packaging error, and half-installed is
      // harder to debug than not installed
      if (parts.count == 0) {
        (*engine)->FinishBuiltinParts();
        *builtinFailed = true;
        WriteRuntimeLog([NSString stringWithFormat:
            @"builtin scripts %@*.js are missing; the upper-layer API is incomplete", prefix]);
        return;
      }
      for (NSURL* url in parts) {
        NSString* source = [NSString stringWithContentsOfURL:url
                                                    encoding:NSUTF8StringEncoding
                                                       error:nil];
        NSString* name = [prefix stringByAppendingString:url.lastPathComponent];
        // Any failing part is treated as fatal and **names the file**: later parts would keep
        // running on a half-installed state, going further wrong and becoming harder to debug
        if (!source || !(*engine)->RunBuiltinPart({name.UTF8String, source.UTF8String})) {
          (*engine)->FinishBuiltinParts();
          *builtinFailed = true;
          WriteRuntimeLog([NSString stringWithFormat:
              @"builtin script %@ failed; the upper-layer API is incomplete", name]);
          return;
        }
      }
      [counts addObject:groups.firstObject == group
          ? [NSString stringWithFormat:@"%lu parts", (unsigned long)parts.count]
          : [NSString stringWithFormat:@"%lu from %@", (unsigned long)parts.count,
                 bundle.bundlePath.lastPathComponent.stringByDeletingPathExtension]];
    }
    (*engine)->FinishBuiltinParts();
    WriteRuntimeLog([NSString stringWithFormat:@"builtin script ready in %.1f ms (%@)",
                                               NowMs() - t0,
                                               [counts componentsJoinedByString:@" + "]]);
  }];

  // 3. Load and run main.js
  [self postToJS:^{
    if (!*engine) return;
    // Don't run the app script if the built-in scripts did not install. When the step above fails
    // it only returns from its own task; this task was queued long before, and without this check
    // main.js would start in a half-installed environment, reporting errors far from the real cause
    if (*builtinFailed) {
      WriteRuntimeLog(@"main.js was not loaded because the builtin scripts failed to load");
      return;
    }
    NSURL* url = [dir URLByAppendingPathComponent:@"main.js"];
    NSError* error = nil;
    NSString* source = [NSString stringWithContentsOfURL:url encoding:NSUTF8StringEncoding error:&error];
    if (!source) {
      WriteRuntimeLog([NSString stringWithFormat:@"cannot read main.js: %@", error.localizedDescription]);
      return;
    }
    double t0 = NowMs();
    bool ok = (*engine)->Evaluate({"main.js", source.UTF8String});
    WriteRuntimeLog([NSString stringWithFormat:@"main.js %@ in %.1f ms", ok ? @"finished" : @"failed", NowMs() - t0]);
  }];

  [self installIdleObserver];
  [self installNotificationObservers];
}

// The Engine says "call me after delay_ms". Each call queues a new block and moves the generation
// forward, so blocks queued earlier find themselves stale (see _wakeupGeneration).
- (void)scheduleWakeupAfter:(double)delayMs {
  // Invalidate old appointments every time: the generation changes, so a previously queued block
  // wakes up, finds itself stale and returns.
  const uint64_t generation = ++_wakeupGeneration;
  if (delayMs < 0) return;  // heap is empty: only invalidate, schedule nothing new

  auto engine = _engine;
  __weak NacreRuntime* weakSelf = self;
  dispatch_block_t wake = ^{
    NacreRuntime* strongSelf = weakSelf;
    if (!strongSelf || strongSelf->_wakeupGeneration != generation) return;
    if (*engine) (*engine)->FireDueTimers();
  };
  // Zero delay uses dispatch_async, not dispatch_after.
  //
  // They are not equivalent: dispatch_after goes through a kernel timer even with zero delay, so it
  // is enqueued later than an immediate dispatch_async. In practice setTimeout(fn, 0) then landed
  // after tasks queued later. Deferred settlement of unhandled rejections hit exactly this: the
  // handler attached in a timer should have suppressed the report, but the report ran first.
  if (delayMs <= 0) {
    dispatch_async(dispatch_get_main_queue(), wake);
  } else {
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(delayMs * NSEC_PER_MSEC)),
                   dispatch_get_main_queue(), wake);
  }
}

// When the main thread's run loop is about to wait (nothing to do), hand that idle time to V8. This
// is how Chrome does incremental GC in the gaps between frames; with no idle tasks this call costs
// almost nothing.
- (void)installIdleObserver {
  auto engine = _engine;
  _idleObserver = CFRunLoopObserverCreateWithHandler(
      kCFAllocatorDefault, kCFRunLoopBeforeWaiting, /*repeats=*/true, /*order=*/0,
      ^(CFRunLoopObserverRef observer, CFRunLoopActivity activity) {
        if (*engine) (*engine)->RunIdleTasks(0.005);
      });
  CFRunLoopAddObserver(CFRunLoopGetMain(), _idleObserver, kCFRunLoopCommonModes);
}

// Native notification arrives on the main thread -> posted to the JS thread's task queue ->
// dispatched to application on the JS thread. It is one-way: native does not wait for JS's result,
// so all these events are cancelable: false.
- (void)installNotificationObservers {
  auto engine = _engine;
  auto snapshot = _snapshot;
  __weak NacreRuntime* weakSelf = self;

  // Notification -> JS event name.
  // Rule: an exposed state must come with both "read" and "change notification", otherwise JS can
  // only poll, and we do not even have timers here, so it would be completely unobservable.
  //
  // The four foreground/background ones are app-level aggregate states and use UIApplication's
  // notifications: Apple deprecated the delegate methods, not the notifications. Once scene objects
  // are done, the scene level covers "this window" and this covers "the aggregate of all scenes";
  // both coexist.
  NSDictionary<NSNotificationName, NSString*>* map = @{
    UIApplicationDidReceiveMemoryWarningNotification : @"memorywarning",
    UIApplicationUserDidTakeScreenshotNotification : @"screenshot",
    UIApplicationSignificantTimeChangeNotification : @"significanttimechange",
    UIApplicationWillTerminateNotification : @"beforeterminate",
    UIContentSizeCategoryDidChangeNotification : @"contentsizecategorychange",
    NSCurrentLocaleDidChangeNotification : @"localechange",
    UIApplicationProtectedDataDidBecomeAvailable : @"protecteddataavailable",
    UIApplicationProtectedDataWillBecomeUnavailable : @"protecteddataunavailable",
    UIApplicationBackgroundRefreshStatusDidChangeNotification : @"backgroundrefreshstatuschange",
    UIApplicationDidBecomeActiveNotification : @"active",
    UIApplicationWillResignActiveNotification : @"inactive",
    UIApplicationDidEnterBackgroundNotification : @"background",
    UIApplicationWillEnterForegroundNotification : @"foreground",
  };

  [map enumerateKeysAndObjectsUsingBlock:^(NSNotificationName name, NSString* type, BOOL* stop) {
    id token = [NSNotificationCenter.defaultCenter
        addObserverForName:name
                    object:nil
                     queue:NSOperationQueue.mainQueue
                usingBlock:^(NSNotification* _) {
                  // We're on the main thread here; reading UIKit is safe
                  RebuildEnvironment(snapshot);
                  if (type.length == 0) return;
                  NacreRuntime* strongSelf = weakSelf;
                  if (!strongSelf) return;
                  std::string eventType = type.UTF8String;
                  [strongSelf postToJS:^{
                    if (!*engine) return;
                    (*engine)->EmitAppEvent(eventType);
                    // Memory warning: JS listeners run first and drop their caches, then V8
                    // collects, so objects the listeners just released are collected this time. The
                    // other way round they would wait for the next GC
                    if (eventType == "memorywarning") (*engine)->NotifyMemoryPressure();
                  }];
                }];
    [self->_observers addObject:token];
  }];

  // Scene connect and disconnect. The event carries the scene object, the only way for JS to get a
  // scene, because application.scenes is empty at launch.
  NSDictionary<NSNotificationName, NSString*>* sceneEvents = @{
    UISceneWillConnectNotification : @"sceneconnect",
    UISceneDidDisconnectNotification : @"scenedisconnect",
  };
  [sceneEvents enumerateKeysAndObjectsUsingBlock:^(NSNotificationName name, NSString* type, BOOL* stop) {
    id token = [NSNotificationCenter.defaultCenter
        addObserverForName:name
                    object:nil
                     queue:NSOperationQueue.mainQueue
                usingBlock:^(NSNotification* note) {
                  UIScene* scene = note.object;
                  if (!IsAppFacingScene(scene)) return;
                  NacreRuntime* strongSelf = weakSelf;
                  if (!strongSelf) return;
                  std::string eventType = type.UTF8String;
                  // The block holds the scene strongly so it is still alive when delivered on the
                  // next turn
                  [strongSelf postToJS:^{
                    if (!*engine) return;
                    (*engine)->EmitAppEventWithObject(
                        eventType, "scene", {NacreKeep(scene), "UIWindowScene"});
                  }];
                }];
    [self->_observers addObject:token];
  }];

  // The scene's own foreground/background changes. Dispatched to the scene object itself, not
  // application: the four events of the same name on application are "the aggregate state of all
  // scenes", a different meaning. By the completeness rule: activationState is readable, so it must
  // have a change notification.
  NSDictionary<NSNotificationName, NSString*>* sceneLifecycle = @{
    UISceneDidActivateNotification : @"active",
    UISceneWillDeactivateNotification : @"inactive",
    UISceneWillEnterForegroundNotification : @"foreground",
    UISceneDidEnterBackgroundNotification : @"background",
  };
  [sceneLifecycle enumerateKeysAndObjectsUsingBlock:^(NSNotificationName name, NSString* type, BOOL* stop) {
    id token = [NSNotificationCenter.defaultCenter
        addObserverForName:name
                    object:nil
                     queue:NSOperationQueue.mainQueue
                usingBlock:^(NSNotification* note) {
                  UIScene* scene = note.object;
                  if (!IsAppFacingScene(scene)) return;
                  NacreRuntime* strongSelf = weakSelf;
                  if (!strongSelf) return;
                  std::string eventType = type.UTF8String;
                  [strongSelf postToJS:^{
                    if (!*engine) return;
                    (*engine)->EmitObjectEvent({NacreKeep(scene), "UIWindowScene"},
                                               eventType);
                  }];
                }];
    [self->_observers addObject:token];
  }];

  // Window key and visibility changes. By the completeness rule: isKeyWindow and isHidden are both
  // readable, so they must have change notifications, otherwise JS can only poll, and we do not
  // even have timers here, so it would be completely unobservable.
  //
  // The event names do not copy the "state name" style of the scene side (active / foreground…):
  // the scene's activationState is an enum with ready-made state names; on the window side key and
  // visible are two independent booleans with no state names, so action names are used.
  NSDictionary<NSNotificationName, NSString*>* windowEvents = @{
    UIWindowDidBecomeKeyNotification : @"becomekey",
    UIWindowDidResignKeyNotification : @"resignkey",
    UIWindowDidBecomeVisibleNotification : @"becomevisible",
    UIWindowDidBecomeHiddenNotification : @"becomehidden",
  };
  [windowEvents enumerateKeysAndObjectsUsingBlock:^(NSNotificationName name, NSString* type, BOOL* stop) {
    id token = [NSNotificationCenter.defaultCenter
        addObserverForName:name
                    object:nil
                     queue:NSOperationQueue.mainQueue
                usingBlock:^(NSNotification* note) {
                  UIWindow* window = note.object;
                  if (![window isKindOfClass:UIWindow.class]) return;
                  NacreRuntime* strongSelf = weakSelf;
                  if (!strongSelf) return;
                  std::string eventType = type.UTF8String;
                  [strongSelf postToJS:^{
                    if (!*engine) return;
                    (*engine)->EmitObjectEvent({NacreKeep(window), "UIWindow"},
                                               eventType);
                  }];
                }];
    [self->_observers addObject:token];
  }];

  // This notification only exists on iOS 27, but the matching property is already exposed, and
  // leaving it unwired would be incomplete.
  //
  // #if covers compile time (the Xcode 26 SDK lacks the symbol; @available alone does not compile),
  // @available covers run time. A build made with the older SDK never posts this event and the
  // property is always false; see the same handling in NacreConvert.mm.
#if defined(__IPHONE_OS_VERSION_MAX_ALLOWED) && __IPHONE_OS_VERSION_MAX_ALLOWED >= 270000
  if (@available(iOS 27.0, *)) {
    id token = [NSNotificationCenter.defaultCenter
        addObserverForName:UIApplicationSystemPrefersReducedResourceUsageDidChangeNotification
                    object:nil
                     queue:NSOperationQueue.mainQueue
                usingBlock:^(NSNotification* _) {
                  RebuildEnvironment(snapshot);
                  NacreRuntime* strongSelf = weakSelf;
                  if (!strongSelf) return;
                  [strongSelf postToJS:^{
                    if (*engine) (*engine)->EmitAppEvent("reducedresourceusagechange");
                  }];
                }];
    [_observers addObject:token];
  }
#endif
}

// Control events: deferred one turn before entering JS, like other native notifications. A strong
// reference to the control is captured here so it is still alive when the block runs.
- (void)emitControlEvent:(NSString*)type from:(UIControl*)control event:(UIEvent*)event {
  // Only touch-type events carry a payload; the JS side "attaches the payload if it gets one", so
  // it does not need to mirror this table.
  //
  // **The location must be taken here**: the event enters JS one turn later, when the UIEvent is
  // gone. Same criterion as an animation's stop carrying finished: that information cannot be read
  // back later.
  if (!IsTouchControlEvent(type)) {
    [self emitEvent:type from:control className:"UIControl" then:nil];
    return;
  }
  UITouch* touch = [event touchesForView:control].anyObject;
  NSString* json;
  if (touch == nil) {
    // The sendActionsForControlEvents path has no UIEvent at all. Give null, not (0,0): (0,0) is a
    // valid coordinate and cannot be told apart from "no touch"
    json = @"{\"location\":null,\"tapCount\":0}";
  } else {
    CGPoint p = [touch locationInView:control];
    json = [NSString stringWithFormat:
                @"{\"location\":{\"x\":%.6f,\"y\":%.6f},\"tapCount\":%ld}",
                p.x, p.y, (long)touch.tapCount];
  }
  [self emitEvent:type
             from:control
        className:"UIControl"
             json:json.UTF8String
       eventClass:"UIControlTouchEvent"];
}

// The generic "something happened natively, tell JS". Deferred one turn; `completion` runs after
// dispatch and clears the coalescing flag. Clearing after dispatch means events of the same kind
// that happen before the dispatch are coalesced.
- (void)emitEvent:(NSString*)type
             from:(id)object
        className:(const char*)className
             then:(dispatch_block_t)completion {
  auto engine = _engine;
  std::string t = type.UTF8String;
  std::string cls = className;
  [self postToJS:^{
    if (*engine) (*engine)->EmitObjectEvent({NacreKeep(object), cls}, t);
    if (completion) completion();
  }];
}

// An event carrying a native object as payload. Deferred one turn, like the others.
- (void)emitEvent:(NSString*)type
             from:(id)object
        className:(const char*)className
             with:(id)payload
    payloadClass:(const char*)payloadClass
      eventClass:(const char*)eventClass {
  auto engine = _engine;
  std::string t = type.UTF8String;
  std::string cls = className;
  std::string payloadCls = payloadClass;
  std::string eventCls = eventClass != nullptr ? eventClass : "";
  [self postToJS:^{
    if (*engine) {
      (*engine)->EmitObjectEventWith({NacreKeep(object), cls}, t,
                                     {NacreKeep(payload), payloadCls}, eventCls);
    }
  }];
}

// An event carrying a JSON value as payload. An animation's stop needs to carry finished, and that
// fact **cannot be read** from the animation object; that is the criterion for whether an event
// carries data.
- (void)emitEvent:(NSString*)type
             from:(id)object
        className:(const char*)className
             json:(const std::string&)json
       eventClass:(const char*)eventClass {
  auto engine = _engine;
  std::string t = type.UTF8String;
  std::string cls = className;
  std::string payload = json;
  std::string eventCls = eventClass != nullptr ? eventClass : "";
  [self postToJS:^{
    if (*engine) {
      (*engine)->EmitObjectEventWithJSON({NacreKeep(object), cls}, t, payload, false, eventCls);
    }
  }];
}

// presentationController only exists once presentation starts, so this method is called in two
// places: when JS subscribes (possibly before presentation, then it is remembered), and at present.
- (void)installPresentationDelegate:(UIViewController*)vc {
  NacrePresentationDelegate* d =
      objc_getAssociatedObject(vc, kNacrePresentationDelegateKey);
  if (d == nil || d.types.count == 0) return;
  UIPresentationController* pc = vc.presentationController;
  if (pc == nil) return;
  // Some presentation controllers don't allow changing the delegate: an alert's throws
  // NSInternalInconsistencyException. One caller of this method is in the completion block of
  // present, where there is no entry guard, so an exception there terminates the app (observed
  // crashing in practice). Catch it and log a line; that page's dismiss events are then not
  // received, and the domain that claims it is responsible for them (see NacreAlerts.mm)
  @try {
    nacre_bridge::NacreAddDelegatePart(pc, d);
  } @catch (NSException* e) {
    WriteRuntimeLog([NSString stringWithFormat:
        @"presentation delegate not installed on %@: %@",
        NSStringFromClass([vc class]), e.reason ?: e.name]);
  }
}

// Per-object subscription. on=YES when a type gets its first listener on the JS side, on=NO when
// the last one is removed.
- (NacreSubscribed)setSubscription:(id)object
                   type:(const std::string&)type
                     on:(BOOL)on
                  error:(std::string*)error {
  // Trait collection changed. Views, pages and scenes all accept this one event name, while their
  // own branches (controls, scrolling, navigation, tab, modal) accept only their own names, so it
  // is matched by name before splitting by class
  {
    __weak NacreRuntime* weakSelf = self;
    NacreTraitEmit emit = ^(id environment, UITraitCollection* previous) {
      const char* cls =
          [environment isKindOfClass:UIViewController.class] ? "UIViewController"
          : [environment isKindOfClass:UIWindowScene.class]  ? "UIWindowScene"
                                                             : "UIView";
      [weakSelf emitEvent:@"traitchange"
                     from:environment
                className:cls
                     with:previous
             payloadClass:"UITraitCollection"
               eventClass:"UITraitChangeEvent"];
    };
    if (TraitSetSubscription(object, @(type.c_str()), on, emit, error)) return true;
  }
  return [self routeSubscription:object type:type on:on error:error];
}

// Split into branches by the object's class
- (NacreSubscribed)routeSubscription:(id)object
                     type:(const std::string&)type
                       on:(BOOL)on
                    error:(std::string*)error {
  // Registered domains are asked first (NacreRegisterDomain). Gestures and the pasteboard go this
  // way: the trampoline and the event name table live in the domain's own file, events come out
  // through NacreEmitEvent…, and this file does not know them. Newly bound classes use this too;
  // the branches below predate the registration mechanism
  {
    NacreSubscribed answer = NacreDomainSubscribe(object, @(type.c_str()), on, error);
    if (answer.kind != NacreSubscribed::NotMine) return answer;
  }
  if ([object isKindOfClass:NSUserDefaults.class]) {
    NSUserDefaults* defaults = (NSUserDefaults*)object;
    if (type != "change") {
      // Reported through EnumError like other domains: the subscription entry point recognizes
      // "unknown event name" by the flag it sets
      return NacreSubscribed::UnknownEvent;
    }
    NacreDefaultsObserver* observer =
        objc_getAssociatedObject(defaults, kNacreDefaultsObserverKey);
    if (on) {
      if (observer != nil) return true;
      observer = [NacreDefaultsObserver new];
      observer.runtime = self;
      observer.defaults = defaults;
      objc_setAssociatedObject(defaults, kNacreDefaultsObserverKey, observer,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
      // object is nil so there is no filtering by sender: the header does not promise which
      // instance posts this notification, and the process only has `standard`, so filtering brings
      // only risk, no benefit
      [NSNotificationCenter.defaultCenter addObserver:observer
                                             selector:@selector(defaultsChanged:)
                                                 name:NSUserDefaultsDidChangeNotification
                                               object:nil];
    } else if (observer != nil) {
      [NSNotificationCenter.defaultCenter removeObserver:observer];
      objc_setAssociatedObject(defaults, kNacreDefaultsObserverKey, nil,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
    return true;
  }
  if ([object isKindOfClass:UIBarButtonItem.class]) {
    UIBarButtonItem* item = (UIBarButtonItem*)object;
    NSString* name = @(type.c_str());
    if (!IsBarButtonEventName(name)) {
      return NacreSubscribed::UnknownEvent;
    }
    NSMutableDictionary<NSString*, NacreControlTarget*>* table =
        objc_getAssociatedObject(item, kNacreControlTargetsKey);
    if (table == nil) {
      table = [NSMutableDictionary dictionary];
      objc_setAssociatedObject(item, kNacreControlTargetsKey, table,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
    if (on) {
      if (table[name] != nil) return true;
      NacreControlTarget* target = [NacreControlTarget new];
      target.runtime = self;
      target.type = name;
      table[name] = target;
      // target is weak, so the trampoline is held by the associated object above
      item.target = target;
      item.action = @selector(fireBarButton:);
    } else if (table[name] != nil) {
      item.target = nil;
      item.action = nil;
      [table removeObjectForKey:name];
    }
    return true;
  }
  if ([object isKindOfClass:NSURLSessionWebSocketTask.class]) {
    // Only validate the name. The delegate always fires; with no listeners dispatchEvent is
    // naturally a no-op
    static NSSet<NSString*>* names;
    static dispatch_once_t once;
    dispatch_once(&once, ^{
      names = [NSSet setWithArray:@[ @"open", @"message", @"error", @"close" ]];
    });
    NSString* name = @(type.c_str());
    if (![names containsObject:name]) {
      return NacreSubscribed::UnknownEvent;
    }
    return true;
  }
  // Placed after UINavigationController (migrated): UIViewController handles modal presentation events
  if ([object isKindOfClass:UIViewController.class]) {
    UIViewController* vc = (UIViewController*)object;
    NSString* name = @(type.c_str());
    if (![name isEqualToString:@"@dismissed"] && !IsPresentationEventName(name)) {
      return NacreSubscribed::UnknownEvent;
    }
    NacrePresentationDelegate* d =
        objc_getAssociatedObject(vc, kNacrePresentationDelegateKey);
    if (on) {
      if (d == nil) {
        d = [NacrePresentationDelegate new];
        d.runtime = self;
        d.types = [NSMutableSet set];
        objc_setAssociatedObject(vc, kNacrePresentationDelegateKey, d,
                                 OBJC_ASSOCIATION_RETAIN_NONATOMIC);
      }
      [d.types addObject:name];
      // If already presenting, install now; if not yet, present installs it again
      [self installPresentationDelegate:vc];
    } else if (d != nil) {
      [d.types removeObject:name];
      if (d.types.count == 0) {
        UIPresentationController* pc = vc.presentationController;
        if (pc != nil) {
          @try { nacre_bridge::NacreRemoveDelegatePart(pc, d); } @catch (NSException*) {}
        }
        objc_setAssociatedObject(vc, kNacrePresentationDelegateKey, nil,
                                 OBJC_ASSOCIATION_RETAIN_NONATOMIC);
      }
    }
    return true;
  }
  if ([object isKindOfClass:UIScrollView.class]) {
    UIScrollView* sv = (UIScrollView*)object;
    NSString* name = @(type.c_str());
    if (!IsScrollEventName(name)) {
      return NacreSubscribed::UnknownEvent;
    }
    NacreScrollDelegate* d =
        objc_getAssociatedObject(sv, kNacreScrollDelegateKey);
    if (on) {
      if (d == nil) {
        d = [NacreScrollDelegate new];
        d.runtime = self;
        d.types = [NSMutableSet set];
        objc_setAssociatedObject(sv, kNacreScrollDelegateKey, d,
                                 OBJC_ASSOCIATION_RETAIN_NONATOMIC);
        // Don't assign sv.delegate directly: other domains may need this slot too (list events and
        // scroll events share the same delegate), so add to it and let the forwarding object
        // distribute
        NacreAddDelegatePart(sv, d);
      }
      [d.types addObject:name];
    } else if (d != nil) {
      [d.types removeObject:name];
      // When no listener remains, remove the delegate and go back to zero overhead
      if (d.types.count == 0) {
        NacreRemoveDelegatePart(sv, d);
        objc_setAssociatedObject(sv, kNacreScrollDelegateKey, nil,
                                 OBJC_ASSOCIATION_RETAIN_NONATOMIC);
      }
    }
    return true;
  }
  if (![object isKindOfClass:UIControl.class]) {
    return NacreSubscribed::UnknownEvent;
  }
  UIControl* control = (UIControl*)object;
  NSString* name = @(type.c_str());
  UIControlEvents bit;
  if (!ControlEventFromName(name, &bit)) {
    return NacreSubscribed::UnknownEvent;
  }
  NSMutableDictionary<NSString*, NacreControlTarget*>* table =
      objc_getAssociatedObject(control, kNacreControlTargetsKey);
  if (table == nil) {
    table = [NSMutableDictionary dictionary];
    objc_setAssociatedObject(control, kNacreControlTargetsKey, table,
                             OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  }
  if (on) {
    if (table[name] != nil) return true;   // already subscribed to this type
    NacreControlTarget* target = [NacreControlTarget new];
    target.runtime = self;
    target.type = name;
    table[name] = target;
    [control addTarget:target action:@selector(fire:forEvent:) forControlEvents:bit];
  } else {
    NacreControlTarget* target = table[name];
    if (target == nil) return true;
    [control removeTarget:target action:@selector(fire:forEvent:) forControlEvents:bit];
    [table removeObjectForKey:name];
  }
  return true;
}

// Deliver the result of a JS-initiated async call back to the JS thread
- (void)settleCall:(int)callId with:(BOOL)value {
  auto engine = _engine;
  [self postToJS:^{
    if (*engine) (*engine)->SettleBool(callId, value ? true : false);
  }];
}

// The call_async channel only promises "settle call_id asynchronously", not what to settle it with.
// openURL settles with a boolean, image decoding with a native object; they share the same path.
- (void)settleCall:(int)callId withObject:(id)object className:(const char*)className {
  auto engine = _engine;
  std::string name = className;
  // Capture the object itself, not a raw pointer: the block only runs on the next turn of the main
  // queue, and someone must hold it in the meantime, or SettleObject gets a dangling pointer.
  [self postToJS:^{
    if (*engine) (*engine)->SettleObject(callId, {NacreKeep(object), name});
  }];
}

// JS now runs on the main thread. dispatch_async is still used instead of a direct call: it keeps
// each round of JS execution separate and never re-entered in the middle of a UIKit operation. The
// exception is synchronous callbacks (see the NacreSetSyncSinks section): the system needs an
// answer on the spot and does not go through here.
- (void)postToJS:(dispatch_block_t)block {
  auto engine = _engine;
  dispatch_async(dispatch_get_main_queue(), ^{
    block();
    // After each task, process tasks posted by the V8 platform (microtasks are drained
    // automatically by kAuto)
    if (*engine) (*engine)->PumpMessageLoop();
  });
}

- (void)dealloc {
  for (id token in _observers) [NSNotificationCenter.defaultCenter removeObserver:token];
  [_observers removeAllObjects];
  if (_idleObserver) {
    CFRunLoopRemoveObserver(CFRunLoopGetMain(), _idleObserver, kCFRunLoopCommonModes);
    CFRelease(_idleObserver);
    _idleObserver = NULL;
  }
  // Invalidate all queued wakeups; when they wake up, weakSelf is already nil as well
  _wakeupGeneration++;
  [_fetch invalidate];
  // Engine and JS share a thread (the main thread) and dealloc is on the main thread too, so
  // destroy directly
  _engine->reset();
}

@end
