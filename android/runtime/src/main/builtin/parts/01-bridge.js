// Bridge: wrappers of native objects, the ownership mirror, the channels across the bridge,
// argument conversion.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx.
//
// Modeled on iOS's 01-bridge.js, keeping only what the first vertical slice uses. The native side
// is NativeBridge.kt in android/runtime: the "pointer" handed to the engine is an id it issues, and
// the same Java object always has the same id, so what arrives here is always the same wrapper.
//
// Views are the exception (see 10-view.js): the view JS holds (the public object) is not bound to
// anything native; only when it is attached to an activity is an internal native stand-in created
// and bound to the native object. When the helpers here meet a public view, they use its stand-in
// if it is attached, and throw InvalidStateError if it is free or detached; a stand-in coming back
// from native is swapped for its public object before being handed out.
(function (ctx) {
  'use strict';

  const { EventTarget, define, dispatchEventOn, kHandle, native } = ctx;

  // A public view carries its state (defined in 10-view.js): free or attached, stand-in, tree,
  // written states
  const kView = Symbol('view');
  // A stand-in points back to its public object
  const kOwner = Symbol('owner');

  const nativeClasses = Object.create(null);
  // Reverse lookup: class → native class name. Used at construction to tell whether the class being
  // new'ed is one of the runtime's own
  const nativeClassNames = new WeakMap();

  function defineNativeClass(name, cls) {
    nativeClasses[name] = cls;
    nativeClassNames.set(cls, name);
    define(globalThis, name, cls);
    return cls;
  }

  // ---- Ownership mirror ----
  //
  // When native A holds B, A's wrapper also holds B's wrapper: a layout holds its children, an
  // activity holds its content view. Things in the UI have no variable referencing them, and their
  // wrappers and the listeners attached to them are not collected either. This table only serves as
  // a GC root and takes no part in any lookup; reads always go to native
  const ownership = new WeakMap();  // owner wrapper -> Map(edge name -> wrapper | array of wrappers)

  function ownSlot(owner) {
    let slot = ownership.get(owner);
    if (!slot) ownership.set(owner, (slot = new Map()));
    return slot;
  }
  // Single-value edge: owner.name holds value
  function own(owner, name, value) {
    if (value == null) {
      const slot = ownership.get(owner);
      if (slot) slot.delete(name);
    } else {
      ownSlot(owner).set(name, value);
    }
    return value;
  }
  // Multi-value edge: remove one
  function disown(owner, name, value) {
    const slot = ownership.get(owner);
    const list = slot === undefined ? undefined : slot.get(name);
    if (!list) return;
    const i = list.indexOf(value);
    if (i >= 0) list.splice(i, 1);
  }
  // Multi-value edge: add one
  function ownOne(owner, name, value) {
    if (value == null) return;
    const slot = ownSlot(owner);
    const list = slot.get(name);
    if (!list) slot.set(name, [value]);
    else if (!list.includes(value)) list.push(value);
  }

  // ---- Argument conversion: per Web IDL ----

  function describeValue(v) {
    if (v === null) return 'null';
    if (typeof v === 'object' || typeof v === 'function') {
      return (v.constructor && v.constructor.name) || typeof v;
    }
    return typeof v === 'string' ? JSON.stringify(v) : String(v);
  }
  // Non-nullable string: null and undefined give the empty string, anything else String()
  function toText(v) {
    return v == null ? '' : String(v);
  }
  // Nullable string: null and undefined give null, anything else String()
  function toTextOrNull(v) {
    return v == null ? null : String(v);
  }
  // Integer: Number(), then truncated toward zero; not a finite number throws TypeError
  function toInteger(v, where) {
    const n = Number(v);
    if (!Number.isFinite(n)) {
      throw new TypeError(where + ': expected a finite number, got ' + describeValue(v));
    }
    return Math.trunc(n);
  }
  // "a View", "an Activity": the class name with its article, by the first letter (no bound class
  // name starts with a "you" sound, like Uri)
  function aClassName(Cls) {
    const name = nativeClassNames.get(Cls);
    return (/^[AEIOU]/.test(name) ? 'an ' : 'a ') + name;
  }
  // Must be an instance of a given native class (a free public view counts too)
  function requireInstance(v, Cls, where) {
    if (!(v instanceof Cls) || (v[kHandle] === undefined && v[kView] === undefined)) {
      throw new TypeError(where + ': expected ' + aClassName(Cls) + ', got ' + describeValue(v));
    }
    return v;
  }

  // ---- Across the bridge ----

  // A member that needs the native object is called on a free (or detached) view
  function notAttached(what) {
    return new ctx.DOMException("Failed to execute '" + what + "': the view is not attached to an activity",
                                'InvalidStateError');
  }

  // Handle used across the bridge. For an attached public view it is its stand-in's; for a free one
  // it throws InvalidStateError. "No native object": created bypassing the constructor
  // (Object.create(X.prototype)), reported as Illegal invocation, same as Chrome
  function handleOf(obj, what) {
    if (obj != null && obj[kHandle] !== undefined) return obj[kHandle];
    const view = obj == null ? undefined : obj[kView];
    if (view !== undefined) {
      if (view.activity === null) throw notAttached(what);
      return view.standIn[kHandle];
    }
    throw new TypeError(what + ': Illegal invocation');
  }
  function requireNative(obj, what) {
    handleOf(obj, what);
  }

  // Object arguments become handles. An attached public view gives its stand-in; otherwise null
  // (native rejects it as the wrong type)
  function splitArgs(args) {
    const values = [];
    const handles = [];
    for (const a of args) {
      const view = a == null ? undefined : a[kView];
      if (view !== undefined) {
        values.push(null);
        handles.push(view.activity !== null ? view.standIn[kHandle] : 0);
        continue;
      }
      const isObject = a != null && a[kHandle] !== undefined;
      values.push(isObject ? null : a);
      handles.push(isObject ? a[kHandle] : 0);
    }
    return { values, handles };
  }

  // When native hands back a stand-in, swap it for its public object
  function publicOf(v) {
    return v != null && v[kOwner] !== undefined ? v[kOwner] : v;
  }

  function nativeGet(obj, name) {
    return JSON.parse(native.getProp(handleOf(obj, name), name));
  }
  // When a write cannot go through, native throws itself. An enum property written with an
  // unrecognized value: native does not throw, it hands back the message, the value is unchanged,
  // and it is logged as a warning (same as iOS)
  function nativeSet(obj, name, value) {
    const warning = native.setProp(handleOf(obj, name), name, value);
    if (warning !== undefined) console.warn('[Nacre] ' + warning + ', ignored');
  }
  function nativeCall(obj, name, args) {
    const handle = handleOf(obj, name);
    const { values, handles } = splitArgs(args);
    return JSON.parse(native.call(handle, name, values, handles));
  }
  // Methods that return a Promise: native resolves it after finishing the work in the background
  function nativeCallAsync(obj, name, args) {
    const handle = handleOf(obj, name);
    const { values, handles } = splitArgs(args);
    return native.callAsync(handle, name, values, handles);
  }
  function nativeCallObject(obj, name, args) {
    const handle = handleOf(obj, name);
    const { values, handles } = splitArgs(args);
    const result = native.callObj(handle, name, values, handles);
    return result === undefined ? null : publicOf(result);
  }
  // Class methods whose return value is not a native object (used by core's Intl; the class name
  // NacreIntl is just an address on the bridge)
  function nativeClassCallValue(className, name, args) {
    const { values, handles } = splitArgs(args);
    return JSON.parse(native.classCallValue(className, name, values, handles));
  }
  // Class methods that return a native object (Typeface.create). null stays null
  function nativeClassCallObject(className, name, args) {
    const { values, handles } = splitArgs(args);
    const result = native.classCall(className, name, values, handles);
    return result === undefined ? null : publicOf(result);
  }
  // Class-level object properties: no instance, located by class name
  function nativeClassObject(className, name) {
    const result = native.classObjProp(className, name);
    return result === undefined ? null : publicOf(result);
  }
  // Tell native when listeners for an event type go from none to some and from some to none. This
  // only notifies; it does not affect object lifetimes. While a public view has no stand-in yet, it
  // is only recorded in JS (the listener is in its table anyway), and 10-view.js subscribes when
  // the stand-in is created on attach; once it has a stand-in (attached, or detached) the
  // subscription goes on the stand-in
  function subscribeNative(target, type, on) {
    const view = target == null ? undefined : target[kView];
    if (view !== undefined) {
      if (view.standIn !== null) native.subscribe(view.standIn[kHandle], type, on);
      return;
    }
    if (target == null || target[kHandle] === undefined) throw new TypeError('addEventListener: Illegal invocation');
    native.subscribe(target[kHandle], type, on);
  }

  // ---- Enum names ----
  //
  // The mapping between names and values lives only in native; native hands the names over once at
  // startup, so an invalid name is checked in JS on the spot, even while the view is free. The
  // wording matches Enums.kt
  const enumTables = JSON.parse(native.classCallValue('@bridge', 'enumNames', [], []));
  // convert returns this for an invalid write in a property position: the warning has been logged
  // and the value is unchanged
  const IGNORE = Symbol('ignore');

  function enumNames(table) {
    const names = enumTables[table];
    if (names === undefined) throw new Error('internal: no enum table named ' + table);
    return names;
  }
  function enumMessage(table, what, name) {
    return what + ' has no value ' + JSON.stringify(name) + '; expected one of: ' + enumNames(table).join(' / ');
  }
  // Property position: String() first; a recognized name is returned; an unrecognized one logs a
  // warning and returns IGNORE
  function enumProperty(table, v, what) {
    const name = String(v);
    if (enumNames(table).includes(name)) return name;
    console.warn('[Nacre] ' + enumMessage(table, what, name) + ', ignored');
    return IGNORE;
  }
  // Method arguments and constructor arguments: an unrecognized one throws TypeError
  function enumArgument(table, v, what) {
    const name = String(v);
    if (enumNames(table).includes(name)) return name;
    throw new TypeError(enumMessage(table, what, name));
  }

  // ---- Construction ----

  // ---- Inheritance at the JS layer ----
  //
  // JS classes can extend native classes, but inheritance exists only at the JS layer: native
  // always creates the nearest native class on the prototype chain, and the native world has no
  // type for the JS subclass. Methods a subclass overrides only take effect for JS's own calls; the
  // system never calls them, and anything the system has to tell JS goes through events. So native
  // holds no JS objects.

  // The native class nearest to cls on the prototype chain (cls itself if it is a native class)
  function nearestNative(cls) {
    let c = cls;
    while (typeof c === 'function' && !nativeClassNames.has(c)) c = Object.getPrototypeOf(c);
    return typeof c === 'function' ? c : undefined;
  }

  // core's built-in scripts (Blob in 23-fetch) call this at construction to block subclassing.
  // Android has JS-layer inheritance, so it does not block: as on the Web, Blob can be subclassed
  function finalCheck() {}

  // Classes only the system can create (Activity, Context): neither they nor their JS
  // subclasses can be new'ed. The wrapper factory does not go through the constructor, so this
  // throws unconditionally
  function nativeOnly(newTarget) {
    const name = nativeClassNames.get(nearestNative(newTarget)) || 'this class';
    throw new TypeError('Illegal constructor: ' + name + ' is created by the system, not by new');
  }

  // Abstract class (ViewGroup): if it is the nearest native class, there is nothing to create
  function abstractOnly(newTarget, cls) {
    if (nearestNative(newTarget) === cls) {
      throw new TypeError(
        'Illegal constructor: ' + nativeClassNames.get(cls) +
        ' is abstract and cannot be constructed; extend a concrete class such as LinearLayout');
    }
  }

  // JS constructs a native object: this comes first, then native creates the object and binds it to
  // this. Every native class on the constructor chain calls this once, and only the level of "the
  // native class nearest to new.target" actually creates it. Views are not created here: they start
  // out free, and 10-view.js creates the native object only when they are attached to an activity
  function constructNative(wrapper, newTarget, className, args) {
    if (wrapper[kView] !== undefined) return;
    if (nativeClassNames.get(nearestNative(newTarget)) !== className) return;
    const { values, handles } = splitArgs(args);
    const handle = native.construct(className, values, handles, wrapper);
    if (!handle) throw new TypeError('cannot construct ' + className + ' with these arguments');
    Object.defineProperty(wrapper, kHandle, { value: handle });
  }

  // The path where the native object exists first and the wrapper is created after: the engine
  // finds the class by the class name native gives, without going through the constructor
  native.setWrapperFactory(function (className, handle) {
    const Cls = nativeClasses[className];
    if (Cls === undefined) return null;
    let Base = Cls;
    while (typeof Base === 'function' && nativeClassNames.has(Base)) {
      Base = Object.getPrototypeOf(Base);
    }
    const wrapper = Cls.prototype instanceof EventTarget
      ? Reflect.construct(typeof Base === 'function' ? Base : EventTarget, [], Cls)
      : Object.create(Cls.prototype);
    Object.defineProperty(wrapper, kHandle, { value: handle });
    return wrapper;
  });

  // ---- Events from native ----
  //
  // When native dispatches an event it says "which class to create it with" (eventClass, a name
  // registered by core's 05-events.js). When the payload is a dictionary, each entry is a field;
  // when it is not (a string, a Blob), it goes on the field registered for that class, keyed by the
  // event class, not the event name (names like message and error are too generic)
  const payloadField = new Map([
    ['MessageEvent', 'data'],
    ['ErrorEvent', 'message'],
  ]);
  // Fields carried by an event that need converting are registered here: event class name → (init,
  // the object dispatching the event) => init
  const eventFieldConverters = new Map([
    // WebSocket messages: origin is the origin of the connection URL, as on the Web
    ['MessageEvent', (init, socket) => {
      let origin = '';
      try { origin = new ctx.URL(socket.url).origin; } catch (err) { origin = ''; }
      return { ...init, origin };
    }],
  ]);
  // Native always sends the events of these classes, whether or not anyone subscribed
  const alwaysEmitted = new Set(['WebSocket']);

  native.setObjectEventSink(function (nativeWrapper, type, payload, rebuilt, cancelable, answerField,
                                      eventClass) {
    // A view's events arrive on its stand-in and are forwarded to the public object
    const wrapper = publicOf(nativeWrapper);
    // The wrapper was created just for this dispatch, which means the original was collected, and
    // the listeners attached to it are gone too. This should not happen normally: if native is
    // still dispatching events, someone holds it, yet the mirror has no matching edge
    if (rebuilt && !alwaysEmitted.has(wrapper.constructor.name)) {
      console.warn('[Nacre] ' + wrapper.constructor.name + ' fired "' + type +
                   '" after its JS wrapper was collected; its listeners are gone ' +
                   'and this event was dropped.');
      return false;
    }
    let EventClass = ctx.Event;
    if (typeof eventClass === 'string') {
      const found = ctx.eventClasses.get(eventClass);
      if (found !== undefined) {
        EventClass = found;
      } else {
        console.warn('[Nacre] the native side fired "' + type + '" as ' + eventClass +
                     ', which is not a known event class; dispatching a plain Event');
      }
    }
    let init = {};
    if (payload !== undefined && payload !== null) {
      const field = payloadField.get(eventClass);
      if (field !== undefined) {
        init[field] = payload;
      } else if (typeof payload === 'object' && Object.getPrototypeOf(payload) === Object.prototype) {
        init = { ...payload };
      }
    }
    const convert = eventFieldConverters.get(eventClass);
    if (convert !== undefined) init = convert(init, wrapper);
    // Native says whether it is cancelable: for those native waits on for an answer on the spot
    // (text field beforeinput, the action key) it is true, and the return value is the answer
    init.cancelable = cancelable === true;
    const event = new EventClass(type, init);
    dispatchEventOn(wrapper, event);
    // The WebSocket closed: the system no longer holds it, so let go here too. Done after the
    // dispatch, since listeners still use it. A failed connection also ends up here: native always
    // adds a close after error
    if (type === 'close' && ctx.WebSocketClass !== undefined && wrapper instanceof ctx.WebSocketClass) {
      disown(ctx.application, 'webSockets', wrapper);
    }
    return event.defaultPrevented;
  });

  Object.assign(ctx, {
    IGNORE,
    aClassName,
    abstractOnly,
    constructNative,
    defineNativeClass,
    describeValue,
    disown,
    enumArgument,
    enumNames,
    enumProperty,
    finalCheck,
    kOwner,
    kView,
    nearestNative,
    notAttached,
    nativeCall,
    nativeCallAsync,
    nativeCallObject,
    nativeClassNames,
    nativeClassCallObject,
    nativeClassCallValue,
    nativeClassObject,
    nativeGet,
    nativeOnly,
    nativeSet,
    own,
    ownOne,
    requireInstance,
    requireNative,
    subscribeNative,
    toInteger,
    toText,
    toTextOrNull,
  });
})
