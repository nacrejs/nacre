#import "NacreRuntime.h"
#import "NacreRuntimeInternal.h"
#import "NacreFetchService.h"

#import <AppKit/AppKit.h>
#import <os/log.h>
#import <objc/runtime.h>

#include <memory>
#include <mutex>
#include <string>

#include "Engine.h"
#include "Bridge/NacreBridge.h"

using namespace nacre_bridge;

const void* kNacreDefaultsObserverKey = &kNacreDefaultsObserverKey;

@implementation NacreDefaultsObserver
- (void)defaultsChanged:(NSNotification*)note {
  NSUserDefaults* d = self.defaults;
  if (d == nil) return;
  [self.runtime emitEvent:@"change" from:d className:"NSUserDefaults" then:nil];
}
@end

static std::string InjectEventAttachments(
    const std::string& json,
    const std::vector<NacreEventAttachment>& attachments) {
  if (attachments.empty()) return json;
  id parsed = (json.empty() || json == "null") ? nil : DecodeJSON(json);
  NSMutableDictionary* dict = [parsed isKindOfClass:NSDictionary.class]
      ? [parsed mutableCopy]
      : [NSMutableDictionary dictionary];
  NSMutableArray<NSString*>* fields =
      [NSMutableArray arrayWithCapacity:attachments.size()];
  for (const NacreEventAttachment& att : attachments) {
    [fields addObject:@(att.field.c_str())];
  }
  dict[@"__nacreAttachments"] = fields;
  return EncodeJSON(dict);
}

static std::string DescribeException(const char* where, NSException* e) {
  NSString* text = [NSString stringWithFormat:@"%s raised %@: %@", where, e.name,
                                              e.reason ?: @"(no reason)"];
  WriteRuntimeLog([@"native exception caught, " stringByAppendingString:text]);
  return NacreUTF8(text);
}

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

@implementation NacreRuntime {
  BOOL _started;
  std::shared_ptr<std::unique_ptr<nacre::Engine>> _engine;
  std::shared_ptr<AppSnapshot> _snapshot;
  NSMutableArray* _observers;
  CFRunLoopObserverRef _idleObserver;
  NacreFetchService* _fetch;
  dispatch_queue_t _fetchWorkQueue;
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
  dispatch_async(_fetchWorkQueue, ^{
    if ([kind isEqualToString:@"text"]) {
      NSString* text = NacreDecodeUtf8(data);
      const std::string json = EncodeJSON(text);
      dispatch_async(dispatch_get_main_queue(), ^{
        if (*engine) (*engine)->SettleJSON(callId, json);
      });
    } else {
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

  _snapshot->infoJSON = InfoDictionaryJSON();
  RebuildEnvironment(_snapshot);
  InstallAppDelegateHooks(self);

  auto engine = _engine;
  auto snapshot = _snapshot;
  NSURL* dir = [directory copy];
  __weak NacreRuntime* weakSelf = self;

  // Initialize V8, install built-in scripts, and evaluate main.js synchronously inside
  // applicationWillFinishLaunching so JS listeners (applicationdidfinishlaunching, etc.) are
  // registered before AppKit posts applicationDidFinishLaunching:.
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
  host.open_url = [weakSelf](const std::string& url, int callId) {
    NSString* text = [NSString stringWithUTF8String:url.c_str()];
    NSURL* target = text.length ? [NSURL URLWithString:text] : nil;
    NacreRuntime* strongSelf = weakSelf;
    if (!strongSelf) return;
    if (!target) {
      [strongSelf settleCall:callId with:NO];
      return;
    }
    BOOL ok = [NSWorkspace.sharedWorkspace openURL:target];
    [strongSelf settleCall:callId with:ok];
  };
  host.retain_native = [](void* ptr) {
    if (ptr) CFRetain((CFTypeRef)ptr);
  };
  host.release_native = [](void* ptr) {
    if (ptr) CFRelease((CFTypeRef)ptr);
  };
  host.read_property = [](void* ptr, const std::string& name) {
    return Guarded(name.c_str(), nullptr, [&] {
      return ReadNativePropertyJSON((__bridge id)ptr, name);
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
                              const std::vector<void*>& argPtrs, std::string* error) {
    return Guarded(name.c_str(), error, [&] {
      return CallClassMethod(className, name, argsJSON, argPtrs, error);
    });
  };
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
  host.fetch_read_body = [weakSelf](int requestId, const std::string& kind, int callId) {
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
  host.read_object_async = [weakSelf](void* ptr, const std::string& kind, int callId) {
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
  host.crypto_op = [weakSelf](nacre::CryptoRequest request, int callId) {
    NacreRuntime* strongSelf = weakSelf;
    if (strongSelf) [strongSelf cryptoOp:std::move(request) callId:callId];
  };
  host.schedule_wakeup = [weakSelf](double delayMs) {
    NacreRuntime* strongSelf = weakSelf;
    if (strongSelf) [strongSelf scheduleWakeupAfter:delayMs];
  };
  host.post_task = [weakSelf](std::function<void()> task) {
    NacreRuntime* strongSelf = weakSelf;
    if (!strongSelf) return;
    auto eng = strongSelf->_engine;
    dispatch_async(dispatch_get_main_queue(), ^{
      if (*eng) task();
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
    auto eng = strongSelf->_engine;
    NacreAsyncDone settle = ^(NacreAsyncResult* r) {
      if (r.isError) {
        std::string errName = r.errorName.length ? r.errorName.UTF8String : "Error";
        std::string errMessage = r.errorMessage.length ? r.errorMessage.UTF8String : "";
        std::string detail = EncodeJSON(@{@"code": @(r.errorCode),
                                          @"domain": r.errorDomain ?: @""});
        [strongSelf postToJS:^{
          if (*eng) (*eng)->RejectCall(callId, errName, errMessage, detail);
        }];
      } else if (r.bytes != nil) {
        NSData* data = r.bytes;
        const void* bytes = data.bytes;
        const size_t length = data.length;
        void* owned = (void*)CFBridgingRetain(data);
        [strongSelf postToJS:^{
          if (!*eng) {
            CFRelease(owned);
            return;
          }
          (*eng)->SettleBytes(
              callId, (void*)bytes, length,
              [](void* d, size_t len, void* info) { CFRelease(info); }, owned);
        }];
      } else if (r.json != nil) {
        std::string json = EncodeJSON(r.json);
        [strongSelf postToJS:^{
          if (*eng) (*eng)->SettleJSON(callId, json);
        }];
      } else {
        BOOL value = r.boolValue;
        [strongSelf postToJS:^{
          if (*eng) (*eng)->SettleBool(callId, value);
        }];
      }
    };
    if (NacreDispatchAsyncMethod(object, name, argsJSON, argPtrs, settle)) return;
    if (FileSystemCallAsync(object, name, argsJSON, argPtrs, settle)) return;
    if (WebSocketCallAsync(object, name, argsJSON, argPtrs, settle)) return;
    [strongSelf settleCall:callId with:NO];
  };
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
      auto eng = strongSelf->_engine;
      [strongSelf postToJS:^{
        if (*eng) (*eng)->RejectCall(callId, "Error", text, "null");
      }];
    }
  };

  NacreSetEventSink(^(id object, const char* className, NSString* type, NSString* json,
                      id payload, const char* payloadClass, const char* eventClass,
                      const std::vector<NacreEventAttachment>& attachments) {
    NacreRuntime* strongSelf = weakSelf;
    if (strongSelf == nil) return;
    if (json != nil) {
      [strongSelf emitEvent:type
                       from:object
                  className:className
                       json:json.UTF8String
                attachments:attachments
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
  NacreSetSyncSinks(
      ^BOOL(id object, const char* className, NSString* type, NSString* json, BOOL cancelable,
            const char* eventClass, const std::vector<NacreEventAttachment>& attachments) {
        NacreRuntime* strongSelf = weakSelf;
        if (strongSelf == nil) return NO;
        auto eng = strongSelf->_engine;
        if (!*eng) return NO;
        const bool nested = (*eng)->IsInJS();
        const std::string payload = InjectEventAttachments(
            json != nil ? json.UTF8String : "null", attachments);
        ScopedEventAttachments attScope(attachments);
        const bool prevented = (*eng)->EmitObjectEventWithJSON(
            {NacreKeep(object), className}, type.UTF8String,
            payload, cancelable == YES,
            eventClass != nullptr ? eventClass : "");
        if (!nested) (*eng)->PumpMessageLoop();
        return prevented ? YES : NO;
      },
      ^(NSInteger blockId, NSString* argsJSON, BOOL later) {
        NacreRuntime* strongSelf = weakSelf;
        if (strongSelf == nil) return;
        auto eng = strongSelf->_engine;
        const int block = (int)blockId;
        std::string args = argsJSON.UTF8String ?: "[]";
        if (later) {
          [strongSelf postToJS:^{
            if (*eng) (*eng)->CallBlock(block, args);
          }];
          return;
        }
        if (!*eng) return;
        const bool nested = (*eng)->IsInJS();
        (*eng)->CallBlock(block, args);
        if (!nested) (*eng)->PumpMessageLoop();
      });
  NacreSetAnswerSink(^NSString*(id object, const char* className, NSString* type,
                                NSString* json, NSString* field, const char* eventClass,
                                const std::vector<NacreEventAttachment>& attachments) {
    NacreRuntime* strongSelf = weakSelf;
    if (strongSelf == nil) return nil;
    auto eng = strongSelf->_engine;
    if (!*eng) return nil;
    const bool nested = (*eng)->IsInJS();
    const std::string payload = InjectEventAttachments(
        json != nil ? json.UTF8String : "null", attachments);
    ScopedEventAttachments attScope(attachments);
    const std::string answer = (*eng)->EmitObjectEventForAnswer(
        {NacreKeep(object), className}, type.UTF8String,
        payload, field.UTF8String,
        eventClass != nullptr ? eventClass : "");
    if (!nested) (*eng)->PumpMessageLoop();
    return answer.empty() ? nil : @(answer.c_str());
  });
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

  *engine = std::make_unique<nacre::Engine>(std::move(host));
  nacre_bridge::NacreInstallNativeClasses(engine->get());
  double t2 = NowMs();

#ifndef NACRE_VERSION
#define NACRE_VERSION "unknown"
#endif
  WriteRuntimeLog([NSString stringWithFormat:@"Nacre %s, V8 %s initialized in %.1f ms, context ready in %.1f ms",
                                             NACRE_VERSION, nacre::Engine::V8Version(), t1 - t0, t2 - t1]);

  // Run built-in scripts.
  bool builtinOK = true;
  NSBundle* runtimeBundle = [NSBundle bundleForClass:NacreRuntime.class];
  NSMutableArray<NSArray*>* groups = [NSMutableArray array];
  [groups addObject:@[@"nacre:internal/parts/", runtimeBundle]];
  for (NSBundle* bundle in NacreRegisteredPartBundles()) {
    NSString* label = bundle.bundlePath.lastPathComponent.stringByDeletingPathExtension;
    [groups addObject:@[[NSString stringWithFormat:@"nacre:%@/parts/", label], bundle]];
  }

  double tb0 = NowMs();
  NSMutableArray<NSString*>* counts = [NSMutableArray array];
  for (NSArray* group in groups) {
    NSString* prefix = group[0];
    NSBundle* bundle = group[1];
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
    if (parts.count == 0) {
      builtinOK = false;
      WriteRuntimeLog([NSString stringWithFormat:
          @"builtin scripts %@*.js are missing; the upper-layer API is incomplete", prefix]);
      break;
    }
    for (NSURL* url in parts) {
      NSString* source = [NSString stringWithContentsOfURL:url
                                                  encoding:NSUTF8StringEncoding
                                                     error:nil];
      NSString* name = [prefix stringByAppendingString:url.lastPathComponent];
      if (!source || !(*engine)->RunBuiltinPart({name.UTF8String, source.UTF8String})) {
        builtinOK = false;
        WriteRuntimeLog([NSString stringWithFormat:
            @"builtin script %@ failed; the upper-layer API is incomplete", name]);
        break;
      }
    }
    if (!builtinOK) break;
    [counts addObject:groups.firstObject == group
        ? [NSString stringWithFormat:@"%lu parts", (unsigned long)parts.count]
        : [NSString stringWithFormat:@"%lu from %@", (unsigned long)parts.count,
               bundle.bundlePath.lastPathComponent.stringByDeletingPathExtension]];
  }
  (*engine)->FinishBuiltinParts();
  if (builtinOK) {
    WriteRuntimeLog([NSString stringWithFormat:@"builtin script ready in %.1f ms (%@)",
                                               NowMs() - tb0,
                                               [counts componentsJoinedByString:@" + "]]);
  }

  // Evaluate main.js.
  if (!builtinOK) {
    WriteRuntimeLog(@"main.js was not loaded because the builtin scripts failed to load");
  } else {
    NSURL* url = [dir URLByAppendingPathComponent:@"main.js"];
    NSError* error = nil;
    NSString* source = [NSString stringWithContentsOfURL:url encoding:NSUTF8StringEncoding error:&error];
    if (!source) {
      WriteRuntimeLog([NSString stringWithFormat:@"cannot read main.js: %@", error.localizedDescription]);
    } else {
      double tm0 = NowMs();
      bool ok = (*engine)->Evaluate({"main.js", source.UTF8String});
      WriteRuntimeLog([NSString stringWithFormat:@"main.js %@ in %.1f ms", ok ? @"finished" : @"failed", NowMs() - tm0]);
    }
  }
  (*engine)->PumpMessageLoop();

  [self installIdleObserver];
  [self installNotificationObservers];
}

- (void)scheduleWakeupAfter:(double)delayMs {
  const uint64_t generation = ++_wakeupGeneration;
  if (delayMs < 0) return;

  auto engine = _engine;
  __weak NacreRuntime* weakSelf = self;
  dispatch_block_t wake = ^{
    NacreRuntime* strongSelf = weakSelf;
    if (!strongSelf || strongSelf->_wakeupGeneration != generation) return;
    if (*engine) (*engine)->FireDueTimers();
  };
  if (delayMs <= 0) {
    dispatch_async(dispatch_get_main_queue(), wake);
  } else {
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(delayMs * NSEC_PER_MSEC)),
                   dispatch_get_main_queue(), wake);
  }
}

- (void)installIdleObserver {
  auto engine = _engine;
  _idleObserver = CFRunLoopObserverCreateWithHandler(
      kCFAllocatorDefault, kCFRunLoopBeforeWaiting, /*repeats=*/true, /*order=*/0,
      ^(CFRunLoopObserverRef observer, CFRunLoopActivity activity) {
        if (*engine) (*engine)->RunIdleTasks(0.005);
      });
  CFRunLoopAddObserver(CFRunLoopGetMain(), _idleObserver, kCFRunLoopCommonModes);
}

- (void)installNotificationObservers {
  auto engine = _engine;
  auto snapshot = _snapshot;
  __weak NacreRuntime* weakSelf = self;

  NSDictionary<NSNotificationName, NSString*>* map = @{
    NSApplicationDidFinishLaunchingNotification : @"applicationdidfinishlaunching",
    NSApplicationWillTerminateNotification : @"beforeterminate",
    NSApplicationDidBecomeActiveNotification : @"active",
    NSApplicationDidResignActiveNotification : @"inactive",
    NSCurrentLocaleDidChangeNotification : @"localechange",
  };

  [map enumerateKeysAndObjectsUsingBlock:^(NSNotificationName name, NSString* type, BOOL* stop) {
    id token = [NSNotificationCenter.defaultCenter
        addObserverForName:name
                    object:nil
                     queue:NSOperationQueue.mainQueue
                usingBlock:^(NSNotification* _) {
                  RebuildEnvironment(snapshot);
                  if (type.length == 0) return;
                  NacreRuntime* strongSelf = weakSelf;
                  if (!strongSelf) return;
                  std::string eventType = type.UTF8String;
                  [strongSelf postToJS:^{
                    if (!*engine) return;
                    (*engine)->EmitAppEvent(eventType);
                  }];
                }];
    [self->_observers addObject:token];
  }];

  [NSApplication.sharedApplication addObserver:self
                                    forKeyPath:@"effectiveAppearance"
                                       options:0
                                       context:nullptr];
}

- (void)observeValueForKeyPath:(NSString*)keyPath
                      ofObject:(id)object
                        change:(NSDictionary<NSKeyValueChangeKey, id>*)change
                       context:(void*)context {
  (void)change;
  (void)context;
  if (object == NSApplication.sharedApplication &&
      [keyPath isEqualToString:@"effectiveAppearance"]) {
    auto engine = _engine;
    [self postToJS:^{
      if (*engine) (*engine)->EmitAppEvent("effectiveappearancechange");
    }];
    return;
  }
  [super observeValueForKeyPath:keyPath ofObject:object change:change context:context];
}

- (nacre_bridge::NacreSubscribed)setSubscription:(id)object
                                            type:(const std::string&)type
                                              on:(BOOL)on
                                           error:(std::string*)error {
  NacreSubscribed answer = NacreDomainSubscribe(object, @(type.c_str()), on, error);
  if (answer.kind != NacreSubscribed::NotMine) return answer;
  if ([object isKindOfClass:NSUserDefaults.class]) {
    NSUserDefaults* defaults = (NSUserDefaults*)object;
    if (type != "change") return NacreSubscribed::UnknownEvent;
    NacreDefaultsObserver* observer =
        objc_getAssociatedObject(defaults, kNacreDefaultsObserverKey);
    if (on) {
      if (observer != nil) return true;
      observer = [NacreDefaultsObserver new];
      observer.runtime = self;
      observer.defaults = defaults;
      objc_setAssociatedObject(defaults, kNacreDefaultsObserverKey, observer,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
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
  if ([object isKindOfClass:NSURLSessionWebSocketTask.class]) {
    static NSSet<NSString*>* names;
    static dispatch_once_t once;
    dispatch_once(&once, ^{
      names = [NSSet setWithArray:@[ @"open", @"message", @"error", @"close" ]];
    });
    return [names containsObject:@(type.c_str())]
               ? NacreSubscribed::Handled
               : NacreSubscribed::UnknownEvent;
  }
  return NacreSubscribed::UnknownEvent;
}

- (void)settleCall:(int)callId with:(BOOL)value {
  auto engine = _engine;
  [self postToJS:^{
    if (*engine) (*engine)->SettleBool(callId, value ? true : false);
  }];
}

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

- (void)emitEvent:(NSString*)type
             from:(id)object
        className:(const char*)className
             json:(const std::string&)json
       eventClass:(const char*)eventClass {
  [self emitEvent:type from:object className:className json:json attachments:{} eventClass:eventClass];
}

- (void)emitEvent:(NSString*)type
             from:(id)object
        className:(const char*)className
             json:(const std::string&)json
      attachments:(std::vector<NacreEventAttachment>)attachments
       eventClass:(const char*)eventClass {
  auto engine = _engine;
  std::string t = type.UTF8String;
  std::string cls = className;
  std::string payload = InjectEventAttachments(json, attachments);
  std::string eventCls = eventClass != nullptr ? eventClass : "";
  __block std::vector<NacreEventAttachment> atts = std::move(attachments);
  [self postToJS:^{
    if (*engine) {
      ScopedEventAttachments attScope(std::move(atts));
      (*engine)->EmitObjectEventWithJSON({NacreKeep(object), cls}, t, payload, false, eventCls);
    }
  }];
}

- (void)postToJS:(dispatch_block_t)block {
  auto engine = _engine;
  dispatch_async(dispatch_get_main_queue(), ^{
    block();
    if (*engine) (*engine)->PumpMessageLoop();
  });
}

- (void)dealloc {
  if (_started) {
    [NSApplication.sharedApplication removeObserver:self forKeyPath:@"effectiveAppearance"];
  }
  for (id token in _observers) [NSNotificationCenter.defaultCenter removeObserver:token];
  [_observers removeAllObjects];
  if (_idleObserver) {
    CFRunLoopRemoveObserver(CFRunLoopGetMain(), _idleObserver, kCFRunLoopCommonModes);
    CFRelease(_idleObserver);
    _idleObserver = NULL;
  }
  _wakeupGeneration++;
  [_fetch invalidate];
  _engine->reset();
}

@end
