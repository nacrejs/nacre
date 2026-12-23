#include "Engine.h"
#include "NativeBinding.h"

#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

namespace {

int g_failures = 0;

void Check(bool cond, const char* name, const char* file, int line) {
  if (!cond) {
    std::fprintf(stderr, "FAIL [%s:%d]: %s\n", file, line, name);
    g_failures++;
  }
}

#define EXPECT(cond, name) Check(static_cast<bool>(cond), (name), __FILE__, __LINE__)

struct TestNativeObject {
  int magic = 0x4E4143;
  std::string kind;
  int ref_count = 1;
  bool bool_val = false;
  double num_val = 0.0;
  int64_t int_val = 0;
  std::string str_val;
  TestNativeObject* child = nullptr;
  std::vector<TestNativeObject*> children;
  double pt_x = 10.0;
  double pt_y = 20.0;
};

struct TestTracker {
  std::unordered_set<TestNativeObject*> live;
  std::vector<std::string> logs;
  std::vector<std::string> subscriptions;
  int next_callback_id = -1;
  TestNativeObject* last_ptr = nullptr;
};

TestNativeObject* MakeNative(TestTracker* tracker, const std::string& kind) {
  auto* obj = new TestNativeObject();
  obj->kind = kind;
  tracker->live.insert(obj);
  return obj;
}

void RetainNative(void* ptr) {
  if (!ptr) return;
  auto* obj = static_cast<TestNativeObject*>(ptr);
  obj->ref_count++;
}

void ReleaseNative(TestTracker* tracker, void* ptr) {
  if (!ptr) return;
  auto* obj = static_cast<TestNativeObject*>(ptr);
  if (--obj->ref_count <= 0) {
    tracker->live.erase(obj);
    delete obj;
  }
}

TestNativeObject* RequireSelf(nacre::NativeCall& call, const char* what) {
  void* ptr = call.SelfPtr();
  if (!ptr) {
    call.ThrowTypeError(std::string("Illegal invocation: ") + what);
    return nullptr;
  }
  return static_cast<TestNativeObject*>(ptr);
}

// ---- Widget (constructible base inheriting EventTarget) ----
void WidgetCtor(nacre::NativeCall& call, void* data) {
  auto* tracker = static_cast<TestTracker*>(data);
  std::string label = "default";
  if (call.ArgCount() > 0 && !call.IsNullOrUndefined(0)) {
    if (!call.AsString(0, &label)) return;
  }
  auto* obj = MakeNative(tracker, "Widget");
  obj->str_val = label;
  tracker->last_ptr = obj;
  call.BindSelf({obj, "Widget"});
  // Native ownership starts at 1 in MakeNative; BindSelf calls retain_native -> ref_count 2.
  // Drop creation ref so only Engine wrapper owns it.
  ReleaseNative(tracker, obj);
}

void WidgetGetBool(nacre::NativeCall& call, void*) {
  auto* self = RequireSelf(call, "boolVal");
  if (self) call.ReturnBool(self->bool_val);
}
void WidgetSetBool(nacre::NativeCall& call, void*) {
  auto* self = RequireSelf(call, "boolVal");
  if (!self) return;
  bool v = false;
  if (!call.AsBool(0, &v)) return;
  self->bool_val = v;
}

void WidgetGetNum(nacre::NativeCall& call, void*) {
  auto* self = RequireSelf(call, "numVal");
  if (self) call.ReturnNumber(self->num_val);
}
void WidgetSetNum(nacre::NativeCall& call, void*) {
  auto* self = RequireSelf(call, "numVal");
  if (!self) return;
  double v = 0;
  if (!call.AsDouble(0, "numVal", &v)) return;
  self->num_val = v;
}

void WidgetGetInt(nacre::NativeCall& call, void*) {
  auto* self = RequireSelf(call, "intVal");
  if (self) call.ReturnInt(self->int_val);
}
void WidgetSetInt(nacre::NativeCall& call, void*) {
  auto* self = RequireSelf(call, "intVal");
  if (!self) return;
  int64_t v = 0;
  if (!call.AsInt64(0, "intVal", &v)) return;
  self->int_val = v;
}

void WidgetGetStr(nacre::NativeCall& call, void*) {
  auto* self = RequireSelf(call, "strVal");
  if (self) call.ReturnString(self->str_val);
}
void WidgetSetStr(nacre::NativeCall& call, void*) {
  auto* self = RequireSelf(call, "strVal");
  if (!self) return;
  bool is_null = false;
  std::string v;
  if (!call.AsStringOrNull(0, &is_null, &v)) return;
  self->str_val = is_null ? "" : v;
}

void WidgetGetChild(nacre::NativeCall& call, void*) {
  auto* self = RequireSelf(call, "child");
  if (!self) return;
  if (!self->child) {
    call.ReturnNull();
    return;
  }
  call.ReturnNative({self->child, self->child->kind});
}
void WidgetSetChild(nacre::NativeCall& call, void*) {
  auto* self = RequireSelf(call, "child");
  if (!self) return;
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "Widget", true, "child", &ptr)) return;
  self->child = static_cast<TestNativeObject*>(ptr);
  call.Own("child", call.Arg(0));
}

void WidgetGetPoint(nacre::NativeCall& call, void*) {
  auto* self = RequireSelf(call, "point");
  if (!self) return;
  double fields[2] = {self->pt_x, self->pt_y};
  call.ReturnStruct("CGPoint", fields, 2);
}
void WidgetSetPoint(nacre::NativeCall& call, void*) {
  auto* self = RequireSelf(call, "point");
  if (!self) return;
  double x = 0, y = 0;
  if (!call.ReadDoubleField(call.Arg(0), "x", "point.x", &x)) return;
  if (!call.ReadDoubleField(call.Arg(0), "y", "point.y", &y)) return;
  self->pt_x = x;
  self->pt_y = y;
}

void WidgetGetOwnedRet(nacre::NativeCall& call, void*) {
  auto* self = RequireSelf(call, "ownedRet");
  if (!self) return;
  if (!self->child) {
    call.ReturnOwnedNative("ownedRetSlot", {nullptr, "Widget"});
    return;
  }
  call.ReturnOwnedNative("ownedRetSlot", {self->child, self->child->kind});
}

void WidgetAddOwnedChild(nacre::NativeCall& call, void*) {
  auto* self = RequireSelf(call, "addOwnedChild");
  if (!self) return;
  void* ptr = nullptr;
  if (!call.AsNative(0, "Widget", false, &ptr)) return;
  auto* child = static_cast<TestNativeObject*>(ptr);
  self->children.push_back(child);
  call.OwnOne("children", call.Arg(0));
  call.ReturnUndefined();
}

void WidgetRemoveOwnedChild(nacre::NativeCall& call, void*) {
  auto* self = RequireSelf(call, "removeOwnedChild");
  if (!self) return;
  void* ptr = nullptr;
  if (!call.AsNative(0, "Widget", false, &ptr)) return;
  call.Disown("children", call.Arg(0));
  call.ReturnUndefined();
}

void WidgetSetOwnedList(nacre::NativeCall& call, void*) {
  auto* self = RequireSelf(call, "setOwnedList");
  if (!self) return;
  std::vector<nacre::JsValue> items;
  if (call.ArgCount() > 0 && !call.IsNullOrUndefined(0)) {
    void* ptr = nullptr;
    if (!call.AsNative(0, "Widget", false, &ptr)) return;
    items.push_back(call.Arg(0));
    self->children = {static_cast<TestNativeObject*>(ptr)};
  } else {
    self->children.clear();
  }
  call.OwnAll("list", items);
  call.ReturnUndefined();
}

void WidgetOwnedChildren(nacre::NativeCall& call, void*) {
  auto* self = RequireSelf(call, "ownedChildren");
  if (!self) return;
  std::vector<nacre::NativeObjectRef> refs;
  for (auto* c : self->children) refs.push_back({c, c->kind});
  call.ReturnNativeArray(refs);
}

void WidgetCheckOwnedSlot(nacre::NativeCall& call, void*) {
  auto* self = RequireSelf(call, "hasOwnedSlot");
  if (!self) return;
  nacre::JsValue v = call.OwnedValue("child");
  call.ReturnBool(v.opaque != nullptr);
}

void WidgetReadOptions(nacre::NativeCall& call, void*) {
  auto* self = RequireSelf(call, "readOptions");
  if (!self) return;
  bool has_anim = call.HasField(0, "animated");
  bool anim = false;
  if (!call.ReadBoolField(call.Arg(0), "animated", false, &anim)) return;
  nacre::JsValue scale = call.Field(call.Arg(0), "scale");
  double scale_num = 1.0;
  if (scale.opaque != nullptr) {
    if (!call.ReadDoubleField(call.Arg(0), "scale", "scale", &scale_num)) return;
  }
  std::string label = "-";
  if (call.HasField(0, "label")) {
    if (!call.ReadStringField(call.Arg(0), "label", &label)) return;
  }
  std::string states_joined = "-";
  if (call.HasField(0, "states")) {
    std::vector<std::string> states;
    if (!call.ReadStringArrayField(call.Arg(0), "states", "states", &states)) return;
    states_joined.clear();
    for (size_t i = 0; i < states.size(); i++) {
      if (i > 0) states_joined += "+";
      states_joined += states[i];
    }
  }
  call.ReturnString(std::string(has_anim ? "1:" : "0:") + (anim ? "true:" : "false:") +
                    std::to_string(static_cast<int>(scale_num)) + ":" + label + ":" +
                    states_joined);
}

void WidgetAcceptWidgets(nacre::NativeCall& call, void*) {
  std::vector<void*> ptrs;
  if (!call.AsNativeArray(0, "Widget", "acceptWidgets", &ptrs)) return;
  call.ReturnInt(static_cast<int64_t>(ptrs.size()));
}

void WidgetSpawnChildWithBackEdge(nacre::NativeCall& call, void* data) {
  auto* self = RequireSelf(call, "spawnChild");
  if (!self) return;
  auto* tracker = static_cast<TestTracker*>(data);
  auto* child = new TestNativeObject();
  child->kind = "spawned";
  if (tracker) tracker->live.insert(child);
  nacre::JsValue wrapped = call.WrapObject({child, "Widget"});
  ReleaseNative(tracker, child);
  call.OwnOn(wrapped, "creator", call.Self());
  call.ReturnValue(wrapped);
}

void WidgetArrayWithNulls(nacre::NativeCall& call, void*) {
  auto* self = RequireSelf(call, "arrayWithNulls");
  if (!self) return;
  call.ReturnNativeArray({{nullptr, "Widget"}, {self, self->kind}, {nullptr, "Widget"}});
}

void WidgetEchoJson(nacre::NativeCall& call, void*) {
  std::string json;
  if (!call.AsJson(0, &json)) return;
  call.ReturnJson(json);
}

void WidgetEchoDate(nacre::NativeCall& call, void*) {
  bool is_null = false;
  double ms = 0.0;
  if (!call.AsDateMs(0, "echoDate", true, &is_null, &ms)) return;
  if (is_null) { call.ReturnNull(); return; }
  call.ReturnDateMs(ms);
}

void WidgetEchoTags(nacre::NativeCall& call, void*) {
  std::vector<std::string> tags;
  if (!call.AsStringArray(0, "tags", &tags)) return;
  call.ReturnStringArray(tags);
}

void WidgetErrorsAndWarn(nacre::NativeCall& call, void*) {
  std::string kind;
  if (!call.AsString(0, &kind)) return;
  if (kind == "type") {
    call.ThrowTypeError("bad type");
  } else if (kind == "range") {
    call.ThrowError("RangeError", "out of range");
  } else if (kind == "warn") {
    call.Warn("ignored value");
    call.ReturnUndefined();
  }
}

void WidgetRegisterCallback(nacre::NativeCall& call, void* data) {
  auto* tracker = static_cast<TestTracker*>(data);
  bool once = false;
  if (call.ArgCount() > 1 && !call.AsBool(1, &once)) return;
  int id = 0;
  if (!call.AsCallback(0, once, &id)) return;
  tracker->next_callback_id = id;
  call.ReturnInt(id);
}

void WidgetStaticCreate(nacre::NativeCall& call, void* data) {
  auto* tracker = static_cast<TestTracker*>(data);
  auto* obj = MakeNative(tracker, "Widget");
  call.ReturnNative({obj, "Widget"});
  ReleaseNative(tracker, obj);
}

void WidgetStaticVerGet(nacre::NativeCall& call, void*) { call.ReturnInt(18); }

// ---- Button (inherits Widget) ----
void ButtonCtor(nacre::NativeCall& call, void* data) {
  auto* tracker = static_cast<TestTracker*>(data);
  auto* obj = MakeNative(tracker, "Button");
  call.BindSelf({obj, "Button"});
  ReleaseNative(tracker, obj);
}
void ButtonGetTitle(nacre::NativeCall& call, void*) {
  auto* self = RequireSelf(call, "title");
  if (self) call.ReturnString(self->str_val);
}
void ButtonSetTitle(nacre::NativeCall& call, void*) {
  auto* self = RequireSelf(call, "title");
  if (!self) return;
  std::string s;
  if (!call.AsString(0, &s)) return;
  self->str_val = s;
}

// ---- SealedItem (constructable = false) ----
void SealedGetTag(nacre::NativeCall& call, void*) {
  auto* self = RequireSelf(call, "tag");
  if (self) call.ReturnString(self->str_val);
}
void SealedMake(nacre::NativeCall& call, void* data) {
  auto* tracker = static_cast<TestTracker*>(data);
  auto* obj = MakeNative(tracker, "SealedItem");
  obj->str_val = "sealed-ok";
  call.ReturnNative({obj, "SealedItem"});
  ReleaseNative(tracker, obj);
}

// ---- Extension on Widget ----
void WidgetExtPing(nacre::NativeCall& call, void*) {
  auto* self = RequireSelf(call, "extPing");
  if (self) call.ReturnString("pong:" + self->str_val);
}
void WidgetExtGetReadonly(nacre::NativeCall& call, void*) {
  auto* self = RequireSelf(call, "extReadonly");
  if (self) call.ReturnInt(77);
}
void WidgetExtStaticGet(nacre::NativeCall& call, void*) { call.ReturnString("ext-static"); }
void WidgetExtStaticCall(nacre::NativeCall& call, void*) { call.ReturnInt(99); }

}  // namespace

int main() {
  nacre::Engine::InitializeV8Once();
  TestTracker tracker;

  nacre::EngineHost host;
  host.log = [&tracker](nacre::LogLevel lvl, const std::string& msg) {
    tracker.logs.push_back(msg);
    if (lvl == nacre::LogLevel::Error) std::fprintf(stderr, "LOG[ERR]: %s\n", msg.c_str());
  };
  host.retain_native = RetainNative;
  host.release_native = [&tracker](void* ptr) { ReleaseNative(&tracker, ptr); };
  host.set_event_subscription = [&tracker](void* ptr, const std::string& type, bool on,
                                           std::string* error) {
    if (type == "bad_event") {
      *error = "unknown event type: bad_event";
      return;
    }
    auto* obj = static_cast<TestNativeObject*>(ptr);
    tracker.subscriptions.push_back(obj->kind + ":" + type + ":" + (on ? "1" : "0"));
  };
  host.construct_native = [&tracker](const std::string& cls_name, const std::string&,
                                     const std::vector<void*>&, std::string*) {
    return nacre::NativeObjectRef{MakeNative(&tracker, cls_name), cls_name};
  };

  nacre::Engine engine(std::move(host));

  // Register classes before running JS (with some members omitted as @available false).
  engine.RegisterClass({
      .name = "Widget",
      .super_name = "EventTarget",
      .constructable = true,
      .ctor = WidgetCtor,
      .ctor_data = &tracker,
      .properties = {
          {"boolVal", WidgetGetBool, WidgetSetBool, nullptr},
          {"numVal", WidgetGetNum, WidgetSetNum, nullptr},
          {"intVal", WidgetGetInt, WidgetSetInt, nullptr},
          {"strVal", WidgetGetStr, WidgetSetStr, nullptr},
          {"child", WidgetGetChild, WidgetSetChild, nullptr},
          {"point", WidgetGetPoint, WidgetSetPoint, nullptr},
      },
      .methods = {
          {"addOwnedChild", WidgetAddOwnedChild, nullptr},
          {"getOwnedRet", WidgetGetOwnedRet, nullptr},
          {"removeOwnedChild", WidgetRemoveOwnedChild, nullptr},
          {"setOwnedList", WidgetSetOwnedList, nullptr},
          {"ownedChildren", WidgetOwnedChildren, nullptr},
          {"hasOwnedSlot", WidgetCheckOwnedSlot, nullptr},
          {"readOptions", WidgetReadOptions, nullptr},
          {"acceptWidgets", WidgetAcceptWidgets, nullptr},
          {"spawnChild", WidgetSpawnChildWithBackEdge, &tracker},
          {"echoJson", WidgetEchoJson, nullptr},
          {"echoDate", WidgetEchoDate, nullptr},
          {"echoTags", WidgetEchoTags, nullptr},
          {"failOrWarn", WidgetErrorsAndWarn, nullptr},
          {"registerCb", WidgetRegisterCallback, &tracker},
      },
      .static_properties = {
          {"minOS", WidgetStaticVerGet, nullptr, nullptr},
      },
      .static_methods = {
          {"create", WidgetStaticCreate, &tracker},
      },
  });

  engine.RegisterClass({
      .name = "Button",
      .super_name = "Widget",
      .constructable = true,
      .ctor = ButtonCtor,
      .ctor_data = &tracker,
      .properties = {
          {"title", ButtonGetTitle, ButtonSetTitle, nullptr},
      },
  });

  engine.RegisterClass({
      .name = "SealedItem",
      .super_name = "EventTarget",
      .constructable = false,
      .unconstructable_hint = "use SealedItem.make()",
      .properties = {
          {"tag", SealedGetTag, nullptr, nullptr},
      },
      .static_methods = {
          {"make", SealedMake, &tracker},
      },
  });

  engine.ExtendClass(
      "Widget",
      {{"extReadonly", WidgetExtGetReadonly, nullptr, nullptr}},
      {{"extPing", WidgetExtPing, nullptr}},
      {{"extStatic", WidgetExtStaticGet, nullptr, nullptr}},
      {{"extStaticCall", WidgetExtStaticCall, nullptr}});

  // Helper struct class in JS (like 02-struct.js).
  EXPECT(engine.Evaluate({"setup.js", R"JS(
    'use strict';
    globalThis.CGPoint = class CGPoint {
      constructor(x, y) { this.x = x; this.y = y; }
    };
  )JS"}), "setup CGPoint");

  // 1. Native Event and EventTarget availability & basic contract.
  EXPECT(engine.Evaluate({"t1_events.js", R"JS(
    'use strict';
    if (typeof Event !== 'function') throw new Error('Event missing');
    if (typeof EventTarget !== 'function') throw new Error('EventTarget missing');
    if (typeof FutureGlass !== 'undefined') throw new Error('Unregistered class must be undefined');

    const ev = new Event('tap', { cancelable: true });
    if (ev.type !== 'tap' || ev.cancelable !== true || ev.defaultPrevented !== false) {
      throw new Error('Event fields mismatch');
    }
    ev.preventDefault();
    if (ev.defaultPrevented !== true) throw new Error('preventDefault failed');

    let threwZero = false;
    try { new Event(); } catch (e) { threwZero = e instanceof TypeError; }
    if (!threwZero) throw new Error('new Event() should throw TypeError');

    const et = new EventTarget();
    let seen = [];
    const fn1 = (e) => {
      seen.push('fn1:' + e.target.constructor.name + ':' + (e.currentTarget === et));
      e.stopImmediatePropagation();
    };
    const fn2 = () => seen.push('fn2');
    et.addEventListener('ping', fn1);
    et.addEventListener('ping', fn1);  // duplicate ignored
    et.addEventListener('ping', fn2);
    et.dispatchEvent(new Event('ping'));
    if (seen.join(',') !== 'fn1:EventTarget:true') {
      throw new Error('dispatch mismatch: ' + seen.join(','));
    }

    // once listener
    let onceCount = 0;
    et.addEventListener('once', () => { onceCount++; }, { once: true });
    et.dispatchEvent(new Event('once'));
    et.dispatchEvent(new Event('once'));
    if (onceCount !== 1) throw new Error('once listener ran ' + onceCount);

    // Object.create(EventTarget.prototype) -> Illegal invocation
    let illegal = false;
    try { Object.create(EventTarget.prototype).addEventListener('a', () => {}); }
    catch (e) { illegal = e instanceof TypeError && e.message.includes('Illegal invocation'); }
    if (!illegal) throw new Error('Object.create(EventTarget) must throw Illegal invocation');

    // eventListenerTypes / hasEventListener helpers & isPlatformObject on Event/EventTarget
    if (__nacre_native.isPlatformObject(ev) !== true || __nacre_native.isPlatformObject(et) !== true) {
      throw new Error('isPlatformObject must be true for Event and EventTarget');
    }
    const lt = new EventTarget();
    const ltFn = () => {};
    if (__nacre_native.eventListenerTypes(lt).length !== 0 ||
        __nacre_native.hasEventListener(lt, 'tap') !== false) {
      throw new Error('fresh EventTarget should report no listeners');
    }
    lt.addEventListener('tap', ltFn);
    lt.addEventListener('press', ltFn);
    if (__nacre_native.hasEventListener(lt, 'tap') !== true ||
        __nacre_native.eventListenerTypes(lt).join(',') !== 'tap,press') {
      throw new Error('eventListenerTypes mismatch: ' + __nacre_native.eventListenerTypes(lt));
    }
    lt.removeEventListener('tap', ltFn);
    if (__nacre_native.hasEventListener(lt, 'tap') !== false ||
        __nacre_native.eventListenerTypes(lt).join(',') !== 'press') {
      throw new Error('eventListenerTypes after remove mismatch');
    }
    if (__nacre_native.eventListenerTypes({}).length !== 0 ||
        __nacre_native.hasEventListener({}, 'tap') !== false) {
      throw new Error('non-EventTarget should safely report empty listeners');
    }
  )JS"}), "Event & EventTarget tests");

  // 2. Class inheritance, @available -> undefined, properties, methods, conversions, errors.
  EXPECT(engine.Evaluate({"t2_classes.js", R"JS(
    'use strict';
    const w = new Widget('hello');
    if (!(w instanceof Widget) || !(w instanceof EventTarget)) throw new Error('Widget proto');
    if (w.futureProp !== undefined || ('futureProp' in w)) throw new Error('omitted prop');
    if (w.futureMethod !== undefined) throw new Error('omitted method');
    if (Widget.minOS !== 18 || Widget.extStatic !== 'ext-static' || Widget.extStaticCall() !== 99) {
      throw new Error('static members failed');
    }
    if (w.extReadonly !== 77 || w.extPing() !== 'pong:hello') throw new Error('ExtendClass failed');

    // Web IDL conversions
    w.boolVal = 'yes';
    w.numVal = '0.5';
    w.intVal = 42.9;
    w.strVal = 123;
    if (w.boolVal !== true || w.numVal !== 0.5 || w.intVal !== 42 || w.strVal !== '123') {
      throw new Error('conversion readback failed');
    }
    w.strVal = null;
    if (w.strVal !== '') throw new Error('nullable string failed');

    let badNum = false;
    try { w.numVal = NaN; } catch (e) { badNum = e instanceof TypeError; }
    if (!badNum) throw new Error('NaN must throw TypeError');

    // Options reading ({ animated: undefined } -> HasField false)
    if (w.readOptions({ animated: undefined }) !== '0:false:1:-:-') throw new Error('options1');
    if (w.readOptions({ animated: true, scale: 3, label: 'bold', states: ['normal', 'disabled'] }) !==
        '1:true:3:bold:normal+disabled') {
      throw new Error('options2');
    }
    let badStates = false;
    try { w.readOptions({ states: 'normal' }); } catch (e) { badStates = e instanceof TypeError; }
    if (!badStates) throw new Error('ReadStringArrayField non-array must throw');

    // AsNativeArray and WrapObject/OwnOn/Self/ReturnValue
    if (w.acceptWidgets([w]) !== 1) throw new Error('acceptWidgets failed');
    let badList = false;
    try { w.acceptWidgets([w, {}]); } catch (e) {
      badList = e instanceof TypeError && e.message === 'acceptWidgets needs a list of Widget';
    }
    if (!badList) throw new Error('AsNativeArray element mismatch');
    const spawned = w.spawnChild();
    if (!(spawned instanceof Widget) || spawned.strVal !== '') throw new Error('spawnChild');

    // AsStringArray / ReturnStringArray
    const echoed = w.echoTags(['alpha', 'beta']);
    if (!Array.isArray(echoed) || echoed.join(',') !== 'alpha,beta') {
      throw new Error('echoTags failed');
    }
    const coerced = w.echoTags(['ok', 42]);
    if (!Array.isArray(coerced) || coerced.join(',') !== 'ok,42') {
      throw new Error('echoTags coercion failed');
    }
    let badTagsType = false;
    try { w.echoTags('not-an-array'); } catch (e) { badTagsType = e instanceof TypeError; }
    if (!badTagsType) throw new Error('echoTags non-array must throw TypeError');
    let badTagElem = false;
    try { w.echoTags(['ok', Symbol('x')]); } catch (e) { badTagElem = e instanceof TypeError; }
    if (!badTagElem) throw new Error('echoTags Symbol element must throw TypeError');

    // AsJson / ReturnJson
    const jsonObj = w.echoJson({ a: 1, b: [true, 'x', null] });
    if (jsonObj.a !== 1 || jsonObj.b.length !== 3 || jsonObj.b[1] !== 'x') {
      throw new Error('echoJson object round-trip failed');
    }
    let badJson = false;
    try { w.echoJson(undefined); } catch (e) { badJson = e instanceof TypeError; }
    if (!badJson) throw new Error('echoJson undefined must throw TypeError');

    // AsDateMs / ReturnDateMs
    const dt = new Date(1700000000000);
    const echoedDt = w.echoDate(dt);
    if (!(echoedDt instanceof Date) || echoedDt.getTime() !== 1700000000000) {
      throw new Error('echoDate round-trip failed');
    }
    if (w.echoDate(null) !== null) throw new Error('echoDate null failed');
    let badDt = false;
    try { w.echoDate(new Date(NaN)); } catch (e) { badDt = e instanceof TypeError; }
    if (!badDt) throw new Error('echoDate invalid Date must throw TypeError');

    // Struct round-trip
    const pt = w.point;
    if (!(pt instanceof CGPoint) || pt.x !== 10 || pt.y !== 20) throw new Error('Read struct');
    w.point = { x: 33, y: 44 };
    if (w.point.x !== 33 || w.point.y !== 44) throw new Error('Write struct literal');

    // Errors & warnings
    let rangeErr = false;
    try { w.failOrWarn('range'); } catch (e) { rangeErr = e instanceof RangeError; }
    if (!rangeErr) throw new Error('RangeError expected');
    w.failOrWarn('warn');

    // Native subclassing & unconstructable SealedItem
    class MyButton extends Button {
      #n = 7;
      getN() { return this.#n; }
    }
    const mb = new MyButton();
    mb.title = 'tap';
    if (!(mb instanceof MyButton) || !(mb instanceof Button) || !(mb instanceof Widget)) {
      throw new Error('MyButton inheritance');
    }
    if (mb.getN() !== 7 || mb.title !== 'tap') throw new Error('MyButton state');

    let sealedNew = false;
    try { new SealedItem(); } catch (e) { sealedNew = e instanceof TypeError; }
    if (!sealedNew) throw new Error('new SealedItem must throw');

    class SubSealed extends SealedItem {}
    let subSealedNew = false;
    try { new SubSealed(); } catch (e) { subSealedNew = e instanceof TypeError; }
    if (!subSealedNew) throw new Error('new SubSealed must throw');

    const sealed = SealedItem.make();
    if (!(sealed instanceof SealedItem) || sealed.tag !== 'sealed-ok') {
      throw new Error('SealedItem.make failed');
    }

    // Wrong native class / non-object in AsNativeSetter
    const assertSetterErr = (fn, expectedMsg) => {
      let msg = '';
      try { fn(); } catch (e) {
        if (!(e instanceof TypeError)) throw new Error('Expected TypeError, got ' + e);
        msg = e.message;
      }
      if (msg !== expectedMsg) {
        throw new Error('Expected "' + expectedMsg + '", got "' + msg + '"');
      }
    };
    assertSetterErr(() => { w.child = 'bad'; }, 'Widget.child needs a Widget or null, got "bad"');
    assertSetterErr(() => { w.child = 5; }, 'Widget.child needs a Widget or null, got 5');
    assertSetterErr(() => { w.child = sealed; }, 'Widget.child needs a Widget or null, got SealedItem');
    assertSetterErr(() => { mb.child = 'bad'; }, 'MyButton.child needs a Widget or null, got "bad"');
    w.child = mb;
    if (w.child !== mb || !w.hasOwnedSlot()) throw new Error('WrapNative/Own identity failed');
    if (w.getOwnedRet() !== mb) throw new Error('ReturnOwnedNative failed');
    w.setOwnedList(mb);
    if (w.ownedChildren().length !== 1 || w.ownedChildren()[0] !== mb) {
      throw new Error('OwnAll failed');
    }
    w.setOwnedList(null);
    if (w.ownedChildren().length !== 0) throw new Error('OwnAll clear failed');
  )JS"}), "Class registration, conversions & subclassing tests");

  // 3. Subscriptions (0->1 / 1->0) and native event dispatch resilience against overrides.
  EXPECT(engine.Evaluate({"t3_sub.js", R"JS(
    'use strict';
    globalThis.__subTarget = new Widget('sub');
    globalThis.__subFn = () => { globalThis.__subFired = (globalThis.__subFired || 0) + 1; };
    const fnExtra = () => {};
    __subTarget.addEventListener('click', __subFn);
    __subTarget.addEventListener('click', fnExtra);
    __subTarget.dispatchEvent = () => { throw new Error('should not be called'); };

    let badSub = false;
    try { __subTarget.addEventListener('bad_event', () => {}); }
    catch (e) { badSub = e instanceof TypeError; }
    if (!badSub) throw new Error('bad_event should throw and not register');

    __subTarget.removeEventListener('click', fnExtra);
    globalThis.__subTargetKeep = __subTarget;
  )JS"}), "Subscription setup");

  EXPECT(tracker.subscriptions.size() == 1 && tracker.subscriptions[0] == "Widget:click:1",
         "0->1 calls set_event_subscription");

  EXPECT(engine.Evaluate({"t3_unsub.js", R"JS(
    'use strict';
    __subTarget.removeEventListener('click', __subFn);
    if (__subTarget.dispatchEvent !== undefined) {
      // overridden property stays overridden; native EmitObjectEvent below still uses real dispatch
    }
  )JS"}), "1->0 unsubscribe");
  EXPECT(tracker.subscriptions.size() == 2 && tracker.subscriptions[1] == "Widget:click:0",
         "1->0 calls set_event_subscription");

  // Re-subscribe and verify native EmitObjectEvent works via native EventTarget even when .dispatchEvent is spoofed.
  EXPECT(engine.Evaluate({"t3_emit.js", R"JS(
    'use strict';
    __subTarget.addEventListener('click', __subFn);
    if (__nacre_native.isPlatformObject(__subTarget) !== true) {
      throw new Error('isPlatformObject(Widget) should be true');
    }
    if (__nacre_native.isPlatformObject({}) !== false) {
      throw new Error('isPlatformObject({}) should be false');
    }
  )JS"}), "Re-subscribe for native emit");
  // Note: __subTarget was created most recently, so tracker.last_ptr points to it.
  engine.EmitObjectEvent({tracker.last_ptr, "Widget"}, "click");
  EXPECT(engine.Evaluate({"t3_emit_check.js", R"JS(
    if (globalThis.__subFired !== 1) throw new Error('EmitObjectEvent expected 1, got ' + globalThis.__subFired);
  )JS"}), "EmitObjectEvent bypassed spoofed dispatchEvent");

  // 4. Callbacks (once + ReleaseCallback).
  EXPECT(engine.Evaluate({"t4_cb.js", R"JS(
    'use strict';
    (() => {
      const w = new Widget('cb');
      globalThis.__cbHits = 0;
      w.registerCb((a, b) => { globalThis.__cbHits += a + b; }, true);
    })();
  )JS"}), "Register once callback");
  EXPECT(tracker.next_callback_id > 0, "AsCallback returned id");
  engine.CallCallbackJSON(tracker.next_callback_id, "[3, 4]");
  engine.CallCallbackJSON(tracker.next_callback_id, "[10, 10]");
  EXPECT(engine.Evaluate({"t4_cb_repeat.js", R"JS(
    'use strict';
    (() => {
      const w = new Widget('cb2');
      w.registerCb((a) => { globalThis.__cbHits += a; }, false);
    })();
  )JS"}), "Register repeating callback");
  int repeat_id = tracker.next_callback_id;
  engine.CallCallbackJSON(repeat_id, "[5]");
  engine.ReleaseCallback(repeat_id);
  engine.CallCallbackJSON(repeat_id, "[100]");
  EXPECT(engine.Evaluate({"t4_cb_check.js", R"JS(
    if (globalThis.__cbHits !== 12) throw new Error('expected 12, got ' + globalThis.__cbHits);
  )JS"}), "Callbacks fired expected number of times");

  // 5. Ownership edges & GC preservation vs unowned + Disown collection.
  EXPECT(engine.Evaluate({"t5_gc.js", R"JS(
    'use strict';
    globalThis.__gcHost = new Widget('host');
    globalThis.__disownedCheck = 0;
    {
      let owned = new Widget('owned');
      owned.marker = 'kept';
      __gcHost.addOwnedChild(owned);
      owned = null;
      let dis = new Widget('dis');
      dis.marker = 'gone';
      __gcHost.addOwnedChild(dis);
      __gcHost.removeOwnedChild(dis);
      dis = null;
      let ctrl = Widget.create();
      ctrl.marker = 'dropped';
      ctrl = null;
    }
    for (let i = 0; i < 6; i++) new ArrayBuffer(4 * 1024 * 1024);
  )JS"}), "GC pressure");

  // Trigger another round of allocation/GC if needed and verify owned wrapper survived.
  EXPECT(engine.Evaluate({"t5_gc_verify.js", R"JS(
    const kids = __gcHost.ownedChildren();
    if (kids[0].marker !== 'kept') {
      throw new Error('Owned child lost JS expando across GC!');
    }
  )JS"}), "Owned child survived GC");

  EXPECT(tracker.logs.size() >= 1, "Warn logged a message");

  // 6. Legacy JS subclassing a C++ NativeClass (gradual migration interop).
  EXPECT(engine.Evaluate({"t6_interop.js", R"JS(
    'use strict';
    if (typeof __nacre_native.handleOf !== 'function') {
      throw new Error('__nacre_native.handleOf missing');
    }
    if (typeof __nacre_native.markLegacyClass !== 'function') {
      throw new Error('__nacre_native.markLegacyClass missing');
    }

    // Legacy constructible subclass extending C++ Widget must skip Widget's own ctor
    // until BindWrapper/construct binds the subclass pointer, and share handleOf + SlotOf.
    class LegacyLabel extends Widget {
      constructor() {
        super();
        const h = __nacre_native.construct('LegacyLabel', [], [], this);
        Object.defineProperty(this, Symbol.for('legacyHandle'), { value: h });
      }
    }
    __nacre_native.markLegacyClass(LegacyLabel);
    const lbl = new LegacyLabel();
    const lblHandle = __nacre_native.handleOf(lbl);
    if (!Number.isInteger(lblHandle) || lblHandle <= 0) {
      throw new Error('BindWrapper on LegacyLabel must also populate handleOf + SlotOf');
    }
    lbl.strVal = 'via-cpp-setter';
    if (lbl.strVal !== 'via-cpp-setter') throw new Error('C++ property on LegacyLabel failed');

    // Passing LegacyLabel into C++ Widget method/property (AsNative("Widget")) must succeed
    const host = new Widget('host');
    host.child = lbl;
    if (host.child !== lbl) throw new Error('LegacyLabel passed through C++ property failed');
    const hostHandle = __nacre_native.handleOf(host);
    if (!Number.isInteger(hostHandle) || hostHandle <= 0) {
      throw new Error('handleOf(Widget) must return positive integer handle, got ' + hostHandle);
    }

    // Non-constructable C++ base (SealedItem) can be extended by a marked legacy class!
    class LegacyDerivedFromSealed extends SealedItem {
      constructor() { super(); }
    }
    __nacre_native.markLegacyClass(LegacyDerivedFromSealed);
    const d = new LegacyDerivedFromSealed();
    if (!(d instanceof SealedItem)) throw new Error('LegacyDerivedFromSealed proto broken');

    // Unmarked JS class extending SealedItem must STILL throw!
    class UnmarkedSub extends SealedItem {}
    let unmarkedThrew = false;
    try { new UnmarkedSub(); } catch (e) { unmarkedThrew = e instanceof TypeError; }
    if (!unmarkedThrew) throw new Error('Unmarked JS subclass of SealedItem must still throw');
  )JS"}), "Legacy interop tests");

  // Direct native call guard hook test (mirrors iOS @try/@catch wrapper behavior without ObjC).
  {
    static bool s_should_fail = false;
    static std::vector<std::string> s_guard_wheres;
    s_guard_wheres.clear();

    nacre::EngineHost guarded_host;
    guarded_host.log = [](nacre::LogLevel, const std::string&) {};
    guarded_host.retain_native = RetainNative;
    guarded_host.release_native = [&tracker](void* ptr) { ReleaseNative(&tracker, ptr); };
    guarded_host.guard_native_call = [](const char* where, void (*invoke)(void* ctx),
                                        void* ctx) -> std::string {
      s_guard_wheres.push_back(where ? where : "");
      if (s_should_fail) {
        s_should_fail = false;
        return std::string(where ? where : "native") + " raised NSInvalidArgumentException: boom";
      }
      invoke(ctx);
      return {};
    };

    nacre::Engine guarded_engine(std::move(guarded_host));
    guarded_engine.RegisterClass({
        .name = "GuardedItem",
        .ctor = [](nacre::NativeCall& call, void* ud) {
          if (call.ArgCount() > 0) {
            bool fail = false;
            if (!call.AsBool(0, &fail)) return;
            if (fail) {
              call.ThrowTypeError("manual validation failed");
              return;
            }
          }
          call.BindSelf(nacre::NativeObjectRef{
              MakeNative(static_cast<TestTracker*>(ud), "GuardedItem"), "GuardedItem"});
        },
        .ctor_data = &tracker,
        .properties = {{
            "value",
            [](nacre::NativeCall& call, void*) { call.ReturnInt(42); },
            [](nacre::NativeCall& call, void*) { call.ReturnUndefined(); },
        }},
        .methods = {{
            "ping",
            [](nacre::NativeCall& call, void*) { call.ReturnString("pong"); },
        }},
        .static_methods = {{
            "make",
            [](nacre::NativeCall& call, void*) { call.ReturnInt(7); },
        }},
    });
    guarded_engine.ExtendClass(
        "GuardedItem",
        {},
        {{"extPing", [](nacre::NativeCall& call, void*) { call.ReturnString("ext"); }}},
        {},
        {{"extStatic", [](nacre::NativeCall& call, void*) { call.ReturnInt(9); }}});

    auto toggle_fail = [](nacre::NativeCall& call, void*) {
      s_should_fail = true;
      call.ReturnUndefined();
    };
    guarded_engine.ExtendClass("GuardedItem", {}, {}, {}, {{"armGuardFailure", toggle_fail}});

    EXPECT(guarded_engine.Evaluate({"guard.js", R"JS(
      function assertThrowsGuard(fn, expectedWhere) {
        GuardedItem.armGuardFailure();
        let caught = null;
        try { fn(); } catch (e) { caught = e; }
        if (!(caught instanceof TypeError)) {
          throw new Error('Expected TypeError for ' + expectedWhere + ', got ' + caught);
        }
        if (!caught.message.startsWith(expectedWhere + ' raised NSInvalidArgumentException')) {
          throw new Error('Unexpected guard message for ' + expectedWhere + ': ' + caught.message);
        }
      }

      // 1. Constructor, setter, getter, method, static method, ExtendClass method/static guard
      assertThrowsGuard(() => new GuardedItem(), 'GuardedItem');
      const item = new GuardedItem();
      if (item.value !== 42 || item.ping() !== 'pong' || GuardedItem.make() !== 7 ||
          item.extPing() !== 'ext' || GuardedItem.extStatic() !== 9) {
        throw new Error('Normal pass through guard failed');
      }
      assertThrowsGuard(() => { item.value = 1; }, 'GuardedItem.value');
      assertThrowsGuard(() => item.value, 'GuardedItem.value');
      assertThrowsGuard(() => item.ping(), 'GuardedItem.ping');
      assertThrowsGuard(() => GuardedItem.make(), 'GuardedItem.make');
      assertThrowsGuard(() => item.extPing(), 'GuardedItem.extPing');
      assertThrowsGuard(() => GuardedItem.extStatic(), 'GuardedItem.extStatic');

      // 2. Callback's own ThrowTypeError is preserved when guard returns empty string
      let manual = null;
      try { new GuardedItem(true); } catch (e) { manual = e; }
      if (!(manual instanceof TypeError) || manual.message !== 'manual validation failed') {
        throw new Error('Manual ThrowTypeError altered: ' + manual);
      }
    )JS"}),
           "guard_native_call unit tests");
    EXPECT(!s_guard_wheres.empty(), "guard hook invoked for direct bindings");
  }

  // 8. Core engine hardening: dense native arrays, Reflect.construct guards, EventTarget reentrancy/once-throws,
  //    duplicate RegisterClass safety, and teardown with pending timers + live wrappers.
  {
    TestTracker td_tracker;
    nacre::EngineHost td_host;
    td_host.log = [&td_tracker](nacre::LogLevel lvl, const std::string& msg) {
      td_tracker.logs.push_back(msg);
      if (lvl == nacre::LogLevel::Error) std::fprintf(stderr, "LOG[ERR]: %s\n", msg.c_str());
    };
    td_host.retain_native = RetainNative;
    td_host.release_native = [&td_tracker](void* ptr) { ReleaseNative(&td_tracker, ptr); };
    td_host.set_event_subscription = [&td_tracker](void* ptr, const std::string& type, bool on, std::string* err) {
      if (type == "throw_unsub" && !on) {
        *err = "unsub failed";
        return;
      }
      auto* obj = static_cast<TestNativeObject*>(ptr);
      td_tracker.subscriptions.push_back(obj->kind + ":" + type + ":" + (on ? "1" : "0"));
    };

    {
      nacre::Engine td_engine(std::move(td_host));
      nacre::NativeClassDef def{
          .name = "Widget",
          .super_name = "EventTarget",
          .constructable = true,
          .ctor = WidgetCtor,
          .ctor_data = &td_tracker,
          .methods = {
              {"arrayWithNulls", WidgetArrayWithNulls, nullptr},
          },
      };
      td_engine.RegisterClass(def);
      // Duplicate RegisterClass with the same name must be a safe no-op (no UAF on existing CallbackBinding::cls)
      td_engine.RegisterClass(std::move(def));

      EXPECT(td_engine.Evaluate({"t8_hardening.js", R"JS(
        'use strict';
        const w = new Widget('dense');
        const arr = w.arrayWithNulls();
        if (arr.length !== 1 || arr[0] !== w) {
          throw new Error('ReturnNativeArray produced sparse holes or wrong items: len=' + arr.length);
        }

        // Cross-template Reflect.construct & spoofed receivers must never crash or bypass template checks
        const weirdWidget = Reflect.construct(Widget, [], Object);
        if (weirdWidget instanceof Widget) {
          throw new Error('Reflect.construct with Object should use Object.prototype');
        }
        const weirdEvent = Reflect.construct(Event, ['x'], Widget);
        let crossThrew = false;
        try { weirdEvent.arrayWithNulls(); } catch (e) { crossThrew = e instanceof TypeError; }
        if (!crossThrew) throw new Error('Widget method on Event-backed object must throw TypeError');
        const weirdET = Reflect.construct(Widget, [], Event);
        let crossEvThrew = false;
        try { weirdET.preventDefault(); } catch (e) { crossEvThrew = e instanceof TypeError; }
        if (!crossEvThrew) throw new Error('Event method on Widget-backed object must throw TypeError');

        // Reentrant addEventListener inside [kSubscribe] must keep both listeners
        const subSym = Symbol('sub');
        __nacre_native.setSubscribeSymbol(subSym);
        const reTarget = new EventTarget();
        const seenRe = [];
        const inner = () => seenRe.push('inner');
        const outer = () => seenRe.push('outer');
        let addedRe = false;
        reTarget[subSym] = (type, on) => {
          if (on && type === 're' && !addedRe) {
            addedRe = true;
            reTarget.addEventListener('re', inner);
          }
        };
        reTarget.addEventListener('re', outer);
        reTarget.dispatchEvent(new Event('re'));
        if (seenRe.join(',') !== 'inner,outer') {
          throw new Error('Reentrant subscribe lost listener: ' + seenRe.join(','));
        }

        // once listener unsubscription throwing inside [kSubscribe] must not break dispatch or leak pending exception
        const errTarget = new EventTarget();
        let onceRan = 0;
        let secondRan = 0;
        errTarget[subSym] = (_type, on) => {
          if (!on) throw new Error('boom on unsub');
        };
        errTarget.addEventListener('x', () => { onceRan++; }, { once: true });
        errTarget.addEventListener('x', () => { secondRan++; });
        errTarget.dispatchEvent(new Event('x'));
        // Adding a single once listener whose removal triggers unsub throw must still invoke the listener cleanly
        const singleErr = new EventTarget();
        let singleRan = 0;
        singleErr[subSym] = (_type, on) => {
          if (!on) throw new Error('boom on single unsub');
        };
        singleErr.addEventListener('y', () => { singleRan++; }, { once: true });
        singleErr.dispatchEvent(new Event('y'));
        if (onceRan !== 1 || secondRan !== 1 || singleRan !== 1) {
          throw new Error('once unsub error broke dispatch: ' + [onceRan, secondRan, singleRan]);
        }

        // Register pending timeout & interval before teardown (#40)
        __nacre_native.addTimer(() => {}, 60000, false);
        __nacre_native.addTimer(() => {}, 60000, true);
      )JS"}),
             "Core hardening & teardown pre-check");
    }
    EXPECT(td_tracker.live.empty(), "All retained native objects released on Engine teardown");

    // Re-create a fresh Engine in the same process after teardown with pending timers
    nacre::EngineHost td_host2;
    nacre::Engine td_engine2(std::move(td_host2));
    EXPECT(td_engine2.Evaluate({"t8_second_engine.js", "'use strict'; 1 + 1;"}),
           "Second Engine initializes cleanly after prior teardown");
  }

  if (g_failures > 0) {
    std::fprintf(stderr, "TOTAL FAILURES: %d\n", g_failures);
    return 1;
  }
  std::printf("All NativeBinding tests passed.\n");
  return 0;
}
