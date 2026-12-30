#include "Engine.h"

// No compile macros are preset for V8 here: v8config.h derives V8_TARGET_ARCH_ARM64 and
// V8_TARGET_OS_IOS by itself, and V8_COMPRESS_POINTERS and V8_ENABLE_SANDBOX, which actually
// decide the object layout, are off in this prebuilt package and not defined by the embedder
// either, so the two sides match. Re-check these two macros whenever the V8 build changes: a
// mismatch gives mismatched object layouts and a crash.
#include <libplatform/libplatform.h>
#include <v8-array-buffer.h>
#include <v8-json.h>
#include <v8.h>

#include <algorithm>
#include <chrono>
#include <climits>
#include <cmath>
#include <cstring>
#include <cstdio>
#include <deque>
#include <memory>
#include <mutex>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>

#include "UrlParts.h"
#include "WebGlobals.h"

namespace nacre {

namespace {

// The longest one wakeup may hold the main thread. Past that, yield so the run loop gets a
// chance to commit the CA transaction (rendering) and respond to touches. A frame at 60fps is
// 16.7ms; this is about half of it.
constexpr double kTimerBudgetMs = 8.0;
// A single callback longer than this gets logged. Modeled on Chromium's Long Task (50ms): 8ms
// would be flooded by ordinary layout work, while 50ms fires essentially only on real jank.
// The runtime does not optimize for the app, but it should make this visible.
constexpr double kLongTaskMs = 50.0;

std::unique_ptr<v8::Platform> g_platform;
std::once_flag g_init_once;

v8::Local<v8::String> V8Str(v8::Isolate* isolate, const char* text) {
  return v8::String::NewFromUtf8(isolate, text).ToLocalChecked();
}

// Builds a V8 string from text handed over by native code. Past V8's string limit (about 540
// million characters on 64-bit) or longer than an int can count in bytes, it cannot be built and
// this returns false: the caller throws RangeError or rejects the Promise, the same as when
// TextDecoder decodes something too long. ToLocalChecked() would exit the process instead.
bool NativeText(v8::Isolate* isolate, const std::string& text, v8::Local<v8::String>* out) {
  if (text.size() > static_cast<size_t>(INT_MAX)) return false;
  return v8::String::NewFromUtf8(isolate, text.data(), v8::NewStringType::kNormal,
                                 static_cast<int>(text.size()))
      .ToLocal(out);
}

constexpr const char* kTextTooLong =
    "the text from the native side is too long for a JavaScript string";

// Short text such as names and descriptions. If it cannot be built, use an empty string rather
// than exiting the process; long text from native code goes through NativeText.
v8::Local<v8::String> Utf8(v8::Isolate* isolate, const std::string& text) {
  v8::Local<v8::String> out;
  if (!NativeText(isolate, text, &out)) return v8::String::Empty(isolate);
  return out;
}

// Only for values that cannot trigger user code: strings, numbers, BigInt, messages V8 produces.
std::string ToUtf8(v8::Isolate* isolate, v8::Local<v8::Value> value) {
  v8::String::Utf8Value utf8(isolate, value);
  if (*utf8 == nullptr) return "<unprintable>";
  return std::string(*utf8, utf8.length());
}

// Fallback string conversion. The conversion runs user code (toString, valueOf, Proxy traps)
// and may also throw TypeError because the value is a Symbol.
//
// Measured: the v8::String::Utf8Value constructor has its own TryCatch inside, so these
// exceptions are swallowed there and we get a null pointer, taking the <unprintable> branch.
// The TryCatch below therefore almost never fires; it stays in case V8 changes this behavior,
// because console.* must not throw into JS.
std::string SafeToString(v8::Isolate* isolate, v8::Local<v8::Value> value) {
  v8::TryCatch try_catch(isolate);
  v8::String::Utf8Value utf8(isolate, value);
  if (try_catch.HasCaught()) {
    try_catch.Reset();
    return "<throws on toString>";
  }
  if (*utf8 == nullptr) return "<unprintable>";
  return std::string(*utf8, utf8.length());
}

// ---- Arguments from JS to native: the engine reads the values directly and packs them into
// a byte sequence ----
//
// Arguments are not passed as JSON.stringify text in JS parsed back by the system parser. That
// path has two silent problems: the system parser strips one U+FEFF from the start of every
// string, and a lone surrogate makes the whole parse fail, so none of the call's arguments
// arrive.
//
// JS hands the values over as they are; this walks them and writes the format below, and the
// host builds its own objects from it (DecodeJSON in NacreConvert.mm recognizes the leading
// byte). Strings are copied as UTF-16 code units, with no encoding conversion.
//
//   A leading byte 0x01 (JSON text never starts with it; the host tells them apart by it)
//   z                      null
//   t / f                  true / false
//   d + 8 bytes            number (double, native byte order)
//   s + 4-byte length + code units   string (length is the number of code units, 2 bytes each)
//   a + 4-byte count + items         array
//   o + 4-byte count + (key + value)…   object; a key is an unmarked "4-byte length + code units"
//
// Values are handled the way JSON.stringify handles them, so behavior elsewhere does not change:
// undefined, functions and Symbols are null in an array and omitted from an object; NaN and
// infinities are null; -0 is 0. When an object or BigInt has a toJSON method its return value is
// used, as in JSON.stringify: it is called with the key (an empty string at the top level, the
// index as a string in an array), at most once per value, and members whose toJSON returns
// undefined are omitted. Two things cannot be written and throw TypeError: BigInt, and nesting
// too deep (most likely a cycle).
namespace {

const char kPackedMagic = '\x01';
const int kPackMaxDepth = 64;

void PackU32(std::string* out, uint32_t value) {
  out->append(reinterpret_cast<const char*>(&value), sizeof(value));
}

void PackUnits(v8::Isolate* isolate, v8::Local<v8::String> text, std::string* out) {
  const uint32_t length = static_cast<uint32_t>(text->Length());
  PackU32(out, length);
  if (length == 0) return;
  const size_t at = out->size();
  out->resize(at + static_cast<size_t>(length) * 2);
  // A std::string buffer is not guaranteed to be 2-byte aligned; write to an aligned place first,
  // then copy over
  std::vector<uint16_t> units(length);
  text->WriteV2(isolate, 0, length, units.data());
  memcpy(&(*out)[at], units.data(), static_cast<size_t>(length) * 2);
}

// JSON.stringify treats this value as "nothing": omitted from an object, written as null in an
// array
bool PackSkips(v8::Local<v8::Value> value) {
  return value->IsUndefined() || value->IsFunction() || value->IsSymbol();
}

// The first step of JSON.stringify serializing a value (SerializeJSONProperty): when the value
// is an object or BigInt with a toJSON method on itself or its prototype, replace it with the
// return value. It is called with the key: an empty string at the top level, the index as a
// string in an array, the member name in an object. Called only once; the return value's own
// toJSON is not consulted.
// Returns false when JS itself threw; the exception is pending in the engine
bool ApplyToJSON(v8::Isolate* isolate, v8::Local<v8::Context> ctx, v8::Local<v8::String> key,
                 v8::Local<v8::Value>* value) {
  if (!(*value)->IsObject() && !(*value)->IsBigInt()) return true;
  v8::Local<v8::Object> holder;
  if (!(*value)->ToObject(ctx).ToLocal(&holder)) return false;
  v8::Local<v8::Value> to_json;
  v8::Local<v8::String> name =
      v8::String::NewFromUtf8Literal(isolate, "toJSON", v8::NewStringType::kInternalized);
  if (!holder->Get(ctx, name).ToLocal(&to_json)) return false;
  if (!to_json->IsFunction()) return true;
  v8::Local<v8::Value> argv[] = {key};
  return to_json.As<v8::Function>()->Call(ctx, *value, 1, argv).ToLocal(value);
}

// Returns false when it cannot be written; error holds the reason
bool PackInto(v8::Isolate* isolate, v8::Local<v8::Context> ctx, v8::Local<v8::Value> value,
              std::string* out, int depth, std::string* error) {
  if (depth > kPackMaxDepth) {
    *error = "Cannot pass a value nested this deeply to native code (is it circular?)";
    return false;
  }
  if (value->IsNullOrUndefined() || value->IsFunction() || value->IsSymbol()) {
    out->push_back('z');
    return true;
  }
  if (value->IsBoolean()) {
    out->push_back(value.As<v8::Boolean>()->Value() ? 't' : 'f');
    return true;
  }
  if (value->IsNumber()) {
    double number = value.As<v8::Number>()->Value();
    if (!std::isfinite(number)) {
      out->push_back('z');
      return true;
    }
    if (number == 0) number = 0;   // -0 is written as 0
    out->push_back('d');
    out->append(reinterpret_cast<const char*>(&number), sizeof(number));
    return true;
  }
  if (value->IsString()) {
    out->push_back('s');
    PackUnits(isolate, value.As<v8::String>(), out);
    return true;
  }
  if (value->IsBigInt()) {
    *error = "Cannot pass a BigInt to native code";
    return false;
  }
  if (!value->IsObject()) {
    out->push_back('z');
    return true;
  }
  v8::HandleScope scope(isolate);
  v8::Local<v8::Object> object = value.As<v8::Object>();
  // Wrapper types (new Number(1), new String('x'), new Boolean(true)) use the value inside
  if (value->IsNumberObject() || value->IsStringObject() || value->IsBooleanObject()) {
    v8::Local<v8::Value> inner;
    if (value->IsNumberObject()) {
      inner = v8::Number::New(isolate, value.As<v8::NumberObject>()->ValueOf());
    } else if (value->IsStringObject()) {
      inner = value.As<v8::StringObject>()->ValueOf();
    } else {
      inner = v8::Boolean::New(isolate, value.As<v8::BooleanObject>()->ValueOf());
    }
    return PackInto(isolate, ctx, inner, out, depth + 1, error);
  }
  if (value->IsArray()) {
    v8::Local<v8::Array> array = value.As<v8::Array>();
    const uint32_t count = array->Length();
    out->push_back('a');
    PackU32(out, count);
    for (uint32_t i = 0; i < count; i++) {
      v8::HandleScope item_scope(isolate);
      v8::Local<v8::Value> item;
      if (!array->Get(ctx, i).ToLocal(&item)) return false;
      v8::Local<v8::String> index;
      if (!v8::Integer::NewFromUnsigned(isolate, i)->ToString(ctx).ToLocal(&index)) return false;
      if (!ApplyToJSON(isolate, ctx, index, &item)) return false;
      if (!PackInto(isolate, ctx, item, out, depth + 1, error)) return false;
    }
    return true;
  }
  v8::Local<v8::Array> keys;
  if (!object->GetOwnPropertyNames(ctx).ToLocal(&keys)) return false;
  const uint32_t key_count = keys->Length();
  out->push_back('o');
  const size_t count_at = out->size();
  PackU32(out, 0);   // Count placeholder; known only after skipping undefined members
  uint32_t written = 0;
  for (uint32_t i = 0; i < key_count; i++) {
    v8::HandleScope member_scope(isolate);
    v8::Local<v8::Value> key, item;
    if (!keys->Get(ctx, i).ToLocal(&key)) return false;
    if (!object->Get(ctx, key).ToLocal(&item)) return false;
    v8::Local<v8::String> key_text;
    if (!key->ToString(ctx).ToLocal(&key_text)) return false;
    // Call toJSON first, then decide whether to skip: members whose toJSON returns undefined are omitted
    if (!ApplyToJSON(isolate, ctx, key_text, &item)) return false;
    if (PackSkips(item)) continue;
    PackUnits(isolate, key_text, out);
    if (!PackInto(isolate, ctx, item, out, depth + 1, error)) return false;
    written++;
  }
  memcpy(&(*out)[count_at], &written, sizeof(written));
  return true;
}

// Packs one JS value. When it cannot be written, throws TypeError in the engine and returns
// false; the caller just returns
bool PackArg(v8::Isolate* isolate, v8::Local<v8::Value> value, std::string* out) {
  v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
  out->clear();
  out->push_back(kPackedMagic);
  std::string error = "Cannot pass this value to native code";
  {
    v8::TryCatch try_catch(isolate);
    if (ApplyToJSON(isolate, ctx, v8::String::Empty(isolate), &value) &&
        PackInto(isolate, ctx, value, out, 0, &error)) {
      return true;
    }
    if (try_catch.HasCaught()) {
      try_catch.ReThrow();   // JS itself threw while reading a property or in toJSON; rethrow it as is
      return false;
    }
  }
  // What the packer itself cannot write (BigInt, nesting too deep). Throw only after the TryCatch
  // above goes out of scope: thrown inside it, it would be caught and cleared along with it on
  // scope exit, and JS would receive nothing
  isolate->ThrowException(v8::Exception::TypeError(
      v8::String::NewFromUtf8(isolate, error.c_str()).ToLocalChecked()));
  return false;
}

}  // namespace

std::string FormatNumber(v8::Isolate* isolate, v8::Local<v8::Value> value) {
  double number = value.As<v8::Number>()->Value();
  // ECMAScript's String(-0) is "0", but telling 0 and -0 apart is more useful when printing
  if (number == 0 && std::signbit(number)) return "-0";
  return ToUtf8(isolate, value);
}

}  // namespace

struct Engine::Impl {
  EngineHost host;
  std::unique_ptr<v8::ArrayBuffer::Allocator> allocator;
  v8::Isolate* isolate = nullptr;
  v8::Global<v8::Context> context;

  // Promises already rejected but without a handler yet.
  // Valid only within "this microtask checkpoint": every FlushRejections clears it,
  // so the strong references here do not pin promises on the heap for long.
  struct PendingRejection {
    v8::Global<v8::Promise> promise;
    v8::Global<v8::Value> value;
  };
  std::vector<PendingRejection> pending_rejections;
  // Settling of unhandled rejections is already queued on the host; don't queue it again
  bool rejection_flush_scheduled = false;
  // Promises already reported with unhandledrejection and still without a handler. HTML's
  // "outstanding rejected promises weak set": the handles are weak, so a promise nobody can reach
  // any more is collected and drops out on its own (its slot becomes empty and is pruned).
  std::vector<v8::Global<v8::Promise>> outstanding_rejections;
  // Promises from outstanding_rejections that got a handler: rejectionhandled is fired for them in
  // a queued task, never on the spot. Strong until that task runs.
  std::vector<v8::Global<v8::Promise>> handled_rejections;
  bool handled_flush_scheduled = false;

  // ---- Timers ----
  // One min-heap + one wakeup source, the structure of Chromium's MessagePump.
  // Not "one system timer per timer", because then the order of timers due at the same time is
  // undefined, and the HTML spec requires running them in registration order.
  struct TimerEntry {
    int id = 0;
    double due_ms = 0;       // When it is due (monotonic clock)
    double interval_ms = 0;  // Repeat interval. **0 is a valid interval** and does not mean "no repeat"
    // Whether it repeats is recorded separately, not judged by interval_ms > 0: that cannot tell
    // setInterval(fn, 0) from a one-shot timer, so the callback would run once and be gone without
    // an error. Measured: it ran only once in 300 ms, while setInterval(fn, 16) for comparison ran
    // 18 times.
    bool repeats = false;
    uint64_t seq = 0;        // Insertion order; breaks ties between timers due at the same time
    v8::Global<v8::Function> callback;
  };
  // The comparator is for std::*_heap, which wants the opposite of "largest first", so it is
  // written reversed
  struct LaterFirst {
    bool operator()(const TimerEntry& a, const TimerEntry& b) const {
      if (a.due_ms != b.due_ms) return a.due_ms > b.due_ms;
      return a.seq > b.seq;
    }
  };
  std::vector<TimerEntry> timers;  // Min-heap; the top is the earliest due
  uint64_t next_timer_seq = 0;
  int next_timer_id = 1;
  double scheduled_wakeup_at = -1;  // The wakeup time already arranged with the host; -1 means none
  // FireDueTimers is running. Timers newly registered from callbacks during it must not reset the
  // wakeup source right away: that would reset the dispatch_source from inside its own handler,
  // which was measured to lose this arrangement. Schedule once at the end of FireDueTimers instead.
  bool firing_timers = false;
  // The id of the timer currently running, and whether it was cleared in its own callback.
  // Calling clearInterval(itself) inside a setInterval callback is the most common pattern, and at
  // that moment the entry has already been popped off the heap: searching timers won't find it, the
  // cancellation would be silently dropped, and after the callback returns it would be pushed back
  // onto the heap, so it would never stop.
  int firing_timer_id = 0;
  bool firing_timer_cancelled = false;

  // Monotonic clock in milliseconds. iOS's CACurrentMediaTime can't be used: this layer does not
  // depend on iOS.
  static double NowMs() {
    using namespace std::chrono;
    return duration<double, std::milli>(steady_clock::now().time_since_epoch()).count();
  }

  // Wall clock in Unix milliseconds. Only for performance.timeOrigin: it changes when the user
  // changes the time or NTP corrects it, so it can't be used for time differences
  static double WallMs() {
    using namespace std::chrono;
    return duration<double, std::milli>(system_clock::now().time_since_epoch()).count();
  }

  // The zero point of performance.now(): the moment the engine was created. Both clocks are
  // recorded once: the monotonic one for differences in now(), the wall clock for timeOrigin
  const double origin_mono_ms = NowMs();
  const double origin_wall_ms = WallMs();

  // Re-arrange the wakeup with the host according to the heap top. Cancel it when the heap is empty.
  void ScheduleNextWakeup() {
    if (!host.schedule_wakeup || firing_timers) return;
    // Skip cancelled ones (their callback was Reset); they are leftovers of lazy deletion
    while (!timers.empty() && timers.front().callback.IsEmpty()) {
      std::pop_heap(timers.begin(), timers.end(), LaterFirst{});
      timers.pop_back();
    }
    if (timers.empty()) {
      if (scheduled_wakeup_at >= 0) {
        scheduled_wakeup_at = -1;
        host.schedule_wakeup(-1);
      }
      return;
    }
    const double due = timers.front().due_ms;
    if (scheduled_wakeup_at >= 0 && std::abs(scheduled_wakeup_at - due) < 0.5) return;
    scheduled_wakeup_at = due;
    host.schedule_wakeup(std::max(0.0, due - NowMs()));
  }

  // Unhandled rejections are settled at the end of the host queue instead of on the spot.
  // That way a handler added by setTimeout(() => p.catch(...), 0) is in time to suppress the
  // report, matching Chromium. The cost is that reports are delayed when the queue is busy.
  // Takes the resolver of a pending call. Not finding one means it was already settled or cancelled.
  v8::Local<v8::Promise::Resolver> TakePending(int call_id) {
    auto it = pending_calls.find(call_id);
    if (it == pending_calls.end()) return {};
    v8::Local<v8::Promise::Resolver> r = it->second.Get(isolate);
    pending_calls.erase(it);
    return r;
  }
  // Wrap-up after settling. This is not on any JS call stack, and kAuto does not drain microtasks
  // automatically; without running them once explicitly, code after await would not continue until
  // the next time JS runs.
  void AfterSettle() {
    isolate->PerformMicrotaskCheckpoint();
    ScheduleRejectionFlush();
  }

  int AddTimer(v8::Local<v8::Function> callback, double delay_ms, bool repeats);
  void RemoveTimer(int id);

  void ScheduleRejectionFlush() {
    if (!host.post_task) {  // The host provides no queue; fall back to settling on the spot
      FlushRejections();
      FlushHandledRejections();
      return;
    }
    ScheduleHandledFlush();
    if (pending_rejections.empty() || rejection_flush_scheduled) return;
    rejection_flush_scheduled = true;
    host.post_task([this] {
      rejection_flush_scheduled = false;
      FlushRejections();
    });
  }

  // Safe to call from inside V8's callbacks: it only posts a task, and runs no JS.
  void ScheduleHandledFlush() {
    if (handled_rejections.empty() || handled_flush_scheduled || !host.post_task) return;
    handled_flush_scheduled = true;
    host.post_task([this] {
      handled_flush_scheduled = false;
      FlushHandledRejections();
      // A listener may have rejected or handled other promises; this task is a JS entry point like
      // any other, so settle those too.
      ScheduleRejectionFlush();
    });
  }

  // The event entry point registered by the built-in script, used to deliver events to application.
  // Signature is (type, payload) -> boolean; false means JS called preventDefault
  v8::Global<v8::Function> event_sink;
  // Reentrancy guard: when an error handler itself throws, don't dispatch recursively
  bool dispatching_error = false;

  // Calls made by JS that wait for a native answer. id -> that call's Promise
  std::unordered_map<int, v8::Global<v8::Promise::Resolver>> pending_calls;
  int next_call_id = 1;

  // ---- JS wrappers of native objects ----
  // V8 internal fields are not used: they would require creating objects without going through
  // the JS constructor, so EventTarget's listener table could not be initialized. Instead, each
  // wrapper gets a handle id, and the C++ side looks up the native pointer by id.
  // The object shared among the parts of the built-in script. It exists only while loading and is
  // released afterwards
  v8::Global<v8::Object> builtin_ctx;
  v8::Global<v8::Function> wrapper_factory;  // From built-in JS: (className, id) -> wrapper
  v8::Global<v8::Function> block_sink;         // From built-in JS: (id, argsJSON) -> calls the registered block
  v8::Global<v8::Function> object_event_sink;  // From built-in JS: (wrapper, type) -> void
  v8::Global<v8::Function> error_factory;      // From built-in JS: (name, message, detail) -> error object
  std::unordered_map<int, void*> handle_to_ptr;
  std::unordered_map<void*, int> ptr_to_handle;
  std::unordered_map<int, v8::Global<v8::Object>> wrappers;  // weak
  int next_handle = 1;

  // ---- Native V8 class bindings (Event, EventTarget, UIKit classes) ----
  static constexpr int kEventFieldCount = 3;  // 0: target, 1: defaultPrevented, 2: stopImmediate
  static constexpr int kObjSlotCount = 3;     // 0: WrapperSlot*, 1: ownership Map, 2: listeners Map

  struct WrapperSlot {
    int handle = 0;
    void* ptr = nullptr;
  };
  struct NativeClassEntry {
    NativeClassDef def;
    v8::Global<v8::FunctionTemplate> tmpl;
    v8::Global<v8::Function> ctor_fn;
  };
  struct CallbackBinding {
    Impl* impl = nullptr;
    NativeClassEntry* cls = nullptr;
    void* fn = nullptr;
    void* user_data = nullptr;
    std::string where;
  };
  struct NativeCallbackEntry {
    v8::Global<v8::Function> fn;
    bool once = false;
  };

  v8::Global<v8::FunctionTemplate> event_template;
  v8::Global<v8::FunctionTemplate> event_target_template;
  v8::Global<v8::Symbol> subscribe_symbol;
  v8::Global<v8::Symbol> handle_symbol;
  v8::Global<v8::Private> legacy_class_mark;
  v8::Global<v8::Private> own_map_key;
  std::unordered_map<int, std::unique_ptr<WrapperSlot>> wrapper_slots;
  std::unordered_map<std::string, std::unique_ptr<NativeClassEntry>> native_classes;
  std::deque<CallbackBinding> callback_bindings;
  std::unordered_map<int, NativeCallbackEntry> native_callbacks;
  int next_native_callback_id = 1;

  static v8::Local<v8::Value> GetFieldSafe(v8::Local<v8::Object> obj, int slot) {
    return obj->GetInternalField(slot).As<v8::Value>();
  }

  static WrapperSlot* SlotOf(v8::Local<v8::Value> value) {
    if (value.IsEmpty() || !value->IsObject()) return nullptr;
    v8::Local<v8::Object> obj = value.As<v8::Object>();
    if (obj->InternalFieldCount() < kObjSlotCount) return nullptr;
    return static_cast<WrapperSlot*>(
        obj->GetAlignedPointerFromInternalField(0, v8::kEmbedderDataTypeTagDefault));
  }

  static std::string DescribeJsValue(v8::Isolate* isolate, v8::Local<v8::Value> v) {
    if (v->IsString()) return "\"" + ToUtf8(isolate, v) + "\"";
    if (v->IsObject() && !v->IsNull()) return v->IsArray() ? "an array" : "an object";
    if (v->IsFunction()) return "a function";
    return SafeToString(isolate, v);
  }

  void AttachWrapperSlot(v8::Local<v8::Object> wrapper, int handle, void* ptr, bool attach_slot) {
    if (attach_slot) {
      auto slot = std::make_unique<WrapperSlot>(WrapperSlot{handle, ptr});
      WrapperSlot* raw = slot.get();
      wrapper_slots[handle] = std::move(slot);
      wrapper->SetAlignedPointerInInternalField(0, raw, v8::kEmbedderDataTypeTagDefault);
    }
    handle_to_ptr[handle] = ptr;
    ptr_to_handle[ptr] = handle;
    auto& global = wrappers[handle];
    global.Reset(isolate, wrapper);
    global.SetWeak(new HandleKey{this, handle}, WrapperCollected,
                   v8::WeakCallbackType::kParameter);
  }

  int BindNativeSlot(v8::Local<v8::Object> wrapper, void* ptr) {
    const int handle = next_handle++;
    if (host.retain_native) host.retain_native(ptr);
    AttachWrapperSlot(wrapper, handle, ptr, true);
    return handle;
  }

  void* RawPtrFromValue(v8::Local<v8::Context> ctx, v8::Local<v8::Value> value,
                        const char* expected_class, std::string* type_error,
                        bool* threw = nullptr) {
    if (threw) *threw = false;
    if (value.IsEmpty() || !value->IsObject()) {
      *type_error = "needs a native object, got " + DescribeJsValue(isolate, value);
      return nullptr;
    }
    v8::Local<v8::Object> obj = value.As<v8::Object>();
    if (expected_class != nullptr) {
      auto it = native_classes.find(expected_class);
      if (it != native_classes.end()) {
        if (!it->second->tmpl.Get(isolate)->HasInstance(obj)) {
          *type_error = std::string("needs a ") + expected_class + ", got " +
                        DescribeJsValue(isolate, value);
          return nullptr;
        }
      } else {
        v8::TryCatch try_catch(isolate);
        v8::Local<v8::Value> ctor_val;
        if (!ctx->Global()->Get(ctx, V8Str(isolate, expected_class)).ToLocal(&ctor_val)) {
          if (try_catch.HasCaught()) {
            try_catch.ReThrow();
            if (threw) *threw = true;
            return nullptr;
          }
        }
        bool ok = false;
        if (!ctor_val.IsEmpty() && ctor_val->IsFunction()) {
          if (!obj->InstanceOf(ctx, ctor_val.As<v8::Object>()).To(&ok) && try_catch.HasCaught()) {
            try_catch.ReThrow();
            if (threw) *threw = true;
            return nullptr;
          }
        }
        if (!ok) {
          *type_error = std::string("needs a ") + expected_class + ", got " +
                        DescribeJsValue(isolate, value);
          return nullptr;
        }
      }
    }
    if (WrapperSlot* slot = SlotOf(obj)) {
      if (slot->ptr != nullptr) return slot->ptr;
    }
    // Fallback: legacy wrapper with kHandle symbol stored under handle_to_ptr table
    if (!handle_symbol.IsEmpty()) {
      v8::TryCatch try_catch(isolate);
      v8::Local<v8::Value> hv;
      if (!obj->Get(ctx, handle_symbol.Get(isolate)).ToLocal(&hv)) {
        if (try_catch.HasCaught()) {
          try_catch.ReThrow();
          if (threw) *threw = true;
          return nullptr;
        }
      } else if (hv->IsInt32()) {
        auto it = handle_to_ptr.find(hv.As<v8::Int32>()->Value());
        if (it != handle_to_ptr.end() && it->second != nullptr) return it->second;
      }
    }
    *type_error = std::string("needs a ") + (expected_class ? expected_class : "native object") +
                  ", got " + DescribeJsValue(isolate, value);
    return nullptr;
  }

  bool DispatchNativeEvent(v8::Local<v8::Context> ctx, v8::Local<v8::Object> target,
                           v8::Local<v8::Object> event) {
    if (!EnsureTemplateInstance(isolate, event_target_template.Get(isolate), kObjSlotCount, target) ||
        event.IsEmpty()) {
      if (!event.IsEmpty() && event_target_template.Get(isolate)->HasInstance(target)) {
        isolate->ThrowException(v8::Exception::TypeError(
            V8Str(isolate, "Failed to execute 'dispatchEvent': parameter 1 is not of type 'Event'.")));
      }
      return false;
    }
    if (event_template.Get(isolate).IsEmpty() ||
        !event_template.Get(isolate)->HasInstance(event)) {
      isolate->ThrowException(v8::Exception::TypeError(
          V8Str(isolate, "Failed to execute 'dispatchEvent': parameter 1 is not of type 'Event'.")));
      return false;
    }
    event->SetInternalField(0, target);
    event->SetInternalField(2, v8::False(isolate));

    v8::Local<v8::Value> type_val;
    {
      v8::TryCatch try_catch(isolate);
      if (!event->Get(ctx, V8Str(isolate, "type")).ToLocal(&type_val)) {
        try_catch.ReThrow();
        return true;
      }
    }

    v8::Local<v8::Value> slot2 = GetFieldSafe(target, 2);
    if (slot2->IsMap()) {
      v8::Local<v8::Map> listeners_map = slot2.As<v8::Map>();
      v8::Local<v8::Value> arr_val;
      if (listeners_map->Get(ctx, type_val).ToLocal(&arr_val) && arr_val->IsArray()) {
        v8::Local<v8::Array> list = arr_val.As<v8::Array>();
        uint32_t len = list->Length();
        std::vector<v8::Local<v8::Object>> snapshot;
        snapshot.reserve(len);
        for (uint32_t i = 0; i < len; i++) {
          v8::Local<v8::Value> item;
          if (list->Get(ctx, i).ToLocal(&item) && item->IsObject()) {
            snapshot.push_back(item.As<v8::Object>());
          }
        }
        v8::Local<v8::String> k_removed = V8Str(isolate, "removed");
        v8::Local<v8::String> k_once = V8Str(isolate, "once");
        v8::Local<v8::String> k_cb = V8Str(isolate, "cb");
        for (v8::Local<v8::Object>& entry : snapshot) {
          v8::Local<v8::Value> removed;
          if (entry->Get(ctx, k_removed).ToLocal(&removed) && removed->IsTrue()) continue;
          v8::Local<v8::Value> cb_val;
          if (!entry->Get(ctx, k_cb).ToLocal(&cb_val) || !cb_val->IsFunction()) continue;
          v8::Local<v8::Value> once_val;
          if (entry->Get(ctx, k_once).ToLocal(&once_val) && once_val->IsTrue()) {
            v8::TryCatch try_catch(isolate);
            RemoveEventListenerInternal(ctx, target, type_val, cb_val);
            if (try_catch.HasCaught()) {
              ReportValue(ctx, try_catch.Exception(), try_catch.Message(),
                          try_catch.StackTrace(ctx).FromMaybe(v8::Local<v8::Value>()));
              try_catch.Reset();
            }
          }
          {
            v8::TryCatch try_catch(isolate);
            v8::Local<v8::Value> argv[] = {event};
            if (cb_val.As<v8::Function>()->Call(ctx, target, 1, argv).IsEmpty()) {
              ReportValue(ctx, try_catch.Exception(), try_catch.Message(),
                          try_catch.StackTrace(ctx).FromMaybe(v8::Local<v8::Value>()));
              try_catch.Reset();
            }
          }
          if (GetFieldSafe(event, 2)->IsTrue()) break;
        }
      }
    }
    return !GetFieldSafe(event, 1)->IsTrue();
  }

  bool ApplyNativeSubscription(void* ptr, const std::string& type_str, bool on,
                               bool reject_internal) {
    if (ptr == nullptr || !host.set_event_subscription) return true;
    if (reject_internal && !type_str.empty() && type_str[0] == '@') {
      isolate->ThrowException(v8::Exception::TypeError(Utf8(
          isolate, "addEventListener has no value \"" + type_str +
                       "\"; names starting with @ are reserved for the runtime")));
      return false;
    }
    if (type_str.find('\0') != std::string::npos) return true;
    std::string error;
    host.set_event_subscription(ptr, type_str, on, &error);
    return !Rejected(isolate, error);
  }

  bool InvokeSubscribeHook(v8::Local<v8::Context> ctx, v8::Local<v8::Object> target,
                           v8::Local<v8::Value> type_val, bool on) {
    if (!subscribe_symbol.IsEmpty()) {
      v8::Local<v8::Value> sub_fn;
      {
        v8::TryCatch try_catch(isolate);
        if (!target->Get(ctx, subscribe_symbol.Get(isolate)).ToLocal(&sub_fn)) {
          try_catch.ReThrow();
          return false;
        }
      }
      if (sub_fn->IsFunction()) {
        v8::TryCatch try_catch(isolate);
        v8::Local<v8::Value> argv[] = {type_val, v8::Boolean::New(isolate, on)};
        if (sub_fn.As<v8::Function>()->Call(ctx, target, 2, argv).IsEmpty()) {
          try_catch.ReThrow();
          return false;
        }
        return true;
      }
    }
    if (WrapperSlot* slot = SlotOf(target)) {
      return ApplyNativeSubscription(slot->ptr, SafeToString(isolate, type_val), on, true);
    }
    return true;
  }

  void RemoveEventListenerInternal(v8::Local<v8::Context> ctx, v8::Local<v8::Object> target,
                                   v8::Local<v8::Value> type_val, v8::Local<v8::Value> callback) {
    v8::Local<v8::Value> slot2 = GetFieldSafe(target, 2);
    if (!slot2->IsMap()) return;
    v8::Local<v8::Map> map = slot2.As<v8::Map>();
    v8::Local<v8::Value> arr_val;
    if (!map->Get(ctx, type_val).ToLocal(&arr_val) || !arr_val->IsArray()) return;
    v8::Local<v8::Array> list = arr_val.As<v8::Array>();
    v8::Local<v8::String> k_cb = V8Str(isolate, "cb");
    v8::Local<v8::String> k_removed = V8Str(isolate, "removed");
    uint32_t len = list->Length();
    for (uint32_t i = 0; i < len; i++) {
      v8::Local<v8::Value> item;
      if (!list->Get(ctx, i).ToLocal(&item) || !item->IsObject()) continue;
      v8::Local<v8::Object> entry = item.As<v8::Object>();
      v8::Local<v8::Value> cb;
      if (!entry->Get(ctx, k_cb).ToLocal(&cb) || !cb->StrictEquals(callback)) continue;
      entry->Set(ctx, k_removed, v8::True(isolate)).Check();
      v8::Local<v8::Array> updated = v8::Array::New(isolate, len - 1);
      uint32_t out_i = 0;
      for (uint32_t j = 0; j < len; j++) {
        if (j == i) continue;
        v8::Local<v8::Value> kept;
        if (list->Get(ctx, j).ToLocal(&kept)) updated->Set(ctx, out_i++, kept).Check();
      }
      if (out_i == 0) {
        map->Delete(ctx, type_val).Check();
        InvokeSubscribeHook(ctx, target, type_val, false);
      } else {
        (void)map->Set(ctx, type_val, updated);
      }
      return;
    }
  }

  // Identity information passed to the weak callback
  struct HandleKey {
    Impl* impl;
    int handle;
  };

  static Impl* From(v8::Isolate* isolate) {
    return static_cast<Impl*>(isolate->GetData(0));
  }

  // ---------- console formatting ----------
  // Contract: Format and everything it calls never throw into JS.
  // Layer one dispatches by type and runs no user code at all; layer two sends objects through
  // JSON.stringify; layer three is the fallback string conversion, with exceptions contained there.

  std::string Format(v8::Local<v8::Context> ctx, v8::Local<v8::Value> value) {
    if (value->IsNullOrUndefined()) return value->IsNull() ? "null" : "undefined";
    if (value->IsString()) return ToUtf8(isolate, value);  // Top-level strings get no quotes
    if (value->IsBoolean()) return value->IsTrue() ? "true" : "false";
    if (value->IsNumber()) return FormatNumber(isolate, value);
    if (value->IsBigInt()) return ToUtf8(isolate, value) + "n";
    if (value->IsSymbol()) return FormatSymbol(value.As<v8::Symbol>());
    if (value->IsFunction()) return FormatFunction(value.As<v8::Function>());
    if (value->IsNativeError()) return FormatError(ctx, value.As<v8::Object>());

    if (value->IsObject()) {
      v8::TryCatch try_catch(isolate);
      v8::Local<v8::String> json;
      if (v8::JSON::Stringify(ctx, value).ToLocal(&json) && !json->IsUndefined()) {
        return ToUtf8(isolate, json);
      }
      // Circular references and throwing getters or toJSON all end up here
      try_catch.Reset();
    }

    return SafeToString(isolate, value);
  }

  std::string FormatSymbol(v8::Local<v8::Symbol> symbol) {
    v8::Local<v8::Value> description = symbol->Description(isolate);
    if (!description->IsString()) return "Symbol()";
    return "Symbol(" + ToUtf8(isolate, description) + ")";
  }

  std::string FormatFunction(v8::Local<v8::Function> function) {
    v8::Local<v8::Value> name = function->GetName();  // Reads a slot; runs no user code
    std::string text = name->IsString() ? ToUtf8(isolate, name) : "";
    if (text.empty()) return "[Function (anonymous)]";
    return "[Function: " + text + "]";
  }

  std::string FormatError(v8::Local<v8::Context> ctx, v8::Local<v8::Object> error) {
    // stack may have been replaced with a throwing getter
    v8::TryCatch try_catch(isolate);
    v8::Local<v8::Value> stack;
    if (error->Get(ctx, V8Str(isolate, "stack")).ToLocal(&stack) && stack->IsString()) {
      return ToUtf8(isolate, stack);
    }
    try_catch.Reset();
    return SafeToString(isolate, error);  // Fall back to Error.prototype.toString
  }

  static void ConsoleCallback(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::HandleScope scope(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();

    std::string message;
    {
      // Last safeguard: whatever happens during formatting, console.* never throws into JS.
      // The runtime does not use TerminateExecution, so this does not swallow termination exceptions.
      v8::TryCatch try_catch(isolate);
      for (int i = 0; i < info.Length(); i++) {
        if (i > 0) message += ' ';
        message += self->Format(ctx, info[i]);
      }
      if (try_catch.HasCaught()) try_catch.Reset();
    }
    auto level = static_cast<LogLevel>(info.Data().As<v8::Int32>()->Value());
    if (self->host.log) self->host.log(level, message);
  }

  // ---------- Native data bridge ----------
  // The built-in script (nacre:internal/nacre.js) gets native data through it and deletes this
  // object when done. It holds only the minimum getters; the shape of the upper-layer API is
  // defined entirely in JS.

  static void NativeInfoJSON(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    std::string json = self->host.app_info_json ? self->host.app_info_json() : "{}";
    info.GetReturnValue().Set(Utf8(isolate, json));
  }

  static void NativeEnvironmentJSON(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    std::string json =
        self->host.app_environment_json ? self->host.app_environment_json() : "{}";
    info.GetReturnValue().Set(Utf8(isolate, json));
  }

  // JS calls -> a Promise is returned at once -> the host runs it on the main thread -> SettleBool
  // settles it when done
  static void NativeOpenURL(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();

    v8::Local<v8::Promise::Resolver> resolver;
    if (!v8::Promise::Resolver::New(ctx).ToLocal(&resolver)) return;
    info.GetReturnValue().Set(resolver->GetPromise());

    if (!self->host.open_url) {
      (void)resolver->Resolve(ctx, v8::Boolean::New(isolate, false));
      return;
    }
    std::string url =
        info.Length() > 0 ? SafeToString(isolate, info[0]) : std::string();
    int id = self->next_call_id++;
    self->pending_calls[id].Reset(isolate, resolver);
    self->host.open_url(url, id);
  }

  static void NativeSetIdleTimerDisabled(const v8::FunctionCallbackInfo<v8::Value>& info) {
    Impl* self = From(info.GetIsolate());
    if (self->host.set_idle_timer_disabled && info.Length() > 0) {
      self->host.set_idle_timer_disabled(info[0]->BooleanValue(info.GetIsolate()));
    }
  }

  static void NativeSetEventSink(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    if (info.Length() > 0 && info[0]->IsFunction()) {
      self->event_sink.Reset(isolate, info[0].As<v8::Function>());
    }
  }

  // Delivers an event to application in JS. Returns true when JS called preventDefault, and the
  // caller should skip the default action (for error events, that means not printing the default
  // log). The isolate, handle scope and context must already be entered.
  bool DispatchToJS(v8::Local<v8::Context> ctx, const char* type,
                    v8::Local<v8::Value> payload) {
    if (event_sink.IsEmpty()) return false;
    v8::TryCatch try_catch(isolate);
    v8::Local<v8::Value> argv[] = {V8Str(isolate, type), payload};
    v8::Local<v8::Value> result;
    if (!event_sink.Get(isolate)->Call(ctx, ctx->Global(), 2, argv).ToLocal(&result)) {
      // If dispatching itself fails, treat it as unhandled and fall back to the default log, so the
      // error is not silently swallowed
      try_catch.Reset();
      return false;
    }
    return result->IsFalse();
  }

  // Called when a wrapper is collected by GC. Cleans up only on the C++ side and doesn't touch JS.
  static void WrapperCollected(const v8::WeakCallbackInfo<HandleKey>& info) {
    HandleKey* key = info.GetParameter();
    key->impl->ReleaseHandle(key->handle);
    delete key;
  }

  void ReleaseHandle(int handle) {
    auto it = handle_to_ptr.find(handle);
    if (it == handle_to_ptr.end()) return;
    void* ptr = it->second;
    auto ptr_it = ptr_to_handle.find(ptr);
    if (ptr_it != ptr_to_handle.end() && ptr_it->second == handle) {
      ptr_to_handle.erase(ptr_it);
    }
    handle_to_ptr.erase(it);
    wrappers.erase(handle);
    wrapper_slots.erase(handle);
    if (host.release_native) host.release_native(ptr);
  }

  // Gets or creates the JS wrapper of a native object. The same native pointer always returns the
  // same JS object, so that === and custom properties attached to the wrapper hold.
  // Whether this native object has a live wrapper right now. Ask before dispatching an event: if
  // not, WrapNative would create a new one, and the listeners on the old wrapper are gone with it
  bool HasWrapper(void* ptr) {
    auto existing = ptr_to_handle.find(ptr);
    if (existing == ptr_to_handle.end()) return false;
    auto w = wrappers.find(existing->second);
    return w != wrappers.end() && !w->second.IsEmpty();
  }

  v8::Local<v8::Object> WrapNative(v8::Local<v8::Context> ctx,
                                   const NativeObjectRef& ref) {
    if (ref.ptr == nullptr) return {};

    auto existing = ptr_to_handle.find(ref.ptr);
    if (existing != ptr_to_handle.end()) {
      auto w = wrappers.find(existing->second);
      if (w != wrappers.end() && !w->second.IsEmpty()) return w->second.Get(isolate);
    }

    auto cls_it = native_classes.find(ref.class_name);
    if (cls_it != native_classes.end()) {
      v8::TryCatch try_catch(isolate);
      v8::Local<v8::FunctionTemplate> ft = cls_it->second->tmpl.Get(isolate);
      v8::Local<v8::Object> wrapper;
      if (!ft->InstanceTemplate()->NewInstance(ctx).ToLocal(&wrapper)) {
        try_catch.Reset();
        return {};
      }
      wrapper->SetInternalField(1, v8::Undefined(isolate));
      wrapper->SetInternalField(2, v8::Undefined(isolate));
      BindNativeSlot(wrapper, ref.ptr);
      return wrapper;
    }

    if (wrapper_factory.IsEmpty()) return {};

    int handle = next_handle++;
    if (host.retain_native) host.retain_native(ref.ptr);

    v8::TryCatch try_catch(isolate);
    v8::Local<v8::Value> argv[] = {Utf8(isolate, ref.class_name),
                                   v8::Integer::New(isolate, handle)};
    v8::Local<v8::Value> result;
    if (!wrapper_factory.Get(isolate)
             ->Call(ctx, ctx->Global(), 2, argv)
             .ToLocal(&result) ||
        !result->IsObject()) {
      try_catch.Reset();
      if (host.release_native) host.release_native(ref.ptr);
      return {};
    }

    v8::Local<v8::Object> wrapper = result.As<v8::Object>();
    AttachWrapperSlot(wrapper, handle, ref.ptr, wrapper->InternalFieldCount() >= kObjSlotCount);
    return wrapper;
  }

  void* PtrForHandle(const v8::FunctionCallbackInfo<v8::Value>& info, int index) {
    if (info.Length() <= index || !info[index]->IsInt32()) return nullptr;
    auto it = handle_to_ptr.find(info[index].As<v8::Int32>()->Value());
    return it == handle_to_ptr.end() ? nullptr : it->second;
  }

  // The "which class to construct" argument when sending an event: an empty string passes
  // undefined (a plain Event)
  v8::Local<v8::Value> EventClassArg(v8::Isolate* isolate, const std::string& event_class) {
    if (event_class.empty()) return v8::Undefined(isolate);
    return Utf8(isolate, event_class);
  }

  static void NativeSetErrorFactory(const v8::FunctionCallbackInfo<v8::Value>& info) {
    Impl* self = From(info.GetIsolate());
    if (info.Length() > 0 && info[0]->IsFunction()) {
      self->error_factory.Reset(info.GetIsolate(), info[0].As<v8::Function>());
    }
  }

  // Creates an error via the built-in script's factory. When the factory isn't installed yet (or
  // throws itself), fall back to the plainest approach: TypeError stays TypeError, anything else
  // is Error with a name
  v8::Local<v8::Value> MakeError(v8::Isolate* isolate, v8::Local<v8::Context> ctx,
                                 const std::string& name, const std::string& message,
                                 v8::Local<v8::Value> detail) {
    if (!error_factory.IsEmpty()) {
      v8::TryCatch try_catch(isolate);
      v8::Local<v8::Value> args[] = {Utf8(isolate, name), Utf8(isolate, message), detail};
      v8::Local<v8::Value> made;
      if (error_factory.Get(isolate)->Call(ctx, v8::Undefined(isolate), 3, args).ToLocal(&made)) {
        return made;
      }
    }
    if (name == "TypeError") return v8::Exception::TypeError(Utf8(isolate, message));
    if (name == "RangeError") return v8::Exception::RangeError(Utf8(isolate, message));
    v8::Local<v8::Value> error = v8::Exception::Error(Utf8(isolate, message));
    if (error->IsObject() && !name.empty()) {
      error.As<v8::Object>()->Set(ctx, Utf8(isolate, "name"), Utf8(isolate, name)).Check();
    }
    return error;
  }

  static void NativeSetWrapperFactory(const v8::FunctionCallbackInfo<v8::Value>& info) {
    Impl* self = From(info.GetIsolate());
    if (info.Length() > 0 && info[0]->IsFunction()) {
      self->wrapper_factory.Reset(info.GetIsolate(), info[0].As<v8::Function>());
    }
  }

  static void NativeScenes(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    std::vector<NativeObjectRef> refs =
        self->host.app_scenes ? self->host.app_scenes() : std::vector<NativeObjectRef>{};
    v8::Local<v8::Array> list = self->WrapNativeArray(ctx, refs);
    if (!list.IsEmpty()) info.GetReturnValue().Set(list);
  }

  // JS caught an exception itself, but it should count as "uncaught": exceptions thrown by
  // EventTarget listeners are caught by dispatchEvent (one listener must not interrupt the rest),
  // then handed back here and reported as uncaught exceptions. Chrome does the same: listener
  // exceptions go to window.onerror
  static void NativeReportError(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    v8::Local<v8::Value> exception =
        info.Length() > 0 ? info[0] : v8::Undefined(isolate).As<v8::Value>();
    // Where the error happened and its text: an Error object carries the location where it was created
    v8::Local<v8::Message> message = v8::Exception::CreateMessage(isolate, exception);
    v8::Local<v8::Value> stack;
    if (exception->IsObject()) {
      v8::TryCatch try_catch(isolate);
      if (!exception.As<v8::Object>()->Get(ctx, V8Str(isolate, "stack")).ToLocal(&stack)) {
        try_catch.Reset();
        stack = v8::Local<v8::Value>();
      }
    }
    self->ReportValue(ctx, exception, message, stack);
  }

  static void NativeSetBlockSink(const v8::FunctionCallbackInfo<v8::Value>& info) {
    Impl* self = From(info.GetIsolate());
    if (info.Length() > 0 && info[0]->IsFunction()) {
      self->block_sink.Reset(info.GetIsolate(), info[0].As<v8::Function>());
    }
  }

  static void NativeSetObjectEventSink(const v8::FunctionCallbackInfo<v8::Value>& info) {
    Impl* self = From(info.GetIsolate());
    if (info.Length() > 0 && info[0]->IsFunction()) {
      self->object_event_sink.Reset(info.GetIsolate(), info[0].As<v8::Function>());
    }
  }

  // Generic property read: (handle, name) -> JSON text, parsed on the JS side
  static void NativeGetProperty(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    void* ptr = self->PtrForHandle(info, 0);
    std::string name = info.Length() > 1 ? SafeToString(isolate, info[1]) : std::string();
    std::string json = (ptr && self->host.read_property)
                           ? self->host.read_property(ptr, name)
                           : std::string("null");
    v8::Local<v8::String> text;
    if (!NativeText(isolate, json, &text)) {
      isolate->ThrowException(v8::Exception::RangeError(V8Str(isolate, kTextTooLong)));
      return;
    }
    info.GetReturnValue().Set(text);
  }

  // Generic property write: (handle, name, jsonValue)
  static void NativeSetProperty(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    void* ptr = self->PtrForHandle(info, 0);
    if (!ptr || !self->host.write_property || info.Length() < 3) return;
    std::string packed;
    if (!PackArg(isolate, info[2], &packed)) return;
    std::string error;
    std::string warning;
    self->host.write_property(ptr, SafeToString(isolate, info[1]),
                              packed, &error, &warning);
    if (Rejected(isolate, error)) return;
    // Not written, but not an error: hand the message back and JS prints a warning. Normally
    // returns undefined
    if (!warning.empty()) info.GetReturnValue().Set(Utf8(isolate, warning));
  }

  // The property value is itself a native object: (handle, name) -> wrapper or null
  static void NativeGetObjectProperty(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    void* ptr = self->PtrForHandle(info, 0);
    if (!ptr || !self->host.read_object_property) return;
    NativeObjectRef ref =
        self->host.read_object_property(ptr, SafeToString(isolate, info[1]));
    v8::Local<v8::Object> wrapper = self->WrapNative(ctx, ref);
    if (!wrapper.IsEmpty()) info.GetReturnValue().Set(wrapper);
  }

  // Binds an existing JS object to a native pointer.
  // The opposite direction of WrapNative: there the native object exists first and the JS wrapper
  // is created later; here the JS object exists first (this in the constructor) and the native
  // object is created later.
  int BindWrapper(v8::Local<v8::Object> wrapper, void* ptr) {
    if (wrapper->InternalFieldCount() >= kObjSlotCount) {
      return BindNativeSlot(wrapper, ptr);
    }
    int handle = next_handle++;
    if (host.retain_native) host.retain_native(ptr);
    AttachWrapperSlot(wrapper, handle, ptr, false);
    return handle;
  }

  // JS constructs a native object: (className, [handle...], thisObject) -> handle
  // Array of handles -> array of pointers. Positions that aren't integers or can't be found are
  // left as nullptr, so object and non-object arguments line up by the same indices.
  std::vector<void*> HandlesToPtrs(v8::Local<v8::Context> ctx,
                                   v8::Local<v8::Value> value) {
    std::vector<void*> ptrs;
    if (!value->IsArray()) return ptrs;
    v8::Local<v8::Array> list = value.As<v8::Array>();
    for (uint32_t i = 0; i < list->Length(); i++) {
      v8::Local<v8::Value> item;
      if (!list->Get(ctx, i).ToLocal(&item) || !item->IsInt32()) {
        ptrs.push_back(nullptr);
        continue;
      }
      auto it = handle_to_ptr.find(item.As<v8::Int32>()->Value());
      ptrs.push_back(it == handle_to_ptr.end() ? nullptr : it->second);
    }
    return ptrs;
  }

  static void NativeConstruct(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    // (className, argsJSON, handles, wrapper)
    if (info.Length() < 4 || !info[3]->IsObject() || !self->host.construct_native) return;
    std::string packed;
    if (!PackArg(isolate, info[1], &packed)) return;

    std::vector<void*> args = self->HandlesToPtrs(ctx, info[2]);

    std::string error;
    NativeObjectRef ref = self->host.construct_native(
        SafeToString(isolate, info[0]), packed, args, &error);
    if (Rejected(isolate, error)) return;
    if (ref.ptr == nullptr) return;
    info.GetReturnValue().Set(self->BindWrapper(info[3].As<v8::Object>(), ref.ptr));
  }

  // Writes a property whose value is a native object: (handle, name, valueHandle). valueHandle 0
  // means null
  // Writable native-object array properties. The only difference from writing a single object is
  // "one handle" becoming "a list of handles", so this reuses HandlesToPtrs, the same path as
  // array arguments of methods.
  static void NativeSetObjectArrayProperty(
      const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    void* ptr = self->PtrForHandle(info, 0);
    if (!ptr || !self->host.write_object_array_property || info.Length() < 3) return;
    std::string error;
    self->host.write_object_array_property(
        ptr, SafeToString(isolate, info[1]), self->HandlesToPtrs(ctx, info[2]), &error);
    Rejected(isolate, error);
  }

  static void NativeSetObjectProperty(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    void* ptr = self->PtrForHandle(info, 0);
    if (!ptr || !self->host.write_object_property || info.Length() < 3) return;
    void* value = self->PtrForHandle(info, 2);
    std::string error;
    self->host.write_object_property(ptr, SafeToString(isolate, info[1]), value, &error);
    Rejected(isolate, error);
  }

  // Class methods with arguments that return a native object
  // The host rejected this write or call: no such property, or the value is not accepted. Throws
  // TypeError by default; a wrong value for a Web IDL enum argument is also a TypeError. Messages
  // starting with kNamedErrorMarker are built with the name in the marker (RangeError,
  // DOMException...)
  static bool Rejected(v8::Isolate* isolate, const std::string& error) {
    if (error.empty()) return false;
    if (error[0] == kNamedErrorMarker) {
      const size_t end = error.find(kNamedErrorMarker, 1);
      if (end != std::string::npos) {
        v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
        isolate->ThrowException(From(isolate)->MakeError(
            isolate, ctx, error.substr(1, end - 1), error.substr(end + 1), v8::Undefined(isolate)));
        return true;
      }
    }
    isolate->ThrowException(v8::Exception::TypeError(Utf8(isolate, error)));
    return true;
  }

  // Reads a native object's content asynchronously; returns a Promise
  static void NativeReadObjectAsync(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    void* ptr = self->PtrForHandle(info, 0);
    if (!ptr || !self->host.read_object_async || info.Length() < 2) return;
    v8::Local<v8::Promise::Resolver> resolver;
    if (!v8::Promise::Resolver::New(ctx).ToLocal(&resolver)) return;
    const int call_id = self->next_call_id++;
    self->pending_calls[call_id].Reset(isolate, resolver);
    self->host.read_object_async(ptr, SafeToString(isolate, info[1]), call_id);
    info.GetReturnValue().Set(resolver->GetPromise());
  }

  // new Blob(parts, { type }). parts contains only ArrayBuffer / TypedArray: string parts were
  // already encoded to UTF-8 bytes by 23-fetch.js. Bytes are passed per part by pointer to avoid
  // an extra copy. Any other value means the built-in script is wrong: nothing is built and JS
  // throws TypeError
  static void NativeCreateBlob(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    if (!self->host.create_blob || info.Length() < 3 || !info[0]->IsArray()) return;

    v8::Local<v8::Array> parts = info[0].As<v8::Array>();
    const uint32_t count = parts->Length();
    std::vector<std::pair<const void*, size_t>> bytes(count, {nullptr, 0});
    for (uint32_t i = 0; i < count; i++) {
      v8::Local<v8::Value> item;
      if (!parts->Get(ctx, i).ToLocal(&item)) return;
      if (item->IsArrayBufferView()) {
        v8::Local<v8::ArrayBufferView> view = item.As<v8::ArrayBufferView>();
        std::shared_ptr<v8::BackingStore> store = view->Buffer()->GetBackingStore();
        bytes[i] = {static_cast<const uint8_t*>(store->Data()) + view->ByteOffset(),
                    view->ByteLength()};
      } else if (item->IsArrayBuffer()) {
        std::shared_ptr<v8::BackingStore> store =
            item.As<v8::ArrayBuffer>()->GetBackingStore();
        bytes[i] = {store->Data(), store->ByteLength()};
      } else {
        return;
      }
    }
    std::string error;
    NativeObjectRef ref = self->host.create_blob(bytes, SafeToString(isolate, info[1]), &error);
    if (Rejected(isolate, error)) return;
    if (ref.ptr == nullptr || !info[2]->IsObject()) return;
    // The third argument is the Blob JS is constructing (this). Bind **it** as the wrapper of this
    // native object and return the handle, the same approach as construct.
    //
    // Creating a separate wrapper with WrapNative and returning it does not work: JS only copies the
    // handle's number from it. Nobody holds that wrapper, and when GC collects it, ReleaseHandle
    // frees the handle together with the native data while the user's Blob is still alive: size
    // reads null.
    info.GetReturnValue().Set(self->BindWrapper(info[2].As<v8::Object>(), ref.ptr));
  }

  // The three entry points of fetch. The real work is on the host side; this only passes arguments.
  static void NativeFetchStart(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    if (!self->host.fetch_start || info.Length() < 2) return;

    v8::Local<v8::Promise::Resolver> resolver;
    if (!v8::Promise::Resolver::New(ctx).ToLocal(&resolver)) return;
    const int call_id = self->next_call_id++;
    self->pending_calls[call_id].Reset(isolate, resolver);

    // The third argument is the handle of the request body Blob; 0 without a body (lookup fails,
    // giving a null pointer)
    const int request_id = self->host.fetch_start(
        SafeToString(isolate, info[0]), SafeToString(isolate, info[1]),
        self->PtrForHandle(info, 2), call_id);
    // Returns [promise, requestId]: the JS side uses requestId to read the body and to cancel
    v8::Local<v8::Array> pair = v8::Array::New(isolate, 2);
    pair->Set(ctx, 0, resolver->GetPromise()).Check();
    pair->Set(ctx, 1, v8::Integer::New(isolate, request_id)).Check();
    info.GetReturnValue().Set(pair);
  }

  static void NativeFetchReadBody(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    if (!self->host.fetch_read_body || info.Length() < 2) return;

    v8::Local<v8::Promise::Resolver> resolver;
    if (!v8::Promise::Resolver::New(ctx).ToLocal(&resolver)) return;
    const int call_id = self->next_call_id++;
    self->pending_calls[call_id].Reset(isolate, resolver);
    self->host.fetch_read_body(info[0]->Int32Value(ctx).FromMaybe(0),
                               SafeToString(isolate, info[1]), call_id);
    info.GetReturnValue().Set(resolver->GetPromise());
  }

  static void NativeFetchCancel(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    if (!self->host.fetch_cancel || info.Length() < 1) return;
    self->host.fetch_cancel(info[0]->Int32Value(ctx).FromMaybe(0));
  }

  static void NativeFetchRelease(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    if (!self->host.fetch_release || info.Length() < 1) return;
    self->host.fetch_release(info[0]->Int32Value(ctx).FromMaybe(0));
  }

  // The base of crypto.getRandomValues. Argument checks (is it an integer typed array, is it over
  // 65536 bytes) are done on the JS side; this only fills the bytes the view covers.
  // Note it is **the view's range**: both byteOffset and byteLength count, not the whole buffer
  static void NativeRandomFill(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    info.GetReturnValue().Set(false);
    if (!self->host.fill_random || info.Length() < 1 || !info[0]->IsArrayBufferView()) return;
    v8::Local<v8::ArrayBufferView> view = info[0].As<v8::ArrayBufferView>();
    const size_t length = view->ByteLength();
    if (length == 0) {
      info.GetReturnValue().Set(true);
      return;
    }
    std::shared_ptr<v8::BackingStore> store = view->Buffer()->GetBackingStore();
    uint8_t* bytes = static_cast<uint8_t*>(store->Data()) + view->ByteOffset();
    info.GetReturnValue().Set(self->host.fill_random(bytes, length));
  }

  // crypto.subtle: cryptoOp(op, hash, iterations, length, inputs) -> Promise<ArrayBuffer>.
  // inputs is an array of Uint8Arrays; their bytes are copied into the request, so the JS side may
  // change them afterwards. The arguments were checked by 29-subtle-crypto.js; a malformed call
  // here is a bug in it and throws a TypeError
  static void NativeCryptoOp(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    if (info.Length() < 5 || !info[0]->IsString() || !info[1]->IsString() ||
        !info[2]->IsNumber() || !info[3]->IsNumber() || !info[4]->IsArray()) {
      isolate->ThrowException(v8::Exception::TypeError(
          V8Str(isolate, "cryptoOp(op, hash, iterations, length, inputs)")));
      return;
    }
    CryptoRequest request;
    request.op = SafeToString(isolate, info[0]);
    request.hash = SafeToString(isolate, info[1]);
    request.iterations = info[2]->Uint32Value(ctx).FromMaybe(0);
    request.length = info[3]->Uint32Value(ctx).FromMaybe(0);
    v8::Local<v8::Array> inputs = info[4].As<v8::Array>();
    for (uint32_t i = 0; i < inputs->Length(); ++i) {
      v8::Local<v8::Value> item;
      if (!inputs->Get(ctx, i).ToLocal(&item) || !item->IsUint8Array()) {
        isolate->ThrowException(v8::Exception::TypeError(
            V8Str(isolate, "cryptoOp: every input must be a Uint8Array")));
        return;
      }
      v8::Local<v8::Uint8Array> view = item.As<v8::Uint8Array>();
      std::vector<uint8_t> bytes(view->ByteLength());
      if (!bytes.empty()) view->CopyContents(bytes.data(), bytes.size());
      request.inputs.push_back(std::move(bytes));
    }

    if (!self->host.crypto_op) {
      isolate->ThrowException(v8::Exception::Error(
          V8Str(isolate, "crypto.subtle is not available on this platform")));
      return;
    }

    v8::Local<v8::Promise::Resolver> resolver;
    if (!v8::Promise::Resolver::New(ctx).ToLocal(&resolver)) return;
    const int call_id = self->next_call_id++;
    self->pending_calls[call_id].Reset(isolate, resolver);
    info.GetReturnValue().Set(resolver->GetPromise());
    self->host.crypto_op(std::move(request), call_id);
  }

  // URL parsing and component setters (WHATWG URL via core/url + ada).
  static void NativeParseURL(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    if (info.Length() < 2) return;
    const std::string json = nacre::ParseUrlParts(SafeToString(isolate, info[0]),
                                                  SafeToString(isolate, info[1]));
    if (json.empty()) return;  // The JS side receives undefined and treats it as a parse failure
    v8::Local<v8::String> text;
    if (!NativeText(isolate, json, &text)) {
      isolate->ThrowException(v8::Exception::RangeError(V8Str(isolate, kTextTooLong)));
      return;
    }
    info.GetReturnValue().Set(text);
  }

  static void NativeSetURLPart(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    if (info.Length() < 3) return;
    const std::string json = nacre::SetUrlPart(SafeToString(isolate, info[0]),
                                               SafeToString(isolate, info[1]),
                                               SafeToString(isolate, info[2]));
    if (json.empty()) return;
    v8::Local<v8::String> text;
    if (!NativeText(isolate, json, &text)) {
      isolate->ThrowException(v8::Exception::RangeError(V8Str(isolate, kTextTooLong)));
      return;
    }
    info.GetReturnValue().Set(text);
  }

  // The base of setTimeout / setInterval. Argument handling (passing extra arguments through,
  // type checks) is done in nacre.js; this accepts only (Function, number, boolean).
  static void NativeAddTimer(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    if (info.Length() < 3 || !info[0]->IsFunction()) return;
    const double delay = info[1]->NumberValue(ctx).FromMaybe(0.0);
    const int id = self->AddTimer(info[0].As<v8::Function>(), delay,
                                  info[2]->BooleanValue(isolate));
    info.GetReturnValue().Set(id);
  }

  // performance.now(): milliseconds since the engine started, fractional and monotonic.
  // No precision reduction: browsers add that against timing attacks, but our JS is packed into
  // the app by the developer
  static void NativeNow(const v8::FunctionCallbackInfo<v8::Value>& info) {
    Impl* self = From(info.GetIsolate());
    info.GetReturnValue().Set(NowMs() - self->origin_mono_ms);
  }

  static void NativeTimeOrigin(const v8::FunctionCallbackInfo<v8::Value>& info) {
    Impl* self = From(info.GetIsolate());
    info.GetReturnValue().Set(self->origin_wall_ms);
  }

  static void NativeRemoveTimer(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    if (info.Length() < 1) return;
    self->RemoveTimer(info[0]->Int32Value(ctx).FromMaybe(0));
  }

  static void NativeClassCall(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    if (!self->host.call_class_object_method || info.Length() < 4) return;
    std::string packed;
    if (!PackArg(isolate, info[2], &packed)) return;
    std::string error;
    NativeObjectRef ref = self->host.call_class_object_method(
        SafeToString(isolate, info[0]), SafeToString(isolate, info[1]),
        packed, self->HandlesToPtrs(ctx, info[3]), &error);
    if (Rejected(isolate, error)) return;
    v8::Local<v8::Object> wrapper = self->WrapNative(ctx, ref);
    if (!wrapper.IsEmpty()) info.GetReturnValue().Set(wrapper);
  }

  // Class methods whose return value is not a native object, such as CATransaction.begin()
  static void NativeClassCallValue(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    if (!self->host.call_class_method || info.Length() < 4) return;
    std::string packed;
    if (!PackArg(isolate, info[2], &packed)) return;
    std::string error;
    std::string result = self->host.call_class_method(
        SafeToString(isolate, info[0]), SafeToString(isolate, info[1]),
        packed, self->HandlesToPtrs(ctx, info[3]), &error);
    if (Rejected(isolate, error)) return;
    v8::Local<v8::String> text;
    if (!NativeText(isolate, result, &text)) {
      isolate->ThrowException(v8::Exception::RangeError(V8Str(isolate, kTextTooLong)));
      return;
    }
    info.GetReturnValue().Set(text);
  }

  // Methods with arguments whose return value is JSON-encoded
  static void NativeCall(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    void* ptr = self->PtrForHandle(info, 0);
    if (!ptr || !self->host.call_method || info.Length() < 4) return;
    std::string packed;
    if (!PackArg(isolate, info[2], &packed)) return;
    std::string error;
    std::string result = self->host.call_method(
        ptr, SafeToString(isolate, info[1]), packed,
        self->HandlesToPtrs(ctx, info[3]), &error);
    if (Rejected(isolate, error)) return;
    v8::Local<v8::String> text;
    if (!NativeText(isolate, result, &text)) {
      isolate->ThrowException(v8::Exception::RangeError(V8Str(isolate, kTextTooLong)));
      return;
    }
    info.GetReturnValue().Set(text);
  }

  // Methods with arguments whose return value is a native object
  static void NativeCallObject(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    void* ptr = self->PtrForHandle(info, 0);
    if (!ptr || !self->host.call_object_method || info.Length() < 4) return;
    std::string packed;
    if (!PackArg(isolate, info[2], &packed)) return;
    std::string error;
    NativeObjectRef ref = self->host.call_object_method(
        ptr, SafeToString(isolate, info[1]), packed,
        self->HandlesToPtrs(ctx, info[3]), &error);
    if (Rejected(isolate, error)) return;
    v8::Local<v8::Object> wrapper = self->WrapNative(ctx, ref);
    if (!wrapper.IsEmpty()) info.GetReturnValue().Set(wrapper);
  }

  v8::Local<v8::Array> WrapNativeArray(v8::Local<v8::Context> ctx,
                                       const std::vector<NativeObjectRef>& refs) {
    std::vector<v8::Local<v8::Object>> wrapped;
    wrapped.reserve(refs.size());
    for (const NativeObjectRef& ref : refs) {
      v8::Local<v8::Object> wrapper = WrapNative(ctx, ref);
      if (!wrapper.IsEmpty()) wrapped.push_back(wrapper);
    }
    v8::Local<v8::Array> out = v8::Array::New(isolate, static_cast<int>(wrapped.size()));
    for (uint32_t i = 0; i < wrapped.size(); i++) {
      if (out->Set(ctx, i, wrapped[i]).IsNothing()) return {};
    }
    return out;
  }

  static void NativeSubscribe(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    void* ptr = self->PtrForHandle(info, 0);
    if (!ptr || info.Length() < 3) return;
    // Internal @* events still subscribe via native.subscribe; embedded \0 is ignored to prevent
    // truncating C strings into real event names.
    self->ApplyNativeSubscription(ptr, SafeToString(isolate, info[1]),
                                  info[2]->BooleanValue(isolate), false);
  }

  // Methods that return an array of native objects. The only difference from
  // NativeObjectArrayProperty is that they take arguments, so they also take an error out
  // parameter: "no match" returns an empty array, "wrong question" throws TypeError.
  static void NativeCallObjectArray(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    void* ptr = self->PtrForHandle(info, 0);
    if (!ptr || !self->host.call_object_array_method || info.Length() < 4) return;
    std::string packed;
    if (!PackArg(isolate, info[2], &packed)) return;
    std::string error;
    std::vector<NativeObjectRef> refs = self->host.call_object_array_method(
        ptr, SafeToString(isolate, info[1]), packed,
        self->HandlesToPtrs(ctx, info[3]), &error);
    if (Rejected(isolate, error)) return;
    v8::Local<v8::Array> out = self->WrapNativeArray(ctx, refs);
    if (!out.IsEmpty()) info.GetReturnValue().Set(out);
  }

  static void NativeObjectArrayProperty(
      const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    void* ptr = self->PtrForHandle(info, 0);
    if (!ptr || !self->host.read_object_array_property) return;
    std::vector<NativeObjectRef> refs =
        self->host.read_object_array_property(ptr, SafeToString(isolate, info[1]));
    v8::Local<v8::Array> out = self->WrapNativeArray(ctx, refs);
    if (!out.IsEmpty()) info.GetReturnValue().Set(out);
  }

  // Class-level properties: (className, name) -> wrapper or undefined
  static void NativeClassObjectProperty(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    if (!self->host.read_class_object_property || info.Length() < 2) return;
    NativeObjectRef ref = self->host.read_class_object_property(
        SafeToString(isolate, info[0]), SafeToString(isolate, info[1]));
    v8::Local<v8::Object> wrapper = self->WrapNative(ctx, ref);
    if (!wrapper.IsEmpty()) info.GetReturnValue().Set(wrapper);
  }

  static void NativeCallVoid(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    void* ptr = self->PtrForHandle(info, 0);
    if (!ptr || !self->host.call_void_method) return;
    std::string error;
    self->host.call_void_method(ptr, SafeToString(isolate, info[1]), &error);
    Rejected(isolate, error);
  }

  // Async methods: (handle, name, jsonArgs) -> Promise<boolean>
  static void NativeCallAsync(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();

    // Arguments that cannot be written (BigInt, cycles) throw right here, at the same point
    // JSON.stringify would throw
    std::string packed;
    v8::Local<v8::Value> args = info.Length() > 2 ? info[2] : v8::Array::New(isolate).As<v8::Value>();
    if (!PackArg(isolate, args, &packed)) return;

    v8::Local<v8::Promise::Resolver> resolver;
    if (!v8::Promise::Resolver::New(ctx).ToLocal(&resolver)) return;
    info.GetReturnValue().Set(resolver->GetPromise());

    void* ptr = self->PtrForHandle(info, 0);
    if (!ptr || !self->host.call_async) {
      (void)resolver->Resolve(ctx, v8::Boolean::New(isolate, false));
      return;
    }
    int id = self->next_call_id++;
    self->pending_calls[id].Reset(isolate, resolver);
    self->host.call_async(
        ptr, SafeToString(isolate, info[1]), packed,
        info.Length() > 3 ? self->HandlesToPtrs(ctx, info[3]) : std::vector<void*>{},
        id);
  }

  void InstallNativeBridge(v8::Local<v8::Context> ctx) {
    v8::Local<v8::Object> bridge = v8::Object::New(isolate);
    struct Entry {
      const char* name;
      v8::FunctionCallback fn;
    };
    const Entry entries[] = {
        {"infoJSON", NativeInfoJSON},
        {"environmentJSON", NativeEnvironmentJSON},
        {"openURL", NativeOpenURL},
        {"setIdleTimerDisabled", NativeSetIdleTimerDisabled},
        {"setEventSink", NativeSetEventSink},
        {"setWrapperFactory", NativeSetWrapperFactory},
        {"setErrorFactory", NativeSetErrorFactory},
        {"scenes", NativeScenes},
        {"setObjectEventSink", NativeSetObjectEventSink},
        {"setBlockSink", NativeSetBlockSink},
        {"reportError", NativeReportError},
        {"getProp", NativeGetProperty},
        {"setProp", NativeSetProperty},
        {"getObjProp", NativeGetObjectProperty},
        {"setObjProp", NativeSetObjectProperty},
        {"construct", NativeConstruct},
        {"callVoid", NativeCallVoid},
        {"classObjProp", NativeClassObjectProperty},
        {"classCall", NativeClassCall},
        {"classCallValue", NativeClassCallValue},
        {"parseURL", NativeParseURL},
        {"setURLPart", NativeSetURLPart},
        {"readObjectAsync", NativeReadObjectAsync},
        {"createBlob", NativeCreateBlob},
        {"fetchStart", NativeFetchStart},
        {"fetchReadBody", NativeFetchReadBody},
        {"fetchCancel", NativeFetchCancel},
        {"fetchRelease", NativeFetchRelease},
        {"addTimer", NativeAddTimer},
        {"removeTimer", NativeRemoveTimer},
        {"now", NativeNow},
        {"randomFill", NativeRandomFill},
        {"cryptoOp", NativeCryptoOp},
        {"timeOrigin", NativeTimeOrigin},
        {"call", NativeCall},
        {"callObj", NativeCallObject},
        {"getObjArray", NativeObjectArrayProperty},
        {"setObjArray", NativeSetObjectArrayProperty},
        {"callObjArray", NativeCallObjectArray},
        {"subscribe", NativeSubscribe},
        {"callAsync", NativeCallAsync},
        {"isPlatformObject", NativeIsPlatformObject},
        {"eventListenerTypes", NativeEventListenerTypes},
        {"hasEventListener", NativeHasEventListener},
        {"handleOf", NativeHandleOf},
        {"markLegacyClass", NativeMarkLegacyClass},
        {"setSubscribeSymbol", NativeSetSubscribeSymbol},
        {"setHandleSymbol", NativeSetHandleSymbol},
    };
    for (const Entry& e : entries) {
      v8::Local<v8::Function> fn = v8::Function::New(ctx, e.fn).ToLocalChecked();
      bridge->Set(ctx, V8Str(isolate, e.name), fn).Check();
    }
    // The base of TextEncoder / TextDecoder / atob / btoa / structuredClone.
    // They need nothing from the host, so they are not in the table above but in a file of their own
    InstallWebGlobals(isolate, ctx, bridge);
    ctx->Global()->Set(ctx, V8Str(isolate, "__nacre_native"), bridge).Check();
  }

  static void NativeIsPlatformObject(const v8::FunctionCallbackInfo<v8::Value>& info) {
    bool is_platform =
        info.Length() > 0 && info[0]->IsObject() &&
        info[0].As<v8::Object>()->InternalFieldCount() > 0;
    info.GetReturnValue().Set(is_platform);
  }

  static void NativeEventListenerTypes(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    if (info.Length() < 1 || !info[0]->IsObject()) {
      info.GetReturnValue().Set(v8::Array::New(isolate, 0));
      return;
    }
    v8::Local<v8::Object> target = info[0].As<v8::Object>();
    if (target->InternalFieldCount() < kObjSlotCount || self->event_target_template.IsEmpty() ||
        !self->event_target_template.Get(isolate)->HasInstance(target)) {
      info.GetReturnValue().Set(v8::Array::New(isolate, 0));
      return;
    }
    v8::Local<v8::Value> slot2 = GetFieldSafe(target, 2);
    if (!slot2->IsMap()) {
      info.GetReturnValue().Set(v8::Array::New(isolate, 0));
      return;
    }
    v8::Local<v8::Array> pairs = slot2.As<v8::Map>()->AsArray();
    uint32_t pair_len = pairs->Length();
    v8::Local<v8::Array> keys = v8::Array::New(isolate, pair_len / 2);
    for (uint32_t i = 0; i < pair_len; i += 2) {
      v8::Local<v8::Value> k;
      if (pairs->Get(ctx, i).ToLocal(&k)) {
        (void)keys->Set(ctx, i / 2, k);
      }
    }
    info.GetReturnValue().Set(keys);
  }

  static void NativeHasEventListener(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    if (info.Length() < 2 || !info[0]->IsObject()) {
      info.GetReturnValue().Set(false);
      return;
    }
    v8::Local<v8::Object> target = info[0].As<v8::Object>();
    if (target->InternalFieldCount() < kObjSlotCount || self->event_target_template.IsEmpty() ||
        !self->event_target_template.Get(isolate)->HasInstance(target)) {
      info.GetReturnValue().Set(false);
      return;
    }
    v8::Local<v8::Value> slot2 = GetFieldSafe(target, 2);
    if (!slot2->IsMap()) {
      info.GetReturnValue().Set(false);
      return;
    }
    v8::TryCatch try_catch(isolate);
    v8::Local<v8::String> type_str;
    if (!info[1]->ToString(ctx).ToLocal(&type_str)) {
      try_catch.ReThrow();
      return;
    }
    info.GetReturnValue().Set(slot2.As<v8::Map>()->Has(ctx, type_str).FromMaybe(false));
  }

  static void NativeHandleOf(const v8::FunctionCallbackInfo<v8::Value>& info) {
    if (info.Length() < 1) return;
    WrapperSlot* slot = SlotOf(info[0]);
    if (slot != nullptr && slot->handle > 0) {
      info.GetReturnValue().Set(slot->handle);
    }
  }

  static void NativeMarkLegacyClass(const v8::FunctionCallbackInfo<v8::Value>& info) {
    if (info.Length() < 1 || !info[0]->IsFunction()) return;
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    if (self->legacy_class_mark.IsEmpty()) {
      self->legacy_class_mark.Reset(isolate, v8::Private::New(isolate));
    }
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    (void)info[0].As<v8::Object>()->SetPrivate(
        ctx, self->legacy_class_mark.Get(isolate), v8::True(isolate));
  }

  static void NativeSetSubscribeSymbol(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    if (info.Length() > 0 && info[0]->IsSymbol()) {
      self->subscribe_symbol.Reset(isolate, info[0].As<v8::Symbol>());
    }
  }

  static void NativeSetHandleSymbol(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    if (info.Length() > 0 && info[0]->IsSymbol()) {
      self->handle_symbol.Reset(isolate, info[0].As<v8::Symbol>());
    }
  }

  // ---- Native Event / EventTarget templates ----
  static bool EnsureTemplateInstance(v8::Isolate* isolate, v8::Local<v8::FunctionTemplate> tmpl,
                                     int min_fields, v8::Local<v8::Object> obj) {
    if (!obj.IsEmpty() && obj->InternalFieldCount() >= min_fields && !tmpl.IsEmpty() &&
        tmpl->HasInstance(obj)) {
      return true;
    }
    isolate->ThrowException(v8::Exception::TypeError(V8Str(isolate, "Illegal invocation")));
    return false;
  }

  static bool RequireEventInstance(v8::Isolate* isolate, Impl* self, v8::Local<v8::Object> obj) {
    return EnsureTemplateInstance(
        isolate, self->event_template.Get(isolate), kEventFieldCount, obj);
  }

  static void NativeEventCtor(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    if (!info.IsConstructCall()) {
      isolate->ThrowException(v8::Exception::TypeError(
          V8Str(isolate, "Class constructor Event cannot be invoked without 'new'")));
      return;
    }
    if (!EnsureTemplateInstance(
            isolate, self->event_template.Get(isolate), kEventFieldCount, info.This())) {
      return;
    }
    if (info.Length() < 1) {
      isolate->ThrowException(v8::Exception::TypeError(
          V8Str(isolate, "Failed to construct 'Event': 1 argument required, but only 0 present.")));
      return;
    }
    v8::TryCatch try_catch(isolate);
    v8::Local<v8::String> type_str;
    if (!info[0]->ToString(ctx).ToLocal(&type_str)) {
      try_catch.ReThrow();
      return;
    }
    bool cancelable = false;
    if (info.Length() > 1 && info[1]->IsObject() && !info[1]->IsNull()) {
      v8::Local<v8::Value> cval;
      if (!info[1].As<v8::Object>()->Get(ctx, V8Str(isolate, "cancelable")).ToLocal(&cval)) {
        try_catch.ReThrow();
        return;
      }
      cancelable = cval->BooleanValue(isolate);
    }
    v8::Local<v8::Object> self_obj = info.This();
    const auto ro = static_cast<v8::PropertyAttribute>(v8::ReadOnly | v8::DontDelete);
    self_obj->DefineOwnProperty(ctx, V8Str(isolate, "type"), type_str, ro).Check();
    self_obj->DefineOwnProperty(ctx, V8Str(isolate, "cancelable"),
                                v8::Boolean::New(isolate, cancelable), ro).Check();
    self_obj->SetInternalField(0, v8::Null(isolate));
    self_obj->SetInternalField(1, v8::False(isolate));
    self_obj->SetInternalField(2, v8::False(isolate));
  }

  static void NativeEventGetTarget(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    if (!RequireEventInstance(isolate, From(isolate), info.This())) return;
    info.GetReturnValue().Set(GetFieldSafe(info.This(), 0));
  }

  static void NativeEventGetDefaultPrevented(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    if (!RequireEventInstance(isolate, From(isolate), info.This())) return;
    info.GetReturnValue().Set(GetFieldSafe(info.This(), 1));
  }

  static void NativeEventPreventDefault(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    if (!RequireEventInstance(isolate, From(isolate), info.This())) return;
    v8::Local<v8::Value> cval;
    if (info.This()->Get(ctx, V8Str(isolate, "cancelable")).ToLocal(&cval) && cval->IsTrue()) {
      info.This()->SetInternalField(1, v8::True(isolate));
    }
  }

  static void NativeEventStopPropagation(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    RequireEventInstance(isolate, From(isolate), info.This());
  }

  static void NativeEventStopImmediatePropagation(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    if (!RequireEventInstance(isolate, From(isolate), info.This())) return;
    info.This()->SetInternalField(2, v8::True(isolate));
  }

  static bool RequireEventTarget(v8::Isolate* isolate, Impl* self, v8::Local<v8::Object> obj) {
    return EnsureTemplateInstance(
        isolate, self->event_target_template.Get(isolate), kObjSlotCount, obj);
  }

  static void NativeEventTargetCtor(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    if (!info.IsConstructCall()) {
      isolate->ThrowException(v8::Exception::TypeError(
          V8Str(isolate, "Class constructor EventTarget cannot be invoked without 'new'")));
      return;
    }
    if (!RequireEventTarget(isolate, self, info.This())) return;
    info.This()->SetAlignedPointerInInternalField(0, nullptr, v8::kEmbedderDataTypeTagDefault);
    info.This()->SetInternalField(1, v8::Undefined(isolate));
    info.This()->SetInternalField(2, v8::Undefined(isolate));
  }

  static void NativeETAddEventListener(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    v8::Local<v8::Object> target = info.This();
    if (!RequireEventTarget(isolate, self, target)) return;
    if (info.Length() < 2) {
      isolate->ThrowException(v8::Exception::TypeError(
          V8Str(isolate, "Failed to execute 'addEventListener': 2 arguments required.")));
      return;
    }
    if (info[1]->IsNullOrUndefined()) return;
    if (!info[1]->IsFunction()) {
      isolate->ThrowException(v8::Exception::TypeError(V8Str(
          isolate, "Failed to execute 'addEventListener': parameter 2 is not of type 'Function'.")));
      return;
    }
    v8::Local<v8::String> type_str;
    bool once = false;
    {
      v8::TryCatch try_catch(isolate);
      if (!info[0]->ToString(ctx).ToLocal(&type_str)) {
        try_catch.ReThrow();
        return;
      }
      if (info.Length() > 2 && info[2]->IsObject() && !info[2]->IsNull()) {
        v8::Local<v8::Value> oval;
        if (!info[2].As<v8::Object>()->Get(ctx, V8Str(isolate, "once")).ToLocal(&oval)) {
          try_catch.ReThrow();
          return;
        }
        once = oval->BooleanValue(isolate);
      }
    }

    v8::Local<v8::Value> slot2 = GetFieldSafe(target, 2);
    v8::Local<v8::Map> map;
    if (slot2->IsMap()) {
      map = slot2.As<v8::Map>();
    } else {
      map = v8::Map::New(isolate);
      target->SetInternalField(2, map);
    }

    v8::Local<v8::Value> existing;
    v8::Local<v8::Array> list;
    v8::Local<v8::String> k_cb = V8Str(isolate, "cb");
    v8::Local<v8::String> k_once = V8Str(isolate, "once");
    v8::Local<v8::String> k_removed = V8Str(isolate, "removed");
    auto find_existing = [&](v8::Local<v8::Array> arr) -> bool {
      uint32_t len = arr->Length();
      for (uint32_t i = 0; i < len; i++) {
        v8::Local<v8::Value> item;
        if (!arr->Get(ctx, i).ToLocal(&item) || !item->IsObject()) continue;
        v8::Local<v8::Value> cb;
        if (item.As<v8::Object>()->Get(ctx, k_cb).ToLocal(&cb) && cb->StrictEquals(info[1])) {
          return true;
        }
      }
      return false;
    };
    if (!map->Get(ctx, type_str).ToLocal(&existing) || !existing->IsArray()) {
      if (!self->InvokeSubscribeHook(ctx, target, type_str, true)) return;
      // Re-read in case a reentrant [kSubscribe] hook already registered listeners for this type.
      if (map->Get(ctx, type_str).ToLocal(&existing) && existing->IsArray()) {
        list = existing.As<v8::Array>();
        if (find_existing(list)) return;
      } else {
        list = v8::Array::New(isolate, 0);
        (void)map->Set(ctx, type_str, list);
      }
    } else {
      list = existing.As<v8::Array>();
      if (find_existing(list)) return;
    }
    v8::Local<v8::Object> entry = v8::Object::New(isolate);
    entry->Set(ctx, k_cb, info[1]).Check();
    entry->Set(ctx, k_once, v8::Boolean::New(isolate, once)).Check();
    entry->Set(ctx, k_removed, v8::False(isolate)).Check();
    list->Set(ctx, list->Length(), entry).Check();
  }

  static void NativeETRemoveEventListener(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    v8::Local<v8::Object> target = info.This();
    if (!RequireEventTarget(isolate, self, target)) return;
    if (info.Length() < 2 || info[1]->IsNullOrUndefined()) return;
    v8::TryCatch try_catch(isolate);
    v8::Local<v8::String> type_str;
    if (!info[0]->ToString(ctx).ToLocal(&type_str)) {
      try_catch.ReThrow();
      return;
    }
    self->RemoveEventListenerInternal(ctx, target, type_str, info[1]);
  }

  static void NativeETDispatchEvent(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    if (!RequireEventTarget(isolate, self, info.This())) return;
    if (info.Length() < 1 || !info[0]->IsObject()) {
      isolate->ThrowException(v8::Exception::TypeError(
          V8Str(isolate, "Failed to execute 'dispatchEvent': parameter 1 is not of type 'Event'.")));
      return;
    }
    bool res = self->DispatchNativeEvent(ctx, info.This(), info[0].As<v8::Object>());
    info.GetReturnValue().Set(res);
  }

  void InstallNativeEventAndTarget(v8::Local<v8::Context> ctx) {
    v8::Local<v8::FunctionTemplate> ev = v8::FunctionTemplate::New(isolate, NativeEventCtor);
    ev->SetClassName(V8Str(isolate, "Event"));
    ev->InstanceTemplate()->SetInternalFieldCount(kEventFieldCount);
    v8::Local<v8::ObjectTemplate> ev_proto = ev->PrototypeTemplate();
    ev_proto->SetAccessorProperty(
        V8Str(isolate, "target"),
        v8::FunctionTemplate::New(isolate, NativeEventGetTarget),
        v8::Local<v8::FunctionTemplate>(), v8::DontEnum);
    ev_proto->SetAccessorProperty(
        V8Str(isolate, "currentTarget"),
        v8::FunctionTemplate::New(isolate, NativeEventGetTarget),
        v8::Local<v8::FunctionTemplate>(), v8::DontEnum);
    ev_proto->SetAccessorProperty(
        V8Str(isolate, "defaultPrevented"),
        v8::FunctionTemplate::New(isolate, NativeEventGetDefaultPrevented),
        v8::Local<v8::FunctionTemplate>(), v8::DontEnum);
    ev_proto->Set(V8Str(isolate, "preventDefault"),
                  v8::FunctionTemplate::New(isolate, NativeEventPreventDefault), v8::DontEnum);
    ev_proto->Set(V8Str(isolate, "stopPropagation"),
                  v8::FunctionTemplate::New(isolate, NativeEventStopPropagation), v8::DontEnum);
    ev_proto->Set(V8Str(isolate, "stopImmediatePropagation"),
                  v8::FunctionTemplate::New(isolate, NativeEventStopImmediatePropagation),
                  v8::DontEnum);
    event_template.Reset(isolate, ev);
    v8::Local<v8::Function> ev_ctor = ev->GetFunction(ctx).ToLocalChecked();
    ctx->Global()->DefineOwnProperty(ctx, V8Str(isolate, "Event"), ev_ctor, v8::DontEnum).Check();

    v8::Local<v8::FunctionTemplate> et = v8::FunctionTemplate::New(isolate, NativeEventTargetCtor);
    et->SetClassName(V8Str(isolate, "EventTarget"));
    et->InstanceTemplate()->SetInternalFieldCount(kObjSlotCount);
    v8::Local<v8::ObjectTemplate> et_proto = et->PrototypeTemplate();
    et_proto->Set(V8Str(isolate, "addEventListener"),
                  v8::FunctionTemplate::New(isolate, NativeETAddEventListener), v8::DontEnum);
    et_proto->Set(V8Str(isolate, "removeEventListener"),
                  v8::FunctionTemplate::New(isolate, NativeETRemoveEventListener), v8::DontEnum);
    et_proto->Set(V8Str(isolate, "dispatchEvent"),
                  v8::FunctionTemplate::New(isolate, NativeETDispatchEvent), v8::DontEnum);
    event_target_template.Reset(isolate, et);
    v8::Local<v8::Function> et_ctor = et->GetFunction(ctx).ToLocalChecked();
    ctx->Global()->DefineOwnProperty(ctx, V8Str(isolate, "EventTarget"), et_ctor, v8::DontEnum)
        .Check();
  }

  void InstallConsole(v8::Local<v8::Context> ctx) {
    v8::Local<v8::Object> console = v8::Object::New(isolate);
    struct Entry {
      const char* name;
      LogLevel level;
    };
    const Entry entries[] = {
        {"debug", LogLevel::Debug}, {"log", LogLevel::Log},     {"info", LogLevel::Info},
        {"warn", LogLevel::Warn},   {"error", LogLevel::Error},
    };
    for (const Entry& e : entries) {
      v8::Local<v8::Value> data = v8::Int32::New(isolate, static_cast<int>(e.level));
      v8::Local<v8::Function> fn =
          v8::Function::New(ctx, ConsoleCallback, data).ToLocalChecked();
      console->Set(ctx, V8Str(isolate, e.name), fn).Check();
    }
    ctx->Global()->Set(ctx, V8Str(isolate, "console"), console).Check();
  }

  // ---------- Unhandled Promise rejections ----------
  // The same skeleton as Node and browsers: register in a pending table on rejection, remove when
  // a handler is attached later, and report what's left only after the microtask queue drains.
  // That avoids false reports for code that catches later in the same turn.
  // What was reported is then remembered weakly: a handler added to it later fires
  // rejectionhandled in a queued task, as HTML's HostPromiseRejectionTracker does.

  static void PromiseRejectCallback(v8::PromiseRejectMessage message) {
    // This callback is a bare function pointer with no isolate parameter
    v8::Isolate* isolate = v8::Isolate::GetCurrent();
    if (isolate == nullptr) return;
    Impl* self = From(isolate);
    if (self == nullptr) return;

    v8::HandleScope scope(isolate);
    switch (message.GetEvent()) {
      case v8::kPromiseRejectWithNoHandler:
        self->AddRejection(message.GetPromise(), message.GetValue());
        break;
      case v8::kPromiseHandlerAddedAfterReject:
        self->HandleRejection(message.GetPromise());
        break;
      // Node once used these two events for multipleResolves, deprecated because ordinary code like
      // Promise.race() triggered it falsely. They are ignored here as well.
      case v8::kPromiseRejectAfterResolved:
      case v8::kPromiseResolveAfterResolved:
        break;
    }
  }

  void AddRejection(v8::Local<v8::Promise> promise, v8::Local<v8::Value> value) {
    PendingRejection pending;
    pending.promise.Reset(isolate, promise);
    pending.value.Reset(isolate, value);
    pending_rejections.push_back(std::move(pending));
  }

  // A handler was added to a promise that was rejected without one (V8 reports this once per
  // promise). HTML's "handle" operation: if it has not been reported yet, it simply drops out of
  // the pending table; if it was reported with unhandledrejection, rejectionhandled is fired for
  // it in a queued task.
  void HandleRejection(v8::Local<v8::Promise> promise) {
    for (auto it = pending_rejections.begin(); it != pending_rejections.end(); ++it) {
      if (promise == it->promise) {
        pending_rejections.erase(it);
        return;
      }
    }
    for (auto it = outstanding_rejections.begin(); it != outstanding_rejections.end(); ++it) {
      if (promise == *it) {
        outstanding_rejections.erase(it);
        handled_rejections.emplace_back(isolate, promise);
        ScheduleHandledFlush();
        return;
      }
    }
  }

  void RememberOutstanding(v8::Local<v8::Promise> promise) {
    // Drop the slots of promises the GC has already collected
    outstanding_rejections.erase(
        std::remove_if(outstanding_rejections.begin(), outstanding_rejections.end(),
                       [](const v8::Global<v8::Promise>& g) { return g.IsEmpty(); }),
        outstanding_rejections.end());
    outstanding_rejections.emplace_back(isolate, promise);
    // A weak handle with no callback: V8 empties it when the promise is collected, and moving it
    // inside the vector is allowed
    outstanding_rejections.back().SetWeak();
  }

  // Call only after the microtask queue has drained: whatever is still in the table at that point
  // is truly unhandled.
  void FlushRejections() {
    if (pending_rejections.empty()) return;
    // Must enter the isolate itself: this function now has two call paths, a synchronous one (on a JS
    // call stack, with an Isolate::Scope already outside) and an asynchronous one (posted via
    // post_task, with no scope at all). Nested entry is safe; without it, Context::Enter segfaults.
    v8::Isolate::Scope isolate_scope(isolate);
    // Take them out first: reporting (JSON.stringify, toString) may produce new rejections, which
    // are left for the next settlement.
    std::vector<PendingRejection> pending;
    pending.swap(pending_rejections);

    v8::HandleScope scope(isolate);
    v8::Local<v8::Context> ctx = context.Get(isolate);
    v8::Context::Scope context_scope(ctx);
    v8::TryCatch try_catch(isolate);
    for (PendingRejection& item : pending) {
      v8::Local<v8::Promise> promise = item.promise.Get(isolate);
      // A listener earlier in this batch may have handled it already: then it is not reported
      if (promise->HasHandler()) continue;
      v8::Local<v8::Value> reason = item.value.Get(isolate);
      // This is a synchronous dispatch on the JS thread and gets a return value, so this event is
      // cancelable
      v8::Local<v8::Object> payload = v8::Object::New(isolate);
      payload->Set(ctx, V8Str(isolate, "reason"), reason).Check();
      payload->Set(ctx, V8Str(isolate, "promise"), promise).Check();
      const bool taken = DispatchToJS(ctx, "unhandledrejection", payload);
      // Still without a handler after the listeners ran (whether or not they called
      // preventDefault): a handler added later fires rejectionhandled
      if (!promise->HasHandler()) RememberOutstanding(promise);
      if (taken) continue;  // JS took over

      std::string text = "Uncaught (in promise) " + Format(ctx, reason);
      if (host.log) host.log(LogLevel::Error, text);
    }
    if (try_catch.HasCaught()) try_catch.Reset();
  }

  void FlushHandledRejections() {
    if (handled_rejections.empty()) return;
    v8::Isolate::Scope isolate_scope(isolate);
    std::vector<v8::Global<v8::Promise>> handled;
    handled.swap(handled_rejections);

    v8::HandleScope scope(isolate);
    v8::Local<v8::Context> ctx = context.Get(isolate);
    v8::Context::Scope context_scope(ctx);
    v8::TryCatch try_catch(isolate);
    for (v8::Global<v8::Promise>& item : handled) {
      v8::Local<v8::Promise> promise = item.Get(isolate);
      v8::Local<v8::Object> payload = v8::Object::New(isolate);
      payload->Set(ctx, V8Str(isolate, "reason"), promise->Result()).Check();
      payload->Set(ctx, V8Str(isolate, "promise"), promise).Check();
      DispatchToJS(ctx, "rejectionhandled", payload);  // Not cancelable: nothing to skip
    }
    if (try_catch.HasCaught()) try_catch.Reset();
  }

  // Compiles and runs a script, returning its completion value on success. Evaluate and
  // RunBuiltinPart share this one copy: the strict-mode prefix and line_offset must match on both
  // sides, and two copies would drift sooner or later.
  //
  // All scripts run in strict mode. V8 has no "force strict" compile option, so a directive line is
  // prepended: ECMAScript requires it to be the script's first statement, and there is no other way
  // to turn it on.
  //
  // Why force it: writing a read-only property or a frozen object **fails silently** in sloppy
  // mode and throws TypeError only in strict mode; assigning to an undeclared name in sloppy mode
  // quietly creates a global variable. These are exactly the kinds of mistakes the runtime rejects
  // everywhere, and ECMAScript's own verdict is that they should throw.
  //
  // The cost is one extra line in the source, so ScriptOrigin's line_offset is set to -1 to
  // compensate, and line numbers in errors still match the lines in the file.
  v8::MaybeLocal<v8::Value> CompileAndRun(v8::Local<v8::Context> ctx, const Script& script,
                                          v8::TryCatch& try_catch) {
    const std::string source_text = "'use strict';\n" + script.source;
    v8::Local<v8::String> source;
    if (!v8::String::NewFromUtf8(isolate, source_text.data(), v8::NewStringType::kNormal,
                                 static_cast<int>(source_text.size()))
             .ToLocal(&source)) {
      if (host.log) host.log(LogLevel::Error, "Failed to load " + script.name);
      return {};
    }
    v8::ScriptOrigin origin(V8Str(isolate, script.name.c_str()), -1);
    v8::Local<v8::Script> compiled;
    if (!v8::Script::Compile(ctx, source, &origin).ToLocal(&compiled)) {
      ReportException(ctx, try_catch);
      return {};
    }
    v8::Local<v8::Value> result;
    if (!compiled->Run(ctx).ToLocal(&result)) {
      ReportException(ctx, try_catch);
      return {};
    }
    return result;
  }

  void ReportException(v8::Local<v8::Context> ctx, v8::TryCatch& try_catch) {
    // Take out everything needed first, so later calls into JS are unaffected by the TryCatch state
    v8::Local<v8::Value> exception = try_catch.Exception();
    v8::Local<v8::Message> message = try_catch.Message();
    v8::Local<v8::Value> stack;
    if (!try_catch.StackTrace(ctx).ToLocal(&stack)) stack = v8::Local<v8::Value>();
    ReportValue(ctx, exception, message, stack);
  }

  // Reports an exception as uncaught: dispatch the error event first, and print the default log if
  // nobody calls preventDefault. Two sources share this: what the engine catches itself (above),
  // and what JS caught and hands over (thrown by EventTarget listeners, see NativeReportError)
  void ReportValue(v8::Local<v8::Context> ctx, v8::Local<v8::Value> exception,
                   v8::Local<v8::Message> message, v8::Local<v8::Value> stack) {
    std::string summary;
    std::string file;
    int line = 0;
    std::string text;
    if (!message.IsEmpty()) {
      file = ToUtf8(isolate, message->GetScriptResourceName());
      line = message->GetLineNumber(ctx).FromMaybe(0);
      summary = ToUtf8(isolate, message->Get());
      // The message V8 gives already starts with Uncaught ("Uncaught Error: …"); don't add it again.
      // Adding it unconditionally would print "Uncaught Uncaught Error: …" in the default log
      const bool prefixed = summary.rfind("Uncaught", 0) == 0;
      text += (prefixed ? "" : "Uncaught ") + summary + "\n    at " + file + ":" +
              std::to_string(line);
    }
    if (!stack.IsEmpty() && stack->IsString()) {
      text += "\n" + ToUtf8(isolate, stack);
    } else if (message.IsEmpty()) {
      summary = SafeToString(isolate, exception);
      text = "Uncaught " + summary;
    }

    // Give JS the chance to take over. When the error handler itself fails, don't dispatch
    // recursively; go straight to the default log
    if (!dispatching_error) {
      dispatching_error = true;
      v8::Local<v8::Object> payload = v8::Object::New(isolate);
      payload->Set(ctx, V8Str(isolate, "message"), Utf8(isolate, summary)).Check();
      payload->Set(ctx, V8Str(isolate, "error"), exception).Check();
      payload->Set(ctx, V8Str(isolate, "filename"), Utf8(isolate, file)).Check();
      payload->Set(ctx, V8Str(isolate, "lineno"), v8::Integer::New(isolate, line)).Check();
      bool prevented = DispatchToJS(ctx, "error", payload);
      dispatching_error = false;
      if (prevented) return;
    }

    if (host.log) host.log(LogLevel::Error, text);
  }

  class NativeCallImpl : public NativeCall {
   public:
    NativeCallImpl(Impl* impl, v8::Isolate* isolate, v8::Local<v8::Context> ctx,
                   const v8::FunctionCallbackInfo<v8::Value>& info,
                   NativeClassEntry* target_cls, bool require_instance)
        : impl_(impl),
          isolate_(isolate),
          ctx_(ctx),
          info_(info),
          target_cls_(target_cls),
          require_instance_(require_instance) {}

  int ArgCount() const override { return info_.Length(); }

  JsValue Arg(int index) const override {
    if (index < 0 || index >= info_.Length()) return {nullptr};
    return KeepLocal(info_[index]);
  }

  bool IsNullOrUndefined(int index) const override {
    return index < 0 || index >= info_.Length() || info_[index]->IsNullOrUndefined();
  }

  bool AsBool(int index, bool* out) const override {
    if (index < 0 || index >= info_.Length()) {
      *out = false;
      return true;
    }
    *out = info_[index]->BooleanValue(isolate_);
    return true;
  }

  bool AsDouble(int index, const char* name, double* out) const override {
    v8::Local<v8::Value> val = index >= 0 && index < info_.Length()
                                   ? info_[index]
                                   : v8::Undefined(isolate_).As<v8::Value>();
    return ConvertDouble(val, name, false, out);
  }

  bool AsDoubleOrInfinity(int index, const char* name, double* out) const override {
    v8::Local<v8::Value> val = index >= 0 && index < info_.Length()
                                   ? info_[index]
                                   : v8::Undefined(isolate_).As<v8::Value>();
    return ConvertDouble(val, name, true, out);
  }

  bool AsInt64(int index, const char* name, int64_t* out) const override {
    double n = 0.0;
    if (!AsDouble(index, name, &n)) return false;
    *out = static_cast<int64_t>(std::trunc(n) + 0.0);
    return true;
  }

  bool AsString(int index, std::string* out) const override {
    v8::Local<v8::Value> val = index >= 0 && index < info_.Length()
                                   ? info_[index]
                                   : v8::Undefined(isolate_).As<v8::Value>();
    return ConvertString(val, out);
  }

  bool AsStringOrNull(int index, bool* is_null, std::string* out) const override {
    if (IsNullOrUndefined(index)) {
      *is_null = true;
      out->clear();
      return true;
    }
    *is_null = false;
    return ConvertString(info_[index], out);
  }

  bool AsUtf16(int index, std::u16string* out) const override {
    v8::Local<v8::Value> val = index >= 0 && index < info_.Length()
                                   ? info_[index]
                                   : v8::Undefined(isolate_).As<v8::Value>();
    return ConvertUtf16(val, out);
  }

  bool AsUtf16OrNull(int index, bool* is_null, std::u16string* out) const override {
    if (IsNullOrUndefined(index)) {
      *is_null = true;
      out->clear();
      return true;
    }
    *is_null = false;
    return ConvertUtf16(info_[index], out);
  }

  bool AsStringArray(int index, const char* name,
                     std::vector<std::string>* out) const override {
    v8::Local<v8::Value> val = index >= 0 && index < info_.Length()
                                   ? info_[index]
                                   : v8::Undefined(isolate_).As<v8::Value>();
    return ConvertStringArray(val, name, out);
  }

  bool AsDoubleArray(int index, const char* name, bool allow_null, bool* is_null,
                     std::vector<double>* out) const override {
    if (allow_null && IsNullOrUndefined(index)) {
      if (is_null) *is_null = true;
      out->clear();
      return true;
    }
    if (is_null) *is_null = false;
    v8::Local<v8::Value> val = index >= 0 && index < info_.Length()
                                   ? info_[index]
                                   : v8::Undefined(isolate_).As<v8::Value>();
    if (!val->IsArray()) {
      const std::string label = name ? name : "value";
      FailTypeError(
          label + " must be an array of numbers" + (allow_null ? " or null" : "") + ", got " +
          DescribeJsValue(isolate_, val));
      return false;
    }
    v8::Local<v8::Array> arr = val.As<v8::Array>();
    out->clear();
    out->reserve(arr->Length());
    const std::string base = name ? name : "value";
    for (uint32_t i = 0; i < arr->Length(); i++) {
      v8::Local<v8::Value> item;
      {
        v8::TryCatch try_catch(isolate_);
        if (!arr->Get(ctx_, i).ToLocal(&item)) {
          try_catch.ReThrow();
          return false;
        }
      }
      double num = 0.0;
      std::string elemName = base + "[" + std::to_string(i) + "]";
      if (!ConvertDouble(item, elemName.c_str(), false, &num)) return false;
      out->push_back(num);
    }
    return true;
  }

  bool AsJsArray(int index, const char* what, bool allow_null, bool* is_null,
                 std::vector<JsValue>* out) const override {
    if (allow_null && IsNullOrUndefined(index)) {
      if (is_null) *is_null = true;
      out->clear();
      return true;
    }
    if (is_null) *is_null = false;
    v8::Local<v8::Value> val = index >= 0 && index < info_.Length()
                                   ? info_[index]
                                   : v8::Undefined(isolate_).As<v8::Value>();
    if (val->IsArray()) {
      v8::Local<v8::Array> arr = val.As<v8::Array>();
      out->clear();
      out->reserve(arr->Length());
      for (uint32_t i = 0; i < arr->Length(); i++) {
        v8::Local<v8::Value> item;
        {
          v8::TryCatch try_catch(isolate_);
          if (!arr->Get(ctx_, i).ToLocal(&item)) {
            try_catch.ReThrow();
            return false;
          }
        }
        out->push_back(KeepLocal(item));
      }
      return true;
    }
    if (val->IsObject() && !val->IsNull()) {
      v8::Local<v8::Object> obj = val.As<v8::Object>();
      v8::TryCatch try_catch(isolate_);
      v8::Local<v8::Value> iter_fn;
      if (!obj->Get(ctx_, v8::Symbol::GetIterator(isolate_)).ToLocal(&iter_fn)) {
        try_catch.ReThrow();
        return false;
      }
      if (iter_fn->IsFunction()) {
        v8::Local<v8::Value> iter_val;
        if (!iter_fn.As<v8::Function>()->Call(ctx_, obj, 0, nullptr).ToLocal(&iter_val)) {
          try_catch.ReThrow();
          return false;
        }
        if (iter_val->IsObject() && !iter_val->IsNull()) {
          v8::Local<v8::Object> iter = iter_val.As<v8::Object>();
          v8::Local<v8::Value> next_fn;
          if (!iter->Get(ctx_, V8Str(isolate_, "next")).ToLocal(&next_fn)) {
            try_catch.ReThrow();
            return false;
          }
          if (next_fn->IsFunction()) {
            out->clear();
            v8::Local<v8::String> done_key = V8Str(isolate_, "done");
            v8::Local<v8::String> value_key = V8Str(isolate_, "value");
            for (;;) {
              v8::Local<v8::Value> step_val;
              if (!next_fn.As<v8::Function>()->Call(ctx_, iter, 0, nullptr).ToLocal(&step_val)) {
                try_catch.ReThrow();
                return false;
              }
              if (!step_val->IsObject() || step_val->IsNull()) break;
              v8::Local<v8::Object> step = step_val.As<v8::Object>();
              v8::Local<v8::Value> done_val;
              if (!step->Get(ctx_, done_key).ToLocal(&done_val)) {
                try_catch.ReThrow();
                return false;
              }
              if (done_val->BooleanValue(isolate_)) break;
              v8::Local<v8::Value> item;
              if (!step->Get(ctx_, value_key).ToLocal(&item)) {
                try_catch.ReThrow();
                return false;
              }
              out->push_back(KeepLocal(item));
            }
            return true;
          }
        }
      }
    }
    const std::string label = what ? what : "value";
    FailTypeError(
        label + " needs an array" + (allow_null ? " or null" : "") + ", got " +
        DescribeJsValue(isolate_, val));
    return false;
  }

  bool AsNativeArray(int index, const char* expected_class, const char* what,
                     std::vector<void*>* out_ptrs) const override {
    const std::string cls = expected_class ? expected_class : "native object";
    const std::string label = what ? what : "value";
    if (index < 0 || index >= info_.Length() || !info_[index]->IsArray()) {
      FailTypeError(label + " needs a list of " + cls);
      return false;
    }
    v8::Local<v8::Array> arr = info_[index].As<v8::Array>();
    out_ptrs->clear();
    out_ptrs->reserve(arr->Length());
    for (uint32_t i = 0; i < arr->Length(); i++) {
      v8::Local<v8::Value> item;
      {
        v8::TryCatch try_catch(isolate_);
        if (!arr->Get(ctx_, i).ToLocal(&item)) {
          try_catch.ReThrow();
          return false;
        }
      }
      std::string err;
      bool threw = false;
      void* ptr = impl_->RawPtrFromValue(ctx_, item, expected_class, &err, &threw);
      if (threw) return false;
      if (!ptr) {
        FailTypeError(label + " needs a list of " + cls);
        return false;
      }
      out_ptrs->push_back(ptr);
    }
    return true;
  }

  bool AsJson(int index, std::string* out) const override {
    v8::Local<v8::Value> val = index >= 0 && index < info_.Length()
                                   ? info_[index]
                                   : v8::Undefined(isolate_).As<v8::Value>();
    if (val->IsUndefined()) {
      FailTypeError("cannot serialize undefined");
      return false;
    }
    v8::TryCatch try_catch(isolate_);
    v8::Local<v8::String> json;
    if (!v8::JSON::Stringify(ctx_, val).ToLocal(&json)) {
      if (try_catch.HasCaught()) {
        try_catch.ReThrow();
      } else {
        FailTypeError("value is not JSON-serializable");
      }
      return false;
    }
    if (json.IsEmpty() || json->IsUndefined()) {
      FailTypeError("value is not JSON-serializable");
      return false;
    }
    *out = ToUtf8(isolate_, json);
    return true;
  }

  bool AsPacked(int index, std::string* out) const override {
    v8::Local<v8::Value> val = index >= 0 && index < info_.Length()
                                   ? info_[index]
                                   : v8::Undefined(isolate_).As<v8::Value>();
    if (val->IsUndefined()) {
      FailTypeError("cannot serialize undefined");
      return false;
    }
    return PackArg(isolate_, val, out);
  }

  bool AsDateMs(int index, const char* what, bool allow_null, bool* is_null,
                double* out_ms) const override {
    const std::string label = what ? what : "value";
    v8::Local<v8::Value> val = index >= 0 && index < info_.Length()
                                   ? info_[index]
                                   : v8::Undefined(isolate_).As<v8::Value>();
    if (val->IsNullOrUndefined()) {
      if (allow_null) {
        if (is_null) *is_null = true;
        *out_ms = 0.0;
        return true;
      }
      FailTypeError(label + " must be a Date, got " + DescribeJsValue(isolate_, val));
      return false;
    }
    if (!val->IsDate()) {
      FailTypeError(label + " must be a Date, got " + DescribeJsValue(isolate_, val));
      return false;
    }
    double ms = val.As<v8::Date>()->ValueOf();
    if (!std::isfinite(ms)) {
      FailTypeError(label + " must be a valid Date, got an invalid one");
      return false;
    }
    if (is_null) *is_null = false;
    *out_ms = ms;
    return true;
  }

  bool AsNative(int index, const char* expected_class, bool allow_null,
                void** out_ptr) const override {
    return AsNativeWithWhat(index, expected_class, allow_null, nullptr, false, out_ptr);
  }

  bool AsNative(int index, const char* expected_class, bool allow_null, const char* what,
                void** out_ptr) const override {
    return AsNativeWithWhat(index, expected_class, allow_null, what, false, out_ptr);
  }

  bool AsNativeSetter(int index, const char* expected_class, bool allow_null, const char* what,
                      void** out_ptr) const override {
    return AsNativeWithWhat(index, expected_class, allow_null, what, true, out_ptr);
  }

  bool AsNativeWithWhat(int index, const char* expected_class, bool allow_null, const char* what,
                        bool is_setter, void** out_ptr) const {
    v8::Local<v8::Value> val = index >= 0 && index < info_.Length()
                                   ? info_[index]
                                   : v8::Undefined(isolate_).As<v8::Value>();
    return ResolveNativeValue(val, expected_class, allow_null, what, is_setter, out_ptr);
  }

  bool ResolveNativeValue(v8::Local<v8::Value> val, const char* expected_class, bool allow_null,
                          const char* what, bool is_setter, void** out_ptr) const {
    const std::string cls = expected_class ? expected_class : "native object";
    std::string label = what ? std::string(what) : std::string();
    if (is_setter && what != nullptr) {
      std::string owner;
      if (!info_.This().IsEmpty() && info_.This()->IsObject()) {
        std::string ctor = ToUtf8(isolate_, info_.This().As<v8::Object>()->GetConstructorName());
        if (!ctor.empty() && ctor != "Object") owner = std::move(ctor);
      }
      if (owner.empty() && target_cls_ != nullptr && target_cls_->def.name) {
        owner = target_cls_->def.name;
      }
      if (!owner.empty()) label = owner + "." + label;
    }
    if (val.IsEmpty() || val->IsNullOrUndefined()) {
      if (allow_null) {
        *out_ptr = nullptr;
        return true;
      }
      v8::Local<v8::Value> safe = val.IsEmpty() ? v8::Undefined(isolate_).As<v8::Value>() : val;
      if (what != nullptr) {
        std::string msg = label + " needs a " + cls;
        if (is_setter) msg += ", got " + DescribeJsValue(isolate_, safe);
        FailTypeError(msg);
      } else {
        FailTypeError("needs a " + cls + ", got " + DescribeJsValue(isolate_, safe));
      }
      return false;
    }
    std::string err;
    bool threw = false;
    void* ptr = impl_->RawPtrFromValue(ctx_, val, expected_class, &err, &threw);
    if (threw) return false;
    if (!ptr) {
      if (what != nullptr) {
        if (is_setter) {
          std::string got;
          if (val->IsObject() && !val->IsNull() && !val->IsArray() && !val->IsFunction()) {
            std::string ctor = ToUtf8(isolate_, val.As<v8::Object>()->GetConstructorName());
            if (!ctor.empty() && ctor != "Object") got = std::move(ctor);
          }
          if (got.empty()) got = DescribeJsValue(isolate_, val);
          err = label + " needs a " + cls + (allow_null ? " or null" : "") + ", got " + got;
        } else {
          err = label + " needs a " + cls + (allow_null ? " or null" : "");
        }
      }
      FailTypeError(err);
      return false;
    }
    *out_ptr = ptr;
    return true;
  }

  bool HasField(int index, const char* key) const override {
    if (index < 0 || index >= info_.Length() || !info_[index]->IsObject() ||
        info_[index]->IsNull()) {
      return false;
    }
    v8::TryCatch try_catch(isolate_);
    v8::Local<v8::Value> v;
    if (!info_[index].As<v8::Object>()->Get(ctx_, V8Str(isolate_, key)).ToLocal(&v)) {
      try_catch.ReThrow();
      return false;
    }
    return !v->IsUndefined();
  }

  JsValue Field(JsValue obj, const char* key) const override {
    v8::Local<v8::Value> raw = Unpack(obj);
    if (raw.IsEmpty() || !raw->IsObject() || raw->IsNull()) return {nullptr};
    v8::TryCatch try_catch(isolate_);
    v8::Local<v8::Value> v;
    if (!raw.As<v8::Object>()->Get(ctx_, V8Str(isolate_, key)).ToLocal(&v)) {
      try_catch.ReThrow();
      return {nullptr};
    }
    if (v->IsUndefined()) return {nullptr};
    return KeepLocal(v);
  }

  bool ReadDoubleField(JsValue obj, const char* key, const char* what,
                       double* out) const override {
    v8::Local<v8::Value> v;
    if (!ReadFieldValue(obj, key, what, &v)) return false;
    return ConvertDouble(v, what, false, out);
  }

  bool ReadBoolField(JsValue obj, const char* key, bool fallback, bool* out) const override {
    v8::Local<v8::Value> raw = Unpack(obj);
    if (raw.IsEmpty() || !raw->IsObject() || raw->IsNull()) {
      *out = fallback;
      return true;
    }
    v8::TryCatch try_catch(isolate_);
    v8::Local<v8::Value> v;
    if (!raw.As<v8::Object>()->Get(ctx_, V8Str(isolate_, key)).ToLocal(&v)) {
      try_catch.ReThrow();
      return false;
    }
    *out = v->IsUndefined() ? fallback : v->BooleanValue(isolate_);
    return true;
  }

  bool ReadStringField(JsValue obj, const char* key, std::string* out) const override {
    v8::Local<v8::Value> v;
    if (!ReadFieldValue(obj, key, key, &v)) return false;
    return ConvertString(v, out);
  }

  bool ReadStringArrayField(JsValue obj, const char* key, const char* what,
                            std::vector<std::string>* out) const override {
    v8::Local<v8::Value> v;
    if (!ReadFieldValue(obj, key, what, &v)) return false;
    return ConvertStringArray(v, what, out);
  }

  bool IsNumberValue(JsValue v) const override {
    v8::Local<v8::Value> raw = Unpack(v);
    return !raw.IsEmpty() && raw->IsNumber();
  }
  bool IsStringValue(JsValue v) const override {
    v8::Local<v8::Value> raw = Unpack(v);
    return !raw.IsEmpty() && raw->IsString();
  }
  bool IsBoolValue(JsValue v) const override {
    v8::Local<v8::Value> raw = Unpack(v);
    return !raw.IsEmpty() && raw->IsBoolean();
  }
  bool IsObjectValue(JsValue v) const override {
    v8::Local<v8::Value> raw = Unpack(v);
    return !raw.IsEmpty() && raw->IsObject() && !raw->IsNull();
  }
  bool AsDoubleValue(JsValue v, const char* name, double* out) const override {
    return ConvertDouble(Unpack(v), name, false, out);
  }
  bool AsUtf16Value(JsValue v, std::u16string* out) const override {
    return ConvertUtf16(Unpack(v), out);
  }
  bool AsNativeValue(JsValue v, const char* expected_class, bool allow_null, const char* what,
                     void** out_ptr) const override {
    return ResolveNativeValue(Unpack(v), expected_class, allow_null, what, false, out_ptr);
  }
  void* RawNativePtr(JsValue v) const override {
    v8::Local<v8::Value> val = Unpack(v);
    if (val.IsEmpty() || val->IsNullOrUndefined()) return nullptr;
    std::string ignored;
    bool threw = false;
    v8::TryCatch try_catch(isolate_);
    void* ptr = impl_->RawPtrFromValue(ctx_, val, nullptr, &ignored, &threw);
    if (threw) {
      try_catch.Reset();
      return nullptr;
    }
    return ptr;
  }
  std::string DescribeValue(JsValue v) const override {
    return DescribeJsValue(isolate_, Unpack(v));
  }

  bool AsCallback(int index, bool once, int* out_callback_id) const override {
    if (index < 0 || index >= info_.Length() || !info_[index]->IsFunction()) {
      v8::Local<v8::Value> val = index >= 0 && index < info_.Length()
                                     ? info_[index]
                                     : v8::Undefined(isolate_).As<v8::Value>();
      const_cast<NativeCallImpl*>(this)->ThrowTypeError(
          "expected a function, got " + DescribeJsValue(isolate_, val));
      return false;
    }
    int id = impl_->next_native_callback_id++;
    NativeCallbackEntry entry;
    entry.fn.Reset(isolate_, info_[index].As<v8::Function>());
    entry.once = once;
    impl_->native_callbacks[id] = std::move(entry);
    *out_callback_id = id;
    return true;
  }

  bool IsInstance() const override {
    v8::Local<v8::Object> self_obj = info_.This();
    if (self_obj.IsEmpty() || self_obj->InternalFieldCount() < kObjSlotCount) {
      return false;
    }
    if (require_instance_ && target_cls_ != nullptr &&
        !target_cls_->tmpl.Get(isolate_)->HasInstance(self_obj)) {
      return false;
    }
    return true;
  }

  void* SelfPtr() const override {
    if (!IsInstance()) return nullptr;
    WrapperSlot* slot = SlotOf(info_.This());
    return slot ? slot->ptr : nullptr;
  }

  JsValue Self() const override { return KeepLocal(info_.This()); }

  void BindSelf(const NativeObjectRef& ref) override {
    if (ref.ptr == nullptr) return;
    v8::Local<v8::Object> self_obj = info_.This();
    if (self_obj.IsEmpty() || self_obj->InternalFieldCount() < kObjSlotCount ||
        SlotOf(self_obj) != nullptr) {
      return;
    }
    impl_->BindNativeSlot(self_obj, ref.ptr);
  }

  void Own(const char* slot, JsValue child) override {
    OwnOnObject(info_.This(), slot, child);
  }

  void OwnOn(JsValue owner, const char* slot, JsValue child) override {
    v8::Local<v8::Value> raw = Unpack(owner);
    if (raw.IsEmpty() || !raw->IsObject() || raw->IsNull()) return;
    OwnOnObject(raw.As<v8::Object>(), slot, child);
  }

  void OwnOne(const char* group, JsValue child) override {
    OwnOneOnObject(info_.This(), group, child);
  }

  void OwnOneOn(JsValue owner, const char* group, JsValue child) override {
    v8::Local<v8::Value> raw = Unpack(owner);
    if (raw.IsEmpty() || !raw->IsObject() || raw->IsNull()) return;
    OwnOneOnObject(raw.As<v8::Object>(), group, child);
  }

  void OwnOneOnObject(v8::Local<v8::Object> owner, const char* group, JsValue child) {
    v8::Local<v8::Value> val = Unpack(child);
    if (val.IsEmpty() || val->IsNullOrUndefined()) return;
    v8::Local<v8::Map> map = GetOrCreateOwnMapOn(owner);
    if (map.IsEmpty()) return;
    v8::Local<v8::String> k = V8Str(isolate_, group);
    v8::Local<v8::Value> arr_val;
    v8::Local<v8::Array> arr;
    if (!map->Get(ctx_, k).ToLocal(&arr_val) || !arr_val->IsArray()) {
      arr = v8::Array::New(isolate_, 1);
      arr->Set(ctx_, 0, val).Check();
      (void)map->Set(ctx_, k, arr);
      return;
    }
    arr = arr_val.As<v8::Array>();
    uint32_t len = arr->Length();
    for (uint32_t i = 0; i < len; i++) {
      v8::Local<v8::Value> item;
      if (arr->Get(ctx_, i).ToLocal(&item) && item->StrictEquals(val)) return;
    }
    arr->Set(ctx_, len, val).Check();
  }

  void Disown(const char* group, JsValue child) override {
    DisownOnObject(info_.This(), group, child);
  }

  void DisownOn(JsValue owner, const char* group, JsValue child) override {
    v8::Local<v8::Value> raw = Unpack(owner);
    if (raw.IsEmpty() || !raw->IsObject() || raw->IsNull()) return;
    DisownOnObject(raw.As<v8::Object>(), group, child);
  }

  void DisownOnObject(v8::Local<v8::Object> owner, const char* group, JsValue child) {
    v8::Local<v8::Value> val = Unpack(child);
    if (val.IsEmpty() || val->IsNullOrUndefined()) return;
    v8::Local<v8::Map> map = GetOwnMapOn(owner);
    if (map.IsEmpty()) return;
    v8::Local<v8::String> k = V8Str(isolate_, group);
    v8::Local<v8::Value> arr_val;
    if (!map->Get(ctx_, k).ToLocal(&arr_val) || !arr_val->IsArray()) return;
    v8::Local<v8::Array> arr = arr_val.As<v8::Array>();
    uint32_t len = arr->Length();
    for (uint32_t i = 0; i < len; i++) {
      v8::Local<v8::Value> item;
      if (!arr->Get(ctx_, i).ToLocal(&item) || !item->StrictEquals(val)) continue;
      v8::Local<v8::Array> next = v8::Array::New(isolate_, len - 1);
      uint32_t out_i = 0;
      for (uint32_t j = 0; j < len; j++) {
        if (j == i) continue;
        v8::Local<v8::Value> kept;
        if (arr->Get(ctx_, j).ToLocal(&kept)) next->Set(ctx_, out_i++, kept).Check();
      }
      (void)map->Set(ctx_, k, next);
      return;
    }
  }

  void OwnAll(const char* slot, const std::vector<JsValue>& children) override {
    v8::Local<v8::Map> map = GetOrCreateOwnMap();
    if (map.IsEmpty()) return;
    v8::Local<v8::Array> arr = v8::Array::New(isolate_, static_cast<int>(children.size()));
    for (uint32_t i = 0; i < children.size(); i++) {
      v8::Local<v8::Value> val = Unpack(children[i]);
      arr->Set(ctx_, i, val.IsEmpty() ? v8::Undefined(isolate_).As<v8::Value>() : val).Check();
    }
    (void)map->Set(ctx_, V8Str(isolate_, slot), arr);
  }

  JsValue OwnedValue(const char* slot) const override {
    v8::Local<v8::Map> map = GetOwnMap();
    if (map.IsEmpty()) return {nullptr};
    v8::Local<v8::Value> val;
    if (!map->Get(ctx_, V8Str(isolate_, slot)).ToLocal(&val) || val->IsUndefined()) {
      return {nullptr};
    }
    return KeepLocal(val);
  }

  void ReturnUndefined() override { info_.GetReturnValue().SetUndefined(); }
  void ReturnNull() override { info_.GetReturnValue().SetNull(); }
  void ReturnBool(bool value) override { info_.GetReturnValue().Set(value); }
  void ReturnNumber(double value) override { info_.GetReturnValue().Set(value); }
  void ReturnInt(int64_t value) override {
    info_.GetReturnValue().Set(static_cast<double>(value));
  }
  void ReturnString(const std::string& value) override {
    v8::Local<v8::String> text;
    if (!NativeText(isolate_, value, &text)) {
      ThrowError("RangeError", kTextTooLong);
      return;
    }
    info_.GetReturnValue().Set(text);
  }
  void ReturnUtf16(const std::u16string& value) override {
    if (value.size() > static_cast<size_t>(INT_MAX)) {
      ThrowError("RangeError", kTextTooLong);
      return;
    }
    v8::Local<v8::String> text;
    if (!v8::String::NewFromTwoByte(
            isolate_, reinterpret_cast<const uint16_t*>(value.data()),
            v8::NewStringType::kNormal, static_cast<int>(value.size()))
             .ToLocal(&text)) {
      ThrowError("RangeError", kTextTooLong);
      return;
    }
    info_.GetReturnValue().Set(text);
  }
  void ReturnStringArray(const std::vector<std::string>& values) override {
    v8::Local<v8::Array> out = v8::Array::New(isolate_, static_cast<int>(values.size()));
    for (uint32_t i = 0; i < values.size(); i++) {
      v8::Local<v8::String> text;
      if (!NativeText(isolate_, values[i], &text)) {
        ThrowError("RangeError", kTextTooLong);
        return;
      }
      if (out->Set(ctx_, i, text).IsNothing()) return;
    }
    info_.GetReturnValue().Set(out);
  }
  void ReturnDoubleArray(const std::vector<double>& values) override {
    v8::Local<v8::Array> out = v8::Array::New(isolate_, static_cast<int>(values.size()));
    for (uint32_t i = 0; i < values.size(); i++) {
      if (out->Set(ctx_, i, v8::Number::New(isolate_, values[i])).IsNothing()) return;
    }
    info_.GetReturnValue().Set(out);
  }
  void ReturnJson(const std::string& json) override {
    if (json.empty()) {
      info_.GetReturnValue().SetNull();
      return;
    }
    v8::Local<v8::String> json_str;
    if (!NativeText(isolate_, json, &json_str)) {
      ThrowError("RangeError", kTextTooLong);
      return;
    }
    v8::TryCatch try_catch(isolate_);
    v8::Local<v8::Value> parsed;
    if (!v8::JSON::Parse(ctx_, json_str).ToLocal(&parsed)) {
      info_.GetReturnValue().SetNull();
      return;
    }
    info_.GetReturnValue().Set(parsed);
  }
  void ReturnDateMs(double ms) override {
    v8::Local<v8::Value> d;
    if (!v8::Date::New(ctx_, ms).ToLocal(&d)) {
      info_.GetReturnValue().SetNull();
      return;
    }
    info_.GetReturnValue().Set(d);
  }
  JsValue WrapObject(const NativeObjectRef& ref) override {
    if (ref.ptr == nullptr) return {nullptr};
    v8::Local<v8::Object> wrapper = impl_->WrapNative(ctx_, ref);
    if (wrapper.IsEmpty()) return {nullptr};
    return KeepLocal(wrapper);
  }
  void ReturnValue(JsValue val) override {
    if (val.opaque == nullptr) {
      info_.GetReturnValue().SetNull();
      return;
    }
    v8::Local<v8::Value> v = Unpack(val);
    if (v.IsEmpty()) {
      info_.GetReturnValue().SetNull();
      return;
    }
    info_.GetReturnValue().Set(v);
  }
  void ReturnNative(const NativeObjectRef& ref) override {
    if (ref.ptr == nullptr) {
      info_.GetReturnValue().SetNull();
      return;
    }
    v8::Local<v8::Object> wrapper = impl_->WrapNative(ctx_, ref);
    if (wrapper.IsEmpty()) {
      info_.GetReturnValue().SetNull();
      return;
    }
    info_.GetReturnValue().Set(wrapper);
  }
  void ReturnOwnedNative(const char* slot, const NativeObjectRef& ref) override {
    if (ref.ptr == nullptr) {
      Own(slot, {nullptr});
      info_.GetReturnValue().SetNull();
      return;
    }
    v8::Local<v8::Object> wrapper = impl_->WrapNative(ctx_, ref);
    if (wrapper.IsEmpty()) {
      Own(slot, {nullptr});
      info_.GetReturnValue().SetNull();
      return;
    }
    Own(slot, KeepLocal(wrapper));
    info_.GetReturnValue().Set(wrapper);
  }
  void ReturnNativeArray(const std::vector<NativeObjectRef>& refs) override {
    v8::Local<v8::Array> out = impl_->WrapNativeArray(ctx_, refs);
    if (!out.IsEmpty()) info_.GetReturnValue().Set(out);
  }
  void ReturnStruct(const char* struct_name, const double* fields, size_t count) override {
    v8::TryCatch try_catch(isolate_);
    v8::Local<v8::Value> ctor_val;
    if (!ctx_->Global()->Get(ctx_, V8Str(isolate_, struct_name)).ToLocal(&ctor_val)) {
      try_catch.ReThrow();
      return;
    }
    if (!ctor_val->IsFunction()) {
      ThrowError("TypeError", std::string("Unknown struct constructor: ") + struct_name);
      return;
    }
    std::vector<v8::Local<v8::Value>> argv;
    argv.reserve(count);
    for (size_t i = 0; i < count; i++) argv.push_back(v8::Number::New(isolate_, fields[i]));
    v8::Local<v8::Object> inst;
    if (!ctor_val.As<v8::Function>()
             ->NewInstance(ctx_, static_cast<int>(argv.size()), argv.data())
             .ToLocal(&inst)) {
      try_catch.ReThrow();
      return;
    }
    info_.GetReturnValue().Set(inst);
  }

  void ThrowTypeError(const std::string& message) override { FailTypeError(message); }
  void ThrowError(const std::string& name, const std::string& message) override {
    isolate_->ThrowException(
        impl_->MakeError(isolate_, ctx_, name, message, v8::Undefined(isolate_)));
  }
  void Warn(const std::string& message) override {
    std::string text = "[Nacre] " + message;
    v8::TryCatch try_catch(isolate_);
    v8::Local<v8::Value> console_val;
    if (ctx_->Global()->Get(ctx_, V8Str(isolate_, "console")).ToLocal(&console_val) &&
        console_val->IsObject()) {
      v8::Local<v8::Value> warn_val;
      if (console_val.As<v8::Object>()
              ->Get(ctx_, V8Str(isolate_, "warn"))
              .ToLocal(&warn_val) &&
          warn_val->IsFunction()) {
        v8::Local<v8::Value> arg = Utf8(isolate_, text);
        if (!warn_val.As<v8::Function>()->Call(ctx_, console_val, 1, &arg).IsEmpty()) {
          return;
        }
        try_catch.Reset();
      }
    }
    if (impl_->host.log) impl_->host.log(LogLevel::Warn, text);
  }

 private:
  JsValue KeepLocal(v8::Local<v8::Value> v) const {
    if (v.IsEmpty()) return {nullptr};
    locals_.push_back(v);
    return {&locals_.back()};
  }

  v8::Local<v8::Value> Unpack(JsValue v) const {
    if (v.opaque == nullptr) return v8::Undefined(isolate_);
    return *static_cast<const v8::Local<v8::Value>*>(v.opaque);
  }

  void FailTypeError(const std::string& message) const {
    isolate_->ThrowException(v8::Exception::TypeError(Utf8(isolate_, message)));
  }

  bool ConvertDouble(v8::Local<v8::Value> val, const char* name, bool allow_infinity,
                     double* out) const {
    v8::Local<v8::Number> num;
    {
      v8::TryCatch try_catch(isolate_);
      if (!val->ToNumber(ctx_).ToLocal(&num)) {
        try_catch.ReThrow();
        return false;
      }
    }
    double d = num->Value();
    if (allow_infinity ? std::isnan(d) : !std::isfinite(d)) {
      FailTypeError(
          std::string(name ? name : "number") + " must be a finite number, got " +
          DescribeJsValue(isolate_, val));
      return false;
    }
    *out = d + 0.0;
    return true;
  }

  bool ConvertString(v8::Local<v8::Value> val, std::string* out) const {
    v8::TryCatch try_catch(isolate_);
    v8::Local<v8::String> str;
    if (!val->ToString(ctx_).ToLocal(&str)) {
      try_catch.ReThrow();
      return false;
    }
    *out = ToUtf8(isolate_, str);
    return true;
  }

  bool ConvertUtf16(v8::Local<v8::Value> val, std::u16string* out) const {
    v8::TryCatch try_catch(isolate_);
    v8::Local<v8::String> str;
    if (!val->ToString(ctx_).ToLocal(&str)) {
      try_catch.ReThrow();
      return false;
    }
    uint32_t len = static_cast<uint32_t>(str->Length());
    out->resize(len);
    if (len > 0) {
      str->WriteV2(isolate_, 0, len, reinterpret_cast<uint16_t*>(out->data()));
    }
    return true;
  }

  bool ConvertStringArray(v8::Local<v8::Value> val, const char* name,
                          std::vector<std::string>* out) const {
    if (val.IsEmpty() || !val->IsArray()) {
      FailTypeError(
          std::string(name ? name : "value") + " needs an array of strings, got " +
          DescribeJsValue(isolate_, val.IsEmpty() ? v8::Undefined(isolate_).As<v8::Value>() : val));
      return false;
    }
    v8::Local<v8::Array> arr = val.As<v8::Array>();
    out->clear();
    out->reserve(arr->Length());
    for (uint32_t i = 0; i < arr->Length(); i++) {
      v8::Local<v8::Value> item;
      {
        v8::TryCatch try_catch(isolate_);
        if (!arr->Get(ctx_, i).ToLocal(&item)) {
          try_catch.ReThrow();
          return false;
        }
      }
      std::string s;
      if (!ConvertString(item, &s)) return false;
      out->push_back(std::move(s));
    }
    return true;
  }

  bool ReadFieldValue(JsValue obj, const char* key, const char* what,
                      v8::Local<v8::Value>* out) const {
    v8::Local<v8::Value> raw = Unpack(obj);
    if (raw.IsEmpty() || !raw->IsObject() || raw->IsNull()) {
      FailTypeError(std::string(what ? what : key) + " needs an object");
      return false;
    }
    v8::TryCatch try_catch(isolate_);
    if (!raw.As<v8::Object>()->Get(ctx_, V8Str(isolate_, key)).ToLocal(out)) {
      try_catch.ReThrow();
      return false;
    }
    return true;
  }

  void OwnOnObject(v8::Local<v8::Object> owner, const char* slot, JsValue child) {
    v8::Local<v8::Map> map = GetOrCreateOwnMapOn(owner);
    if (map.IsEmpty()) return;
    v8::Local<v8::String> k = V8Str(isolate_, slot);
    v8::Local<v8::Value> val = Unpack(child);
    if (val.IsEmpty() || val->IsNullOrUndefined()) {
      map->Delete(ctx_, k).Check();
    } else {
      (void)map->Set(ctx_, k, val);
    }
  }

  v8::Local<v8::Map> GetOwnMap() const { return GetOwnMapOn(info_.This()); }

  v8::Local<v8::Map> GetOwnMapOn(v8::Local<v8::Object> target) const {
    if (target.IsEmpty()) return {};
    if (target->InternalFieldCount() >= kObjSlotCount) {
      v8::Local<v8::Value> slot1 = GetFieldSafe(target, 1);
      if (!slot1->IsMap()) return {};
      return slot1.As<v8::Map>();
    }
    if (impl_->own_map_key.IsEmpty()) return {};
    v8::Local<v8::Value> val;
    if (!target->GetPrivate(ctx_, impl_->own_map_key.Get(isolate_)).ToLocal(&val) ||
        !val->IsMap()) {
      return {};
    }
    return val.As<v8::Map>();
  }

  v8::Local<v8::Map> GetOrCreateOwnMap() { return GetOrCreateOwnMapOn(info_.This()); }

  v8::Local<v8::Map> GetOrCreateOwnMapOn(v8::Local<v8::Object> target) {
    if (target.IsEmpty()) return {};
    if (target->InternalFieldCount() >= kObjSlotCount) {
      v8::Local<v8::Value> slot1 = GetFieldSafe(target, 1);
      if (slot1->IsMap()) return slot1.As<v8::Map>();
      v8::Local<v8::Map> map = v8::Map::New(isolate_);
      target->SetInternalField(1, map);
      return map;
    }
    if (impl_->own_map_key.IsEmpty()) {
      impl_->own_map_key.Reset(isolate_, v8::Private::New(isolate_));
    }
    v8::Local<v8::Private> key = impl_->own_map_key.Get(isolate_);
    v8::Local<v8::Value> existing;
    if (target->GetPrivate(ctx_, key).ToLocal(&existing) && existing->IsMap()) {
      return existing.As<v8::Map>();
    }
    v8::Local<v8::Map> map = v8::Map::New(isolate_);
    (void)target->SetPrivate(ctx_, key, map);
    return map;
  }

  Impl* impl_;
  v8::Isolate* isolate_;
  v8::Local<v8::Context> ctx_;
  const v8::FunctionCallbackInfo<v8::Value>& info_;
  NativeClassEntry* target_cls_;
  bool require_instance_;
  mutable std::deque<v8::Local<v8::Value>> locals_;
};

static bool IsLegacySubclass(Impl* impl, v8::Isolate* isolate, v8::Local<v8::Context> ctx,
                             v8::Local<v8::Value> new_target, v8::Local<v8::Function> stop_ctor) {
  if (impl->legacy_class_mark.IsEmpty() || new_target.IsEmpty() || !new_target->IsObject()) {
    return false;
  }
  v8::Local<v8::Private> mark = impl->legacy_class_mark.Get(isolate);
  v8::Local<v8::Value> cur = new_target;
  while (!cur.IsEmpty() && cur->IsObject()) {
    if (!stop_ctor.IsEmpty() && cur->StrictEquals(stop_ctor)) return false;
    v8::Local<v8::Object> fn_obj = cur.As<v8::Object>();
    v8::Local<v8::Value> flag;
    if (fn_obj->GetPrivate(ctx, mark).ToLocal(&flag) && flag->IsTrue()) return true;
    cur = fn_obj->GetPrototype();
  }
  return false;
}

static void RunNativeCallback(Impl* impl, const char* where, NativeCallImpl& call,
                              NativeMethodFn fn, void* user_data) {
  if (auto guard = impl->host.guard_native_call) {
    struct Ctx {
      NativeMethodFn fn;
      NativeCallImpl* call;
      void* user_data;
    } ctx{fn, &call, user_data};
    std::string err = guard(
        where,
        [](void* raw) {
          auto* c = static_cast<Ctx*>(raw);
          c->fn(*c->call, c->user_data);
        },
        &ctx);
    if (!err.empty()) {
      call.ThrowTypeError(err);
    }
    return;
  }
  fn(call, user_data);
}

static void NativeCtorTrampoline(const v8::FunctionCallbackInfo<v8::Value>& info) {
  v8::Isolate* isolate = info.GetIsolate();
  v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
  auto* binding = static_cast<CallbackBinding*>(
      info.Data().As<v8::External>()->Value(v8::kExternalPointerTypeTagDefault));
  NativeClassEntry* cls = binding->cls;
  if (!info.IsConstructCall()) {
    isolate->ThrowException(v8::Exception::TypeError(V8Str(
        isolate, (std::string("Class constructor ") + cls->def.name +
                  " cannot be invoked without 'new'")
                     .c_str())));
    return;
  }
  if (!EnsureTemplateInstance(
          isolate, cls->tmpl.Get(isolate), kObjSlotCount, info.This())) {
    return;
  }
  if (IsLegacySubclass(binding->impl, isolate, ctx, info.NewTarget(), cls->ctor_fn.Get(isolate))) {
    info.This()->SetAlignedPointerInInternalField(0, nullptr, v8::kEmbedderDataTypeTagDefault);
    info.This()->SetInternalField(1, v8::Undefined(isolate));
    info.This()->SetInternalField(2, v8::Undefined(isolate));
    return;
  }
  if (!cls->def.constructable) {
    std::string msg = std::string("Illegal constructor: ") + cls->def.name;
    if (cls->def.unconstructable_hint && cls->def.unconstructable_hint[0] != '\0') {
      msg += std::string(" ") + cls->def.unconstructable_hint;
    }
    isolate->ThrowException(v8::Exception::TypeError(V8Str(isolate, msg.c_str())));
    return;
  }
  info.This()->SetAlignedPointerInInternalField(0, nullptr, v8::kEmbedderDataTypeTagDefault);
  info.This()->SetInternalField(1, v8::Undefined(isolate));
  info.This()->SetInternalField(2, v8::Undefined(isolate));
  if (cls->def.ctor) {
    NativeCallImpl call(binding->impl, isolate, ctx, info, cls, false);
    RunNativeCallback(binding->impl, binding->where.c_str(), call, cls->def.ctor,
                      binding->user_data);
  }
}

static void NativeMemberTrampoline(const v8::FunctionCallbackInfo<v8::Value>& info, bool is_method) {
  v8::Isolate* isolate = info.GetIsolate();
  v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
  auto* binding = static_cast<CallbackBinding*>(
      info.Data().As<v8::External>()->Value(v8::kExternalPointerTypeTagDefault));
  auto fn = reinterpret_cast<NativeMethodFn>(binding->fn);
  NativeCallImpl call(binding->impl, isolate, ctx, info, binding->cls,
                      binding->cls != nullptr && is_method);
  RunNativeCallback(binding->impl, binding->where.c_str(), call, fn, binding->user_data);
}

static void NativeInstanceMethodTrampoline(const v8::FunctionCallbackInfo<v8::Value>& info) {
  NativeMemberTrampoline(info, true);
}

static void NativeStaticTrampoline(const v8::FunctionCallbackInfo<v8::Value>& info) {
  NativeMemberTrampoline(info, false);
}
};

void Engine::InitializeV8Once() {
  std::call_once(g_init_once, [] {
    // The prebuilt V8 is a lite mode build, which implies jitless; don't pass --jitless again (it is
    // a read-only flag and setting it crashes)
    // kEnabled turns on the idle task queue: V8 queues work such as incremental GC there and runs it
    // only when the host calls RunIdleTasks. The default is kDisabled, which means no idle GC.
    g_platform = v8::platform::NewDefaultPlatform(
        0, v8::platform::IdleTaskSupport::kEnabled);
    v8::V8::InitializePlatform(g_platform.get());
    v8::V8::Initialize();
  });
}

const char* Engine::V8Version() { return v8::V8::GetVersion(); }

Engine::Engine(EngineHost host) : impl_(std::make_unique<Impl>()) {
  impl_->host = std::move(host);
  impl_->allocator.reset(v8::ArrayBuffer::Allocator::NewDefaultAllocator());

  v8::Isolate::CreateParams params;
  params.array_buffer_allocator = impl_->allocator.get();
  impl_->isolate = v8::Isolate::New(params);
  impl_->isolate->SetData(0, impl_.get());
  impl_->isolate->SetPromiseRejectCallback(&Impl::PromiseRejectCallback);

  v8::Isolate::Scope isolate_scope(impl_->isolate);
  v8::HandleScope handle_scope(impl_->isolate);
  v8::Local<v8::Context> ctx = v8::Context::New(impl_->isolate);
  v8::Context::Scope context_scope(ctx);

  impl_->InstallConsole(ctx);
  impl_->InstallNativeEventAndTarget(ctx);
  impl_->InstallNativeBridge(ctx);
  impl_->context.Reset(impl_->isolate, ctx);
}

Engine::~Engine() {
  // Every Global must be released before the Isolate is destroyed
  impl_->event_sink.Reset();
  impl_->wrapper_factory.Reset();
  impl_->error_factory.Reset();
  impl_->object_event_sink.Reset();
  impl_->block_sink.Reset();
  impl_->event_template.Reset();
  impl_->event_target_template.Reset();
  impl_->subscribe_symbol.Reset();
  impl_->handle_symbol.Reset();
  impl_->legacy_class_mark.Reset();
  impl_->own_map_key.Reset();
  impl_->native_classes.clear();
  impl_->native_callbacks.clear();
  // Each live wrapper carries a HandleKey handed to SetWeak, normally deleted only in the weak
  // callback. Reset() doesn't call weak callbacks, so they are taken back and freed here (this is
  // reached only when the host shuts the runtime down within the same process)
  for (auto& entry : impl_->wrappers) {
    if (!entry.second.IsEmpty() && entry.second.IsWeak()) {
      delete entry.second.ClearWeak<Impl::HandleKey>();
    }
  }
  impl_->wrappers.clear();
  impl_->wrapper_slots.clear();
  for (const auto& entry : impl_->handle_to_ptr) {
    if (impl_->host.release_native) impl_->host.release_native(entry.second);
  }
  impl_->handle_to_ptr.clear();
  impl_->ptr_to_handle.clear();
  impl_->pending_calls.clear();
  impl_->pending_rejections.clear();
  impl_->outstanding_rejections.clear();
  impl_->handled_rejections.clear();
  impl_->timers.clear();
  impl_->builtin_ctx.Reset();
  impl_->context.Reset();
  impl_->isolate->Dispose();
}

void Engine::RegisterClass(NativeClassDef def) {
  if (!def.name || def.name[0] == '\0') return;
  if (impl_->native_classes.count(def.name) > 0) return;
  v8::Isolate* isolate = impl_->isolate;
  v8::Isolate::Scope isolate_scope(isolate);
  v8::HandleScope handle_scope(isolate);
  v8::Local<v8::Context> ctx = impl_->context.Get(isolate);
  v8::Context::Scope context_scope(ctx);

  auto entry = std::make_unique<Impl::NativeClassEntry>();
  entry->def = std::move(def);
  Impl::NativeClassEntry* raw_entry = entry.get();

  std::string cls_name = raw_entry->def.name ? raw_entry->def.name : "";
  impl_->callback_bindings.push_back(
      {impl_.get(), raw_entry, reinterpret_cast<void*>(raw_entry->def.ctor),
       raw_entry->def.ctor_data, cls_name});
  v8::Local<v8::External> ctor_data = v8::External::New(
      isolate, &impl_->callback_bindings.back(), v8::kExternalPointerTypeTagDefault);

  v8::Local<v8::FunctionTemplate> tmpl =
      v8::FunctionTemplate::New(isolate, Impl::NativeCtorTrampoline, ctor_data);
  tmpl->SetClassName(V8Str(isolate, raw_entry->def.name));
  tmpl->InstanceTemplate()->SetInternalFieldCount(Impl::kObjSlotCount);

  v8::Local<v8::Function> parent_ctor;
  if (raw_entry->def.super_name && raw_entry->def.super_name[0] != '\0') {
    if (std::string(raw_entry->def.super_name) == "EventTarget" &&
        !impl_->event_target_template.IsEmpty()) {
      tmpl->Inherit(impl_->event_target_template.Get(isolate));
      (void)impl_->event_target_template.Get(isolate)->GetFunction(ctx).ToLocal(&parent_ctor);
    } else {
      auto parent_it = impl_->native_classes.find(raw_entry->def.super_name);
      if (parent_it != impl_->native_classes.end()) {
        tmpl->Inherit(parent_it->second->tmpl.Get(isolate));
        parent_ctor = parent_it->second->ctor_fn.Get(isolate);
      }
    }
  }

  v8::Local<v8::ObjectTemplate> proto_tmpl = tmpl->PrototypeTemplate();
  auto make_tmpl = [&](void* fn_ptr, void* user_data, v8::FunctionCallback cb,
                       const char* member_name) {
    impl_->callback_bindings.push_back(
        {impl_.get(), raw_entry, fn_ptr, user_data, cls_name + "." + member_name});
    return v8::FunctionTemplate::New(
        isolate, cb,
        v8::External::New(isolate, &impl_->callback_bindings.back(),
                          v8::kExternalPointerTypeTagDefault));
  };

  for (const NativePropertyDef& p : raw_entry->def.properties) {
    if (!p.name) continue;
    v8::Local<v8::FunctionTemplate> gt =
        p.getter ? make_tmpl(reinterpret_cast<void*>(p.getter), p.user_data,
                             Impl::NativeInstanceMethodTrampoline, p.name)
                 : v8::Local<v8::FunctionTemplate>();
    v8::Local<v8::FunctionTemplate> st =
        p.setter ? make_tmpl(reinterpret_cast<void*>(p.setter), p.user_data,
                             Impl::NativeInstanceMethodTrampoline, p.name)
                 : v8::Local<v8::FunctionTemplate>();
    proto_tmpl->SetAccessorProperty(V8Str(isolate, p.name), gt, st, v8::DontEnum);
  }
  for (const NativeMethodDef& m : raw_entry->def.methods) {
    if (!m.name || !m.fn) continue;
    proto_tmpl->Set(
        V8Str(isolate, m.name),
        make_tmpl(reinterpret_cast<void*>(m.fn), m.user_data, Impl::NativeInstanceMethodTrampoline,
                  m.name),
        v8::DontEnum);
  }
  for (const NativePropertyDef& sp : raw_entry->def.static_properties) {
    if (!sp.name) continue;
    v8::Local<v8::FunctionTemplate> gt =
        sp.getter ? make_tmpl(reinterpret_cast<void*>(sp.getter), sp.user_data,
                              Impl::NativeStaticTrampoline, sp.name)
                  : v8::Local<v8::FunctionTemplate>();
    v8::Local<v8::FunctionTemplate> st =
        sp.setter ? make_tmpl(reinterpret_cast<void*>(sp.setter), sp.user_data,
                              Impl::NativeStaticTrampoline, sp.name)
                  : v8::Local<v8::FunctionTemplate>();
    tmpl->SetAccessorProperty(V8Str(isolate, sp.name), gt, st, v8::DontEnum);
  }
  for (const NativeMethodDef& sm : raw_entry->def.static_methods) {
    if (!sm.name || !sm.fn) continue;
    tmpl->Set(V8Str(isolate, sm.name),
              make_tmpl(reinterpret_cast<void*>(sm.fn), sm.user_data, Impl::NativeStaticTrampoline,
                        sm.name),
              v8::DontEnum);
  }

  raw_entry->tmpl.Reset(isolate, tmpl);
  v8::Local<v8::Function> ctor_fn = tmpl->GetFunction(ctx).ToLocalChecked();
  if (!parent_ctor.IsEmpty()) {
    (void)ctor_fn->SetPrototype(ctx, parent_ctor);
  }
  raw_entry->ctor_fn.Reset(isolate, ctor_fn);
  ctx->Global()
      ->DefineOwnProperty(ctx, V8Str(isolate, raw_entry->def.name), ctor_fn, v8::DontEnum)
      .Check();
  impl_->native_classes[raw_entry->def.name] = std::move(entry);
}

void Engine::ExtendClass(const char* class_name,
                         std::vector<NativePropertyDef> properties,
                         std::vector<NativeMethodDef> methods,
                         std::vector<NativePropertyDef> static_properties,
                         std::vector<NativeMethodDef> static_methods) {
  if (!class_name) return;
  auto it = impl_->native_classes.find(class_name);
  if (it == impl_->native_classes.end()) return;

  v8::Isolate* isolate = impl_->isolate;
  v8::Isolate::Scope isolate_scope(isolate);
  v8::HandleScope handle_scope(isolate);
  v8::Local<v8::Context> ctx = impl_->context.Get(isolate);
  v8::Context::Scope context_scope(ctx);

  Impl::NativeClassEntry* raw_entry = it->second.get();
  v8::Local<v8::FunctionTemplate> tmpl = raw_entry->tmpl.Get(isolate);
  v8::Local<v8::Function> ctor_fn = tmpl->GetFunction(ctx).ToLocalChecked();
  v8::Local<v8::Value> proto_val;
  if (!ctor_fn->Get(ctx, V8Str(isolate, "prototype")).ToLocal(&proto_val) ||
      !proto_val->IsObject()) {
    return;
  }
  v8::Local<v8::Object> proto = proto_val.As<v8::Object>();

  std::string cls_name(class_name);
  auto make_fn = [&](void* fn_ptr, void* user_data, v8::FunctionCallback cb,
                     const char* member_name) {
    impl_->callback_bindings.push_back(
        {impl_.get(), raw_entry, fn_ptr, user_data, cls_name + "." + member_name});
    return v8::Function::New(
               ctx, cb,
               v8::External::New(isolate, &impl_->callback_bindings.back(),
                                 v8::kExternalPointerTypeTagDefault))
        .ToLocalChecked();
  };

  for (const NativePropertyDef& p : properties) {
    if (!p.name) continue;
    v8::Local<v8::Function> gf =
        p.getter ? make_fn(reinterpret_cast<void*>(p.getter), p.user_data,
                           Impl::NativeInstanceMethodTrampoline, p.name)
                 : v8::Local<v8::Function>();
    v8::Local<v8::Function> sf =
        p.setter ? make_fn(reinterpret_cast<void*>(p.setter), p.user_data,
                           Impl::NativeInstanceMethodTrampoline, p.name)
                 : v8::Local<v8::Function>();
    proto->SetAccessorProperty(V8Str(isolate, p.name), gf, sf, v8::DontEnum);
  }
  for (const NativeMethodDef& m : methods) {
    if (!m.name || !m.fn) continue;
    v8::Local<v8::Function> fn =
        make_fn(reinterpret_cast<void*>(m.fn), m.user_data, Impl::NativeInstanceMethodTrampoline,
                m.name);
    proto->DefineOwnProperty(ctx, V8Str(isolate, m.name), fn, v8::DontEnum).Check();
  }
  for (const NativePropertyDef& sp : static_properties) {
    if (!sp.name) continue;
    v8::Local<v8::Function> gf =
        sp.getter ? make_fn(reinterpret_cast<void*>(sp.getter), sp.user_data,
                            Impl::NativeStaticTrampoline, sp.name)
                  : v8::Local<v8::Function>();
    v8::Local<v8::Function> sf =
        sp.setter ? make_fn(reinterpret_cast<void*>(sp.setter), sp.user_data,
                            Impl::NativeStaticTrampoline, sp.name)
                  : v8::Local<v8::Function>();
    ctor_fn->SetAccessorProperty(V8Str(isolate, sp.name), gf, sf, v8::DontEnum);
  }
  for (const NativeMethodDef& sm : static_methods) {
    if (!sm.name || !sm.fn) continue;
    v8::Local<v8::Function> fn =
        make_fn(reinterpret_cast<void*>(sm.fn), sm.user_data, Impl::NativeStaticTrampoline,
                sm.name);
    ctor_fn->DefineOwnProperty(ctx, V8Str(isolate, sm.name), fn, v8::DontEnum).Check();
  }
}

void Engine::CallCallbackJSON(int callback_id, const std::string& args_json) {
  auto it = impl_->native_callbacks.find(callback_id);
  if (it == impl_->native_callbacks.end()) return;

  v8::Isolate* isolate = impl_->isolate;
  v8::Isolate::Scope isolate_scope(isolate);
  v8::HandleScope handle_scope(isolate);
  v8::Local<v8::Context> ctx = impl_->context.Get(isolate);
  v8::Context::Scope context_scope(ctx);

  v8::Local<v8::Function> fn = it->second.fn.Get(isolate);
  if (it->second.once) impl_->native_callbacks.erase(it);

  v8::TryCatch try_catch(isolate);
  std::vector<v8::Local<v8::Value>> argv;
  v8::Local<v8::String> json_text;
  v8::Local<v8::Value> parsed;
  if (NativeText(isolate, args_json.empty() ? "[]" : args_json, &json_text) &&
      v8::JSON::Parse(ctx, json_text).ToLocal(&parsed) && parsed->IsArray()) {
    v8::Local<v8::Array> arr = parsed.As<v8::Array>();
    argv.reserve(arr->Length());
    for (uint32_t i = 0; i < arr->Length(); i++) {
      v8::Local<v8::Value> item;
      if (arr->Get(ctx, i).ToLocal(&item)) argv.push_back(item);
    }
  } else {
    try_catch.Reset();
  }
  if (fn->Call(ctx, ctx->Global(), static_cast<int>(argv.size()), argv.data()).IsEmpty()) {
    impl_->ReportException(ctx, try_catch);
  }
  impl_->ScheduleRejectionFlush();
}

void Engine::ReleaseCallback(int callback_id) { impl_->native_callbacks.erase(callback_id); }

bool Engine::Evaluate(const Script& script) {
  v8::Isolate* isolate = impl_->isolate;
  v8::Isolate::Scope isolate_scope(isolate);
  v8::HandleScope handle_scope(isolate);
  v8::Local<v8::Context> ctx = impl_->context.Get(isolate);
  v8::Context::Scope context_scope(ctx);

  bool ok = false;
  {
    v8::TryCatch try_catch(isolate);
    ok = !impl_->CompileAndRun(ctx, script, try_catch).IsEmpty();
  }

  // The microtask policy is the default kAuto: microtasks have run when Run returns, so
  // rejections can be settled here.
  impl_->ScheduleRejectionFlush();
  return ok;
}

bool Engine::RunBuiltinPart(const Script& script) {
  v8::Isolate* isolate = impl_->isolate;
  v8::Isolate::Scope isolate_scope(isolate);
  v8::HandleScope handle_scope(isolate);
  v8::Local<v8::Context> ctx = impl_->context.Get(isolate);
  v8::Context::Scope context_scope(ctx);

  bool ok = false;
  {
    v8::TryCatch try_catch(isolate);
    v8::Local<v8::Value> fn;
    if (impl_->CompileAndRun(ctx, script, try_catch).ToLocal(&fn)) {
      if (!fn->IsFunction()) {
        if (impl_->host.log) {
          impl_->host.log(LogLevel::Error,
                          script.name + " must be a single function expression");
        }
      } else {
        if (impl_->builtin_ctx.IsEmpty()) {
          impl_->builtin_ctx.Reset(isolate, v8::Object::New(isolate));
        }
        v8::Local<v8::Value> args[] = {impl_->builtin_ctx.Get(isolate)};
        v8::Local<v8::Value> ignored;
        if (!fn.As<v8::Function>()->Call(ctx, v8::Undefined(isolate), 1, args).ToLocal(&ignored)) {
          impl_->ReportException(ctx, try_catch);
        } else {
          ok = true;
        }
      }
    }
  }

  impl_->ScheduleRejectionFlush();
  return ok;
}

void Engine::FinishBuiltinParts() { impl_->builtin_ctx.Reset(); }

void Engine::EmitAppEvent(const std::string& type) {
  v8::Isolate* isolate = impl_->isolate;
  v8::Isolate::Scope isolate_scope(isolate);
  v8::HandleScope handle_scope(isolate);
  if (impl_->event_sink.IsEmpty()) return;  // The built-in script hasn't run yet

  v8::Local<v8::Context> ctx = impl_->context.Get(isolate);
  v8::Context::Scope context_scope(ctx);
  {
    impl_->DispatchToJS(ctx, type.c_str(), v8::Undefined(isolate));
  }
  impl_->ScheduleRejectionFlush();
}

void Engine::EmitAppEventWithObject(const std::string& type, const std::string& key,
                                    const NativeObjectRef& ref) {
  v8::Isolate* isolate = impl_->isolate;
  v8::Isolate::Scope isolate_scope(isolate);
  v8::HandleScope handle_scope(isolate);
  if (impl_->event_sink.IsEmpty()) return;

  v8::Local<v8::Context> ctx = impl_->context.Get(isolate);
  v8::Context::Scope context_scope(ctx);
  v8::Local<v8::Object> wrapper = impl_->WrapNative(ctx, ref);
  v8::Local<v8::Object> payload = v8::Object::New(isolate);
  payload
      ->Set(ctx, V8Str(isolate, key.c_str()),
            wrapper.IsEmpty() ? v8::Local<v8::Value>(v8::Null(isolate)) : wrapper)
      .Check();
  impl_->DispatchToJS(ctx, type.c_str(), payload);
  impl_->ScheduleRejectionFlush();
}

void Engine::EmitObjectEvent(const NativeObjectRef& target, const std::string& type) {
  v8::Isolate* isolate = impl_->isolate;
  v8::Isolate::Scope isolate_scope(isolate);
  v8::HandleScope handle_scope(isolate);
  v8::Local<v8::Context> ctx = impl_->context.Get(isolate);
  v8::Context::Scope context_scope(ctx);

  if (impl_->object_event_sink.IsEmpty()) {
    if (impl_->event_template.IsEmpty() || !impl_->HasWrapper(target.ptr)) {
      return;
    }
    v8::Local<v8::Object> wrapper = impl_->WrapNative(ctx, target);
    if (wrapper.IsEmpty()) return;
    v8::Local<v8::Function> ev_ctor = impl_->event_template.Get(isolate)->GetFunction(ctx).ToLocalChecked();
    v8::Local<v8::Value> ev_args[] = {Utf8(isolate, type)};
    v8::Local<v8::Object> ev;
    if (ev_ctor->NewInstance(ctx, 1, ev_args).ToLocal(&ev)) {
      impl_->DispatchNativeEvent(ctx, wrapper, ev);
    }
    impl_->ScheduleRejectionFlush();
    return;
  }

  const bool rebuilt = !impl_->HasWrapper(target.ptr);
  v8::Local<v8::Object> wrapper = impl_->WrapNative(ctx, target);
  if (wrapper.IsEmpty()) return;
  {
    v8::TryCatch try_catch(isolate);
    // The positions of the four arguments are fixed: wrapper, event name, payload (undefined if
    // none), and whether the wrapper was newly created for this dispatch
    v8::Local<v8::Value> argv[] = {wrapper, Utf8(isolate, type),
                                   v8::Undefined(isolate),
                                   v8::Boolean::New(isolate, rebuilt)};
    if (impl_->object_event_sink.Get(isolate)
            ->Call(ctx, ctx->Global(), 4, argv)
            .IsEmpty()) {
      impl_->ReportException(ctx, try_catch);
    }
  }
  impl_->ScheduleRejectionFlush();
}
void Engine::EmitObjectEventWith(const NativeObjectRef& target,
                                 const std::string& type,
                                 const NativeObjectRef& payload,
                                 const std::string& event_class) {
  v8::Isolate* isolate = impl_->isolate;
  v8::Isolate::Scope isolate_scope(isolate);
  v8::HandleScope handle_scope(isolate);
  if (impl_->object_event_sink.IsEmpty()) return;

  v8::Local<v8::Context> ctx = impl_->context.Get(isolate);
  v8::Context::Scope context_scope(ctx);
  const bool rebuilt = !impl_->HasWrapper(target.ptr);
  v8::Local<v8::Object> wrapper = impl_->WrapNative(ctx, target);
  if (wrapper.IsEmpty()) return;
  {
    v8::TryCatch try_catch(isolate);
    v8::Local<v8::Object> extra = impl_->WrapNative(ctx, payload);
    // Seventh argument: which class the event object is built with (see Engine.h). There is no
    // fifth or sixth on this path
    v8::Local<v8::Value> argv[] = {
        wrapper, Utf8(isolate, type),
        extra.IsEmpty() ? v8::Local<v8::Value>(v8::Undefined(isolate))
                        : v8::Local<v8::Value>(extra),
        v8::Boolean::New(isolate, rebuilt), v8::Boolean::New(isolate, false),
        v8::Undefined(isolate), impl_->EventClassArg(isolate, event_class)};
    if (impl_->object_event_sink.Get(isolate)
            ->Call(ctx, ctx->Global(), 7, argv)
            .IsEmpty()) {
      impl_->ReportException(ctx, try_catch);
    }
  }
  impl_->ScheduleRejectionFlush();
}

bool Engine::IsInJS() const { return impl_->isolate->InContext(); }

void Engine::CallBlock(int block_id, const std::string& args_json) {
  v8::Isolate* isolate = impl_->isolate;
  v8::Isolate::Scope isolate_scope(isolate);
  v8::HandleScope handle_scope(isolate);
  if (impl_->block_sink.IsEmpty()) return;
  v8::Local<v8::Context> ctx = impl_->context.Get(isolate);
  v8::Context::Scope context_scope(ctx);
  {
    v8::TryCatch try_catch(isolate);
    v8::Local<v8::Value> argv[] = {v8::Integer::New(isolate, block_id),
                                   Utf8(isolate, args_json)};
    if (impl_->block_sink.Get(isolate)->Call(ctx, ctx->Global(), 2, argv).IsEmpty()) {
      // Reaching here means the built-in script's entry point itself threw; that code catches
      // exceptions thrown by listeners
      impl_->ReportException(ctx, try_catch);
    }
  }
  impl_->ScheduleRejectionFlush();
}

bool Engine::EmitObjectEventWithJSON(const NativeObjectRef& target,
                                     const std::string& type,
                                     const std::string& json, bool cancelable,
                                     const std::string& event_class) {
  v8::Isolate* isolate = impl_->isolate;
  v8::Isolate::Scope isolate_scope(isolate);
  v8::HandleScope handle_scope(isolate);
  if (impl_->object_event_sink.IsEmpty()) return false;
  // If any step goes wrong (the wrapper can't be created, the sink throws), it counts as "not
  // canceled": the default action happens as usual, the same as with no listeners
  bool prevented = false;

  v8::Local<v8::Context> ctx = impl_->context.Get(isolate);
  v8::Context::Scope context_scope(ctx);
  const bool rebuilt = !impl_->HasWrapper(target.ptr);
  v8::Local<v8::Object> wrapper = impl_->WrapNative(ctx, target);
  if (wrapper.IsEmpty()) return false;
  {
    v8::TryCatch try_catch(isolate);
    // If it can't be parsed, treat it as no payload. Same handling as SettleJSON: better one field
    // short than a whole event dispatch failing
    v8::Local<v8::Value> extra;
    v8::Local<v8::String> payload;
    if (!NativeText(isolate, json, &payload) || !v8::JSON::Parse(ctx, payload).ToLocal(&extra)) {
      try_catch.Reset();
      extra = v8::Undefined(isolate);
    }
    // Fifth argument: whether this dispatch is cancelable (the kind where native code waits for an
    // answer on the spot)
    // Seventh argument: which class the event object is built with
    v8::Local<v8::Value> argv[] = {wrapper, Utf8(isolate, type), extra,
                                   v8::Boolean::New(isolate, rebuilt),
                                   v8::Boolean::New(isolate, cancelable),
                                   v8::Undefined(isolate),
                                   impl_->EventClassArg(isolate, event_class)};
    v8::Local<v8::Value> result;
    if (impl_->object_event_sink.Get(isolate)
            ->Call(ctx, ctx->Global(), 7, argv)
            .ToLocal(&result)) {
      // The sink returns true when a listener canceled the default action
      prevented = result->IsTrue();
    } else {
      impl_->ReportException(ctx, try_catch);
    }
  }
  impl_->ScheduleRejectionFlush();
  return prevented;
}

std::string Engine::EmitObjectEventForAnswer(const NativeObjectRef& target,
                                             const std::string& type, const std::string& json,
                                             const std::string& answer_field,
                                             const std::string& event_class) {
  v8::Isolate* isolate = impl_->isolate;
  v8::Isolate::Scope isolate_scope(isolate);
  v8::HandleScope handle_scope(isolate);
  if (impl_->object_event_sink.IsEmpty()) return "";
  std::string answer;

  v8::Local<v8::Context> ctx = impl_->context.Get(isolate);
  v8::Context::Scope context_scope(ctx);
  const bool rebuilt = !impl_->HasWrapper(target.ptr);
  v8::Local<v8::Object> wrapper = impl_->WrapNative(ctx, target);
  if (wrapper.IsEmpty()) return "";
  {
    v8::TryCatch try_catch(isolate);
    v8::Local<v8::Value> extra;
    v8::Local<v8::String> payload;
    if (!NativeText(isolate, json, &payload) || !v8::JSON::Parse(ctx, payload).ToLocal(&extra)) {
      try_catch.Reset();
      extra = v8::Undefined(isolate);
    }
    // Sixth argument: the name of the field to hand back. When the sink sees it, it makes this field
    // writable and, after dispatch, returns its value (plain data JSON can represent) instead of
    // "canceled or not"
    v8::Local<v8::Value> argv[] = {wrapper, Utf8(isolate, type), extra,
                                   v8::Boolean::New(isolate, rebuilt),
                                   v8::Boolean::New(isolate, false),
                                   Utf8(isolate, answer_field),
                                   impl_->EventClassArg(isolate, event_class)};
    v8::Local<v8::Value> result;
    if (impl_->object_event_sink.Get(isolate)->Call(ctx, ctx->Global(), 7, argv).ToLocal(&result)) {
      v8::Local<v8::String> text;
      if (!result->IsUndefined() && !result->IsNull() &&
          v8::JSON::Stringify(ctx, result).ToLocal(&text)) {
        v8::String::Utf8Value utf8(isolate, text);
        if (*utf8 != nullptr) answer.assign(*utf8, utf8.length());
      }
      try_catch.Reset();
    } else {
      impl_->ReportException(ctx, try_catch);
    }
  }
  impl_->ScheduleRejectionFlush();
  return answer;
}

void Engine::SettleBool(int call_id, bool value) {
  v8::Isolate* isolate = impl_->isolate;
  v8::Isolate::Scope isolate_scope(isolate);
  v8::HandleScope handle_scope(isolate);

  auto it = impl_->pending_calls.find(call_id);
  if (it == impl_->pending_calls.end()) return;
  v8::Local<v8::Promise::Resolver> resolver = it->second.Get(isolate);
  impl_->pending_calls.erase(it);

  v8::Local<v8::Context> ctx = impl_->context.Get(isolate);
  v8::Context::Scope context_scope(ctx);
  {
    v8::TryCatch try_catch(isolate);
    if (resolver->Resolve(ctx, v8::Boolean::New(isolate, value)).IsNothing()) {
      try_catch.Reset();
    }
  }
  // This is not on any JS call stack and kAuto doesn't drain microtasks automatically, so run them
  // once explicitly; otherwise code after await would not continue until the next time JS runs
  isolate->PerformMicrotaskCheckpoint();
  impl_->ScheduleRejectionFlush();
}

// ---------------------------------------------------------------------------
// Settling async calls
// ---------------------------------------------------------------------------

// The four Settle functions start the same way: enter the isolate, enter the context, take the resolver.
#define NACRE_SETTLE_PROLOGUE(call_id)                       \
  v8::Isolate* isolate = impl_->isolate;                     \
  v8::Isolate::Scope isolate_scope(isolate);                 \
  v8::HandleScope handle_scope(isolate);                     \
  v8::Local<v8::Context> ctx = impl_->context.Get(isolate);  \
  v8::Context::Scope context_scope(ctx);                     \
  v8::Local<v8::Promise::Resolver> resolver = impl_->TakePending(call_id)

void Engine::SettleJSON(int call_id, const std::string& json) {
  NACRE_SETTLE_PROLOGUE(call_id);
  if (resolver.IsEmpty()) return;
  v8::TryCatch try_catch(isolate);
  v8::Local<v8::String> text;
  if (!NativeText(isolate, json, &text)) {
    // Too long to build: reject, with RangeError as in TextDecoder
    v8::Local<v8::Value> error = impl_->MakeError(isolate, ctx, "RangeError", kTextTooLong,
                                                  v8::Undefined(isolate));
    if (resolver->Reject(ctx, error).IsNothing()) try_catch.Reset();
    impl_->AfterSettle();
    return;
  }
  v8::Local<v8::Value> value;
  if (!v8::JSON::Parse(ctx, text).ToLocal(&value)) {
    try_catch.Reset();
    value = v8::Undefined(isolate);
  }
  if (resolver->Resolve(ctx, value).IsNothing()) try_catch.Reset();
  impl_->AfterSettle();
}

void Engine::SettleObject(int call_id, const NativeObjectRef& ref) {
  NACRE_SETTLE_PROLOGUE(call_id);
  if (resolver.IsEmpty()) return;
  v8::TryCatch try_catch(isolate);
  v8::Local<v8::Object> wrapper = impl_->WrapNative(ctx, ref);
  v8::Local<v8::Value> value =
      wrapper.IsEmpty() ? v8::Local<v8::Value>(v8::Null(isolate)) : wrapper;
  if (resolver->Resolve(ctx, value).IsNothing()) try_catch.Reset();
  impl_->AfterSettle();
}

void Engine::SettleBytes(int call_id, void* data, size_t byte_length,
                         void (*deleter)(void*, size_t, void*), void* deleter_info) {
  NACRE_SETTLE_PROLOGUE(call_id);
  if (resolver.IsEmpty()) {
    // Nobody is waiting any more (for example the request was cancelled), but the memory still has
    // to be returned
    if (deleter) deleter(data, byte_length, deleter_info);
    return;
  }
  v8::TryCatch try_catch(isolate);
  // Zero copy: V8 takes over this memory and calls the deleter when GC collects the ArrayBuffer.
  // So once the caller hands over ownership, it must not touch this memory again.
  std::unique_ptr<v8::BackingStore> store =
      v8::ArrayBuffer::NewBackingStore(data, byte_length, deleter, deleter_info);
  v8::Local<v8::ArrayBuffer> buffer = v8::ArrayBuffer::New(isolate, std::move(store));
  if (resolver->Resolve(ctx, buffer).IsNothing()) try_catch.Reset();
  impl_->AfterSettle();
}

void Engine::RejectCall(int call_id, const std::string& name,
                        const std::string& message, const std::string& detail_json) {
  NACRE_SETTLE_PROLOGUE(call_id);
  if (resolver.IsEmpty()) return;
  v8::TryCatch try_catch(isolate);
  // Which class is built is decided by the built-in script's factory (05-dom-exception.js):
  // TypeError, DOMException, or the platform's error. The raw values from the system (domain /
  // code) are passed along: the upper layer gets a usable category (err.name), and the lower
  // layer keeps the facts (err.cause or the error itself)
  v8::Local<v8::Value> detail = v8::Undefined(isolate);
  v8::Local<v8::String> detail_text;
  if (!detail_json.empty() && (!NativeText(isolate, detail_json, &detail_text) ||
                               !v8::JSON::Parse(ctx, detail_text).ToLocal(&detail))) {
    try_catch.Reset();
    detail = v8::Undefined(isolate);
  }
  v8::Local<v8::Value> error = impl_->MakeError(isolate, ctx, name, message, detail);
  if (resolver->Reject(ctx, error).IsNothing()) try_catch.Reset();
  impl_->AfterSettle();
}

#undef NACRE_SETTLE_PROLOGUE

// ---------------------------------------------------------------------------
// Timers
// ---------------------------------------------------------------------------

int Engine::Impl::AddTimer(v8::Local<v8::Function> callback, double delay_ms,
                           bool repeats) {
  if (callback.IsEmpty()) return 0;
  const int id = next_timer_id++;
  TimerEntry entry;
  entry.id = id;
  entry.due_ms = NowMs() + std::max(0.0, delay_ms);
  entry.repeats = repeats;
  entry.interval_ms = repeats ? std::max(0.0, delay_ms) : 0.0;
  entry.seq = next_timer_seq++;
  entry.callback.Reset(isolate, callback);
  timers.push_back(std::move(entry));
  std::push_heap(timers.begin(), timers.end(), LaterFirst{});
  ScheduleNextWakeup();
  return id;
}

void Engine::Impl::RemoveTimer(int id) {
  if (id != 0 && id == firing_timer_id) {
    // The one being cancelled is the one running right now; it isn't in the heap, so all we can do is
    // note it and keep it from going back in
    firing_timer_cancelled = true;
    return;
  }
  // Lazy deletion: removing an element from the middle of the heap is O(n), while Resetting the
  // callback is enough to keep it from running, and it also drops the strong reference to the JS
  // function right away, so nothing "stays around for an hour after cancellation".
  // The empty entry stays in the heap and is skipped when popped.
  for (TimerEntry& entry : timers) {
    if (entry.id == id) {
      entry.callback.Reset();
      break;
    }
  }
  ScheduleNextWakeup();
}

void Engine::FireDueTimers() {
  v8::Isolate* isolate = impl_->isolate;
  v8::Isolate::Scope isolate_scope(isolate);
  v8::HandleScope handle_scope(isolate);
  v8::Local<v8::Context> ctx = impl_->context.Get(isolate);
  v8::Context::Scope context_scope(ctx);

  impl_->scheduled_wakeup_at = -1;  // This arrangement has been fulfilled
  impl_->firing_timers = true;

  // Starvation guard: handle only timers that were in the heap "before this round began". Ones
  // newly registered in callbacks have larger seq and wait for the next round; otherwise
  // setTimeout(function f(){setTimeout(f,0)},0) would loop forever within one wakeup and the main
  // thread would never get back to the run loop.
  const uint64_t limit = impl_->next_timer_seq;
  const double budget_end = Impl::NowMs() + kTimerBudgetMs;

  while (!impl_->timers.empty()) {
    const Impl::TimerEntry& top = impl_->timers.front();
    if (top.callback.IsEmpty()) {  // Cancelled
      std::pop_heap(impl_->timers.begin(), impl_->timers.end(), Impl::LaterFirst{});
      impl_->timers.pop_back();
      continue;
    }
    if (top.due_ms > Impl::NowMs()) break;  // Not due yet
    if (top.seq >= limit) break;            // Added in this round

    std::pop_heap(impl_->timers.begin(), impl_->timers.end(), Impl::LaterFirst{});
    Impl::TimerEntry entry = std::move(impl_->timers.back());
    impl_->timers.pop_back();

    const double started = Impl::NowMs();
    impl_->firing_timer_id = entry.id;
    impl_->firing_timer_cancelled = false;
    {
      v8::TryCatch try_catch(isolate);
      v8::Local<v8::Function> fn = entry.callback.Get(isolate);
      if (fn->Call(ctx, ctx->Global(), 0, nullptr).IsEmpty()) {
        impl_->ReportException(ctx, try_catch);
      }
    }
    // Run a microtask checkpoint after every task, as the HTML spec and Chromium do.
    // Batching them up would make await continuations one step late.
    isolate->PerformMicrotaskCheckpoint();
    impl_->firing_timer_id = 0;

    const double cost = Impl::NowMs() - started;
    if (cost > kLongTaskMs && impl_->host.log) {
      char buf[128];
      std::snprintf(buf, sizeof(buf),
                    "Timer callback blocked the main thread for %.0f ms; this frame will drop", cost);
      impl_->host.log(LogLevel::Warn, buf);
    }

    if (entry.repeats && !impl_->firing_timer_cancelled) {
      // setInterval: advance on the original cadence without accumulating drift; if it falls too far
      // behind, restart the timing rather than firing catch-up bursts (a dozen calls in a row after the
      // main thread was stuck is meaningless).
      //
      // With an interval of 0 it is due again immediately, but below it gets a new seq, and this round
      // handles only those from "before this round began" (limit above), so it always waits for the
      // next round, returning to the main queue in between. It is the same path as
      // setTimeout(function f(){ setTimeout(f, 0) }, 0): the UI refreshes as usual and touches and
      // system events arrive as usual (both measured); the cost is that the main thread keeps spinning.
      // **No minimum interval is set.**
      entry.due_ms += entry.interval_ms;
      const double now = Impl::NowMs();
      if (entry.due_ms <= now) entry.due_ms = now + entry.interval_ms;
      entry.seq = impl_->next_timer_seq++;
      impl_->timers.push_back(std::move(entry));
      std::push_heap(impl_->timers.begin(), impl_->timers.end(), Impl::LaterFirst{});
    }

    // When the budget is used up, yield the main thread: the run loop has to go around once to commit
    // the CA transaction (rendering), respond to touches and run incremental GC. The remaining due
    // timers wait for the next round.
    if (Impl::NowMs() >= budget_end) break;
  }

  impl_->firing_timers = false;
  impl_->ScheduleNextWakeup();
  impl_->ScheduleRejectionFlush();
}

void Engine::RunIdleTasks(double idle_time_in_seconds) {
  v8::Isolate::Scope isolate_scope(impl_->isolate);
  v8::platform::RunIdleTasks(g_platform.get(), impl_->isolate, idle_time_in_seconds);
}

void Engine::NotifyMemoryPressure() {
  v8::Isolate::Scope isolate_scope(impl_->isolate);
  impl_->isolate->MemoryPressureNotification(v8::MemoryPressureLevel::kCritical);
}

void Engine::PumpMessageLoop() {
  v8::Isolate::Scope isolate_scope(impl_->isolate);
  while (v8::platform::PumpMessageLoop(g_platform.get(), impl_->isolate)) {
  }
  impl_->ScheduleRejectionFlush();
}

}  // namespace nacre
