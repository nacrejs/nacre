// Nacre's JS engine wrapper (pure C++, depends only on V8).
// Threading contract: except for InitializeV8Once, every method must be called on the same JS
// thread.
#pragma once

#include <cstdint>
#include <functional>
#include <memory>
#include <string>
#include <vector>

#include "NativeBinding.h"
#include "NativeObjectRef.h"

namespace nacre {

// A message the host writes into error throws TypeError by default. To throw another class,
// start it with this marker:
//   "\x01RangeError\x01what is out of range", "\x01InvalidStateError\x01…"
// The engine hands the name and message to the built-in script to build the error (rules in
// core/builtin/parts/05-dom-exception.js)
inline constexpr char kNamedErrorMarker = '\x01';

enum class LogLevel { Debug, Log, Info, Warn, Error };

// One operation of crypto.subtle, handed to the host (see crypto_op below). The built-in script
// (29-subtle-crypto.js) has already checked every argument; the host only runs the system's
// crypto on these bytes. The bytes are copies: the host may move them to another thread
struct CryptoRequest {
  // 'digest', 'hmac', 'aes-cbc-encrypt', 'aes-cbc-decrypt', 'aes-ctr', 'aes-gcm-encrypt',
  // 'aes-gcm-decrypt', 'aes-kw-wrap', 'aes-kw-unwrap', 'pbkdf2' or 'hkdf'
  std::string op;
  // 'SHA-1', 'SHA-256', 'SHA-384' or 'SHA-512' for digest, hmac, pbkdf2 and hkdf; empty otherwise
  std::string hash;
  uint32_t iterations = 0;  // pbkdf2
  uint32_t length = 0;      // pbkdf2, hkdf: how many bytes to derive
  // In the order 29-subtle-crypto.js lists for each operation, such as [key, iv, data]
  std::vector<std::vector<uint8_t>> inputs;
};

// Capabilities the engine needs from the host
struct EngineHost {
  // Output of console.*
  std::function<void(LogLevel level, const std::string& message)> log;

  // The following are data sources of the upper-layer application.
  // They are called on the JS thread, so the host must cache the values on the main thread in
  // advance; callbacks must not touch UIKit.
  std::function<std::string()> app_info_json;         // Info.plist, static, cached on the JS side
  std::function<std::string()> app_environment_json;  // Live environment values, asked on every read

  // Capability calls made by JS. When done, call Engine::SettleBool to settle the matching Promise
  std::function<void(const std::string& url, int call_id)> open_url;
  std::function<void(bool disabled)> set_idle_timer_disabled;

  // Reference counting of native objects. Retain when the JS wrapper is created, release when it
  // is collected by GC.
  // Always strong references: weak references would have to handle dangling pointers when the
  // native object dies first, while a strong reference at worst holds stale data (for example a
  // scene that has disconnected) and never crashes.
  std::function<void(void* ptr)> retain_native;
  std::function<void(void* ptr)> release_native;

  // The currently connected scenes
  std::function<std::vector<NativeObjectRef>()> app_scenes;

  // Property reads and writes on native objects. Values are JSON-encoded, to avoid adding a
  // callback per property.
  // The host implements this with a dispatch table keyed by "class name + property name".
  std::function<std::string(void* ptr, const std::string& name)> read_property;
  // When a write fails, write a message into error (no such property, or an enum given a name it
  // doesn't recognize), and the engine throws TypeError from it: a write that fails without an
  // error is the hardest kind of bug to track down.
  // Shares the same contract as the three call channels below; see call_method.
  //
  // warning is the third outcome: the value was not written, but it isn't an error (an enum
  // property written with an unrecognized value). When the host fills it, the engine doesn't throw
  // and hands the message to JS as setProp's return value, and the built-in script prints it as a
  // warning. At most one of error and warning is filled.
  std::function<void(void* ptr, const std::string& name, const std::string& json,
                     std::string* error, std::string* warning)>
      write_property;
  // Used when the property value is itself a native object
  std::function<NativeObjectRef(void* ptr, const std::string& name)> read_object_property;
  std::function<void(void* ptr, const std::string& name, void* value, std::string* error)>
      write_object_property;

  // Construction started by JS.
  //
  // Two argument lists, with the same rules as call_method: scalars go in args_json (object slots
  // are null), objects go in args at the same indices. With args alone, classes whose constructors
  // take numbers or strings could not be created with new: CAMediaTimingFunction,
  // CASpringAnimation's perceptual-duration initializer and WebSocket's url all needed it.
  //
  // The host must keep the returned object alive until the caller retains it (CFAutorelease under
  // ARC).
  std::function<NativeObjectRef(const std::string& class_name,
                                const std::string& args_json,
                                const std::vector<void*>& args, std::string* error)>
      construct_native;
  // Methods with no arguments and no return value, such as makeKeyAndVisible
  std::function<void(void* ptr, const std::string& name, std::string* error)>
      call_void_method;

  // Methods with arguments and a return value. args_json is a JSON array; object arguments are
  // null in the array, and the real pointers go in arg_ptrs at the same indices. The return value
  // is JSON-encoded; void methods return an empty string.
  //
  // error is the out-of-band error channel shared by these three call channels: when the host
  // writes a message into it, the arguments of this call were not accepted (currently only an
  // unrecognized enum name triggers it), and the engine throws TypeError. The return value is then
  // discarded. The engine guarantees it is not nullptr.
  //
  // Why failure isn't signaled by returning an empty value: an empty value is itself a valid
  // answer. fontWithName not finding a font, hitTest hitting nothing, should both return null
  // rather than throw. "There is no such thing" and "you asked wrongly" must be distinguishable.
  std::function<std::string(void* ptr, const std::string& name,
                            const std::string& args_json,
                            const std::vector<void*>& arg_ptrs, std::string* error)>
      call_method;
  // Methods whose return value is a native object; same argument rules as above
  std::function<NativeObjectRef(void* ptr, const std::string& name,
                                const std::string& args_json,
                                const std::vector<void*>& arg_ptrs, std::string* error)>
      call_object_method;
  // Properties whose value is an array of native objects, such as UIView.subviews
  std::function<std::vector<NativeObjectRef>(void* ptr, const std::string& name)>
      read_object_array_property;
  // Writable native-object array properties, such as UINavigationController.viewControllers.
  // values passes pointers by position, like args of construct_native
  std::function<void(void* ptr, const std::string& name,
                     const std::vector<void*>& values, std::string* error)>
      write_object_array_property;
  // Methods whose return value is an array of native objects, such as
  // UIView.constraintsAffectingLayoutForAxis:
  // Argument and error rules are the same as call_method
  std::function<std::vector<NativeObjectRef>(void* ptr, const std::string& name,
                                             const std::string& args_json,
                                             const std::vector<void*>& arg_ptrs,
                                             std::string* error)>
      call_object_array_method;

  // Per-object event subscription. Turned on when JS adds the first listener for a type, turned off
  // when the last one is removed.
  // A different mode from the global observers registered at startup: those are for "notifications
  // that are broadcasts anyway", this one is "each object registers on its own". Control events
  // must go this way: touchdraginside fires every frame while the finger moves, and crossing the
  // bridge when nobody listens is wasted work.
  std::function<void(void* ptr, const std::string& type, bool on, std::string* error)>
      set_event_subscription;

  // Class-level properties. There is no instance, so the class name locates it, such as
  // UIColor.whiteColor
  std::function<NativeObjectRef(const std::string& class_name, const std::string& name)>
      read_class_object_property;
  // Class methods with arguments, such as UIFont.systemFontOfSize(17). Argument and error rules are
  // the same as call_method
  std::function<NativeObjectRef(const std::string& class_name, const std::string& name,
                                const std::string& args_json,
                                const std::vector<void*>& arg_ptrs, std::string* error)>
      call_class_object_method;
  // Class methods whose return value is not a native object, such as CATransaction.begin(). Returns
  // JSON, with the same rules as call_method. Separate from the one above because "returns an
  // object" and "returns a value or nothing" are two different encodings on the bridge
  std::function<std::string(const std::string& class_name, const std::string& name,
                            const std::string& args_json,
                            const std::vector<void*>& arg_ptrs, std::string* error)>
      call_class_method;
  // Async methods; call Engine::SettleBool when done. Object arguments are the same as call_method:
  // null in args_json, the real pointers at the same indices in arg_ptrs
  std::function<void(void* ptr, const std::string& name, const std::string& args_json,
                     const std::vector<void*>& arg_ptrs, int call_id)>
      call_async;

  // Reads a native object's content asynchronously. kind is 'text' / 'arrayBuffer'.
  // The host settles call_id after processing it in the background: UTF-8 decoding is CPU work and
  // must not be done on the main thread.
  std::function<void(void* ptr, const std::string& kind, int call_id)>
      read_object_async;
  // Builds a native object (Blob) from byte segments, concatenated in order. String segments were
  // already encoded to UTF-8 bytes by the built-in script (23-fetch.js); only bytes arrive here.
  // The pointer of a zero-length segment may be null.
  // When it can't be built (out of memory), write "\x01RangeError\x01out of memory: …" into error
  // and JS throws RangeError
  std::function<NativeObjectRef(const std::vector<std::pair<const void*, size_t>>& parts,
                                const std::string& type, std::string* error)>
      create_blob;

  // ---- Networking ----
  // Starts a request. options_json carries method / headers; body is the native object of the
  // request body (the host's own Blob), or a null pointer without a body.
  // When headers arrive, the host calls SettleJSON(call_id, ...); on failure, RejectCall.
  // Returns an id used to cancel and to read the body.
  std::function<int(const std::string& url, const std::string& options_json,
                    void* body, int call_id)>
      fetch_start;
  // Reads a request's body. kind is 'text' / 'arrayBuffer' / 'blob'; the host settles call_id after
  // the body has downloaded (and been processed in the background).
  // With kind 'chunk' it doesn't wait for the download to finish: when there is data, it settles
  // one chunk with SettleBytes (everything accumulated so far); when there is no more, it settles
  // with null via SettleJSON; on error, RejectCall.
  std::function<void(int request_id, const std::string& kind, int call_id)>
      fetch_read_body;
  // Cancel. A no-op on a request that has completed.
  std::function<void(int request_id)> fetch_cancel;
  // Nobody will read this request's content any more (the Response was collected, or its stream
  // was cancelled): the host drops the data and stops anything not yet downloaded
  std::function<void(int request_id)> fetch_release;

  // Parses a URL. An empty base means no base: we have no location, so a relative URL has nothing
  // to resolve against, and this case returns a parse failure rather than inventing one.
  // Returns JSON of the parts on success, an empty string on failure.
  std::function<std::string(const std::string& url, const std::string& base)>
      parse_url;

  // Fills a region of memory with cryptographically strong random bytes. Returns false on failure.
  // The random source is a system capability, so it belongs to the host; the engine only points
  // it at the typed array's bytes
  std::function<bool(void* bytes, size_t length)> fill_random;

  // crypto.subtle's operations. Runs off the JS thread (PBKDF2 with many iterations takes a
  // noticeable time), then settles call_id on the JS thread: SettleBytes with the result, or
  // RejectCall with 'OperationError' when the system crypto fails (a wrong AES-GCM tag, an AES-KW
  // integrity check). The host keeps nothing: the key bytes come with each request
  std::function<void(CryptoRequest request, int call_id)> crypto_op;

  // ---- Task scheduling ----
  // These two are for timers. The scheduling logic (due heap, ordering, budget) is all in Engine;
  // the platform layer only handles "how to wake itself up" and "how to queue a task": the former
  // differs because each platform's timer API differs, the latter because each platform's main
  // queue differs, but the heap is generic.
  //
  // Asks the host to call Engine::FireDueTimers() after delay_ms. Each call replaces the previous
  // arrangement; delay_ms < 0 means cancel (the heap is empty, no need to call).
  std::function<void(double delay_ms)> schedule_wakeup;
  // Queues a task at the end of the host queue. Used for the deferred settlement of unhandled
  // rejections: it has to run after the tasks already queued, so that a handler attached later is
  // in time to suppress the report (matching Chromium).
  std::function<void(std::function<void()>)> post_task;

  // Optional platform safety wrapper around direct native class constructors and members
  // registered via RegisterClass / ExtendClass. On iOS this wraps the call in `@try / @catch
  // (NSException*)` so uncaught native exceptions become JS TypeErrors instead of aborting the
  // process. When null (default), the engine calls `invoke` directly. Returns an error message on
  // caught exception, or an empty string on normal return.
  using NativeCallGuardFn = std::string (*)(const char* where, void (*invoke)(void* ctx),
                                            void* ctx);
  NativeCallGuardFn guard_native_call = nullptr;
};

struct Script {
  std::string name;  // File name shown in errors, such as "main.js"
  std::string source;
};

class Engine {
 public:
  // Process-level initialization: the V8 platform can be initialized only once
  static void InitializeV8Once();
  static const char* V8Version();

  // Creates the Isolate and Context and sets up the global objects (globalThis, console)
  explicit Engine(EngineHost host);
  ~Engine();

  Engine(const Engine&) = delete;
  Engine& operator=(const Engine&) = delete;

  // Registers a native class directly into V8 (before running JS, or dynamically at startup).
  // Omit a class or any member whose @available check fails so JS sees it as undefined.
  void RegisterClass(NativeClassDef def);

  // Appends properties, methods, or static members to an already-registered native class.
  void ExtendClass(const char* class_name,
                   std::vector<NativePropertyDef> properties,
                   std::vector<NativeMethodDef> methods,
                   std::vector<NativePropertyDef> static_properties = {},
                   std::vector<NativeMethodDef> static_methods = {});

  // Invokes or releases a JS callback captured through NativeCall::AsCallback.
  void CallCallbackJSON(int callback_id, const std::string& args_json);
  void ReleaseCallback(int callback_id);

  // Runs a script. On an uncaught exception, prints the error via host.log and returns false
  bool Evaluate(const Script& script);

  // Runs one part of the built-in script.
  //
  // The source of a part is a single function expression `(function (ctx) { … })`: this compiles
  // and runs it to get the function, then calls it once with the ctx shared by all parts. ctx is
  // created when the first part is called.
  //
  // Why a function wrapper rather than several scripts run in order: to share anything, the latter
  // would need internal helpers as top-level const (global lexical bindings), which **turns
  // internal names into reserved words for the user**: a user declaring a const with the same
  // name at the top level of main.js would get a SyntaxError, and our internal names include
  // define, own and num. The function wrapper gets all three: correct file name and line numbers
  // per part, zero global pollution, and none of the user's identifiers taken.
  //
  // Failure of any part is fatal (later parts would continue on a half-loaded state), so the
  // caller must stop at the first false and name the file.
  bool RunBuiltinPart(const Script& script);

  // All parts have run; drop the reference to ctx, which is needed only while loading
  void FinishBuiltinParts();

  // Processes tasks posted by the V8 platform (called after each round of JS tasks)
  void PumpMessageLoop();

  // Called when the main thread is about to go idle, handing that idle time to V8 for background
  // work such as incremental GC. This is how Chrome does GC between frames. Call only on the JS
  // thread.
  void RunIdleTasks(double idle_time_in_seconds);

  // The system says memory is low: have V8 free memory as soon as possible (it runs a full GC).
  // iOS memory warnings have only one level, which maps to V8's kCritical. Call only on the JS
  // thread.
  void NotifyMemoryPressure();

  // Dispatches an app-level event to application in JS. Call only on the JS thread.
  // Silently ignored when the built-in script hasn't run yet.
  void EmitAppEvent(const std::string& type);

  // Dispatches an event with a native object as payload: the event JS receives has
  // event[key] = wrapper. Call only on the JS thread.
  void EmitAppEventWithObject(const std::string& type, const std::string& key,
                              const NativeObjectRef& ref);

  // Dispatches an event to a native object's own JS wrapper (rather than application).
  // Scene lifecycle events go this way.
  void EmitObjectEvent(const NativeObjectRef& target, const std::string& type);
  // Same as above, plus a native object as payload (navigation's beforeshow / show carry "which
  // page").
  //
  // The ones with a payload all take event_class: which class the event object is built with (a
  // name such as 'UIControlTouchEvent', registered by the built-in script). Which event uses which
  // class is written only once, on the native side. An empty string means a plain Event
  void EmitObjectEventWith(const NativeObjectRef& target, const std::string& type,
                           const NativeObjectRef& payload, const std::string& event_class = "");
  // Same as above, but the payload is a JSON value rather than a native object (an animation's stop
  // carries finished). The sink on the JS side treats both alike: whatever it gets, it attaches to
  // the event
  //
  // Return value: whether a listener called preventDefault() on this event. It can be true only
  // when the JS side built the event as cancelable (currently only the web page's will-navigate).
  // For cases where "native code can postpone the default action until JS answers": the system
  // provided a callback that can be called later, so native code holds its answer, dispatches,
  // then answers based on this return value
  //
  // cancelable: whether this dispatch builds a cancelable event. Pass true when native code waits
  // **on the spot** for this return value to decide whether to do the default action (the text
  // field's beforeinput and the like; see the synchronous callbacks below).
  bool EmitObjectEventWithJSON(const NativeObjectRef& target, const std::string& type,
                               const std::string& json, bool cancelable = false,
                               const std::string& event_class = "");

  // Dispatches a non-cancelable event synchronously, with the answer_field field of the event
  // object **writable**; after dispatch, its value is encoded as JSON text and returned. Used when
  // the system wants a value on the spot (not a "whether"); the first case is a scroll view asking
  // where to stop when the finger lifts. If no listener changed it, it was changed to something
  // JSON can't represent, a listener threw, or the engine hit a problem, returns an empty string
  // and the caller uses the system's original value.
  std::string EmitObjectEventForAnswer(const NativeObjectRef& target, const std::string& type,
                                       const std::string& json, const std::string& answer_field,
                                       const std::string& event_class = "");

  // ---- Synchronous callbacks: the system asks, JS answers on the spot ----
  //
  // The Emit… functions above all run synchronously themselves; "deferred to the next turn" is
  // the host's queueing. A synchronous callback is the host calling right away without queueing.
  // Both timings are possible: JS is not running (the system asks from the run loop), or JS is
  // calling native code and native code turns around to ask JS (one level of nesting).
  //
  // Calls code handed over by JS (a "block"). id is the number the JS side gave when registering,
  // and the arguments are a JSON array. It runs on the spot and returns only when done. Exceptions
  // thrown by that code are caught and handled on the JS side (see the built-in script) and never
  // reach here.
  void CallBlock(int block_id, const std::string& args_json);
  // Whether we are currently inside a JS call (true on nested entry). The host uses it to decide
  // whether to process platform-posted tasks after entering: that can only be done at the
  // outermost level
  bool IsInJS() const;

  // Finishes an async call started by JS, settling its Promise with a boolean.
  // Call only on the JS thread; silently ignored when call_id doesn't exist.
  void SettleBool(int call_id, bool value);

  // ---- Settling async calls ----
  // All of these may be called only on the JS thread; silently ignored when call_id doesn't exist
  // (it may have been cancelled). Each call_id can be settled only once and is removed from the
  // pending table afterwards.

  // Settles with a JSON value, such as fetch's {status, headers, url}
  void SettleJSON(int call_id, const std::string& json);
  // Settles with a native object, such as a Blob
  void SettleObject(int call_id, const NativeObjectRef& ref);
  // Settles with bytes as an ArrayBuffer. **Zero copy**: V8 takes over this memory directly and
  // calls the deleter when GC collects it, so once the caller hands over ownership it must not
  // touch it again.
  void SettleBytes(int call_id, void* data, size_t byte_length,
                   void (*deleter)(void* data, size_t length, void* info),
                   void* deleter_info);
  // Rejects. name is the error type ('TypeError' / 'AbortError' …), from which the built-in script
  // builds the matching class (TypeError, DOMException, or the platform's error). detail_json is
  // the raw value from the system {"domain": …, "code": …}, which the platform builds into its own
  // error (NSError on iOS): for names that exist on the Web it is attached as cause, for other names
  // it is the error itself. An empty string means none.
  void RejectCall(int call_id, const std::string& name, const std::string& message,
                  const std::string& detail_json = "");

  // ---- Timers ----
  // The host calls this after being woken by schedule_wakeup. Runs due timers, with a microtask
  // checkpoint between each, and yields the main thread for rendering when the time budget is
  // used up.
  //
  // Registration and cancellation don't appear here: they are triggered by JS calling setTimeout
  // and stay entirely inside Engine, without crossing this interface. So this layer doesn't need to
  // know V8's types.
  void FireDueTimers();

 private:
  struct Impl;
  std::unique_ptr<Impl> impl_;
};

}  // namespace nacre
