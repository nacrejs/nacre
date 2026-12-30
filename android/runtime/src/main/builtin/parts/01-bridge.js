// Minimal bridge helper layer shared with core/builtin/parts during C++ bindgen migration.
(function (ctx) {
  'use strict';

  const { EventTarget, define, dispatchEventOn, kHandle, native } = ctx;

  const nativeClasses = Object.create(null);
  const nativeClassNames = new WeakMap();

  function defineNativeClass(name, cls) {
    nativeClasses[name] = cls;
    nativeClassNames.set(cls, name);
    define(globalThis, name, cls);
    return cls;
  }

  // ---- Ownership mirror ----

  const ownership = new WeakMap();

  function ownSlot(owner) {
    let slot = ownership.get(owner);
    if (!slot) ownership.set(owner, (slot = new Map()));
    return slot;
  }

  function own(owner, name, value) {
    if (value == null) {
      const slot = ownership.get(owner);
      if (slot) slot.delete(name);
    } else {
      ownSlot(owner).set(name, value);
    }
    return value;
  }

  function disown(owner, name, value) {
    const slot = ownership.get(owner);
    const list = slot === undefined ? undefined : slot.get(name);
    if (!list) return;
    const i = list.indexOf(value);
    if (i >= 0) list.splice(i, 1);
  }

  function ownOne(owner, name, value) {
    if (value == null) return;
    const slot = ownSlot(owner);
    const list = slot.get(name);
    if (!list) slot.set(name, [value]);
    else if (!list.includes(value)) list.push(value);
  }

  // ---- Argument conversion ----

  function describeValue(v) {
    if (v === null) return 'null';
    if (typeof v === 'object' || typeof v === 'function') {
      return (v.constructor && v.constructor.name) || typeof v;
    }
    return typeof v === 'string' ? JSON.stringify(v) : String(v);
  }

  function toText(v) {
    return v == null ? '' : String(v);
  }

  function toTextOrNull(v) {
    return v == null ? null : String(v);
  }

  function toInteger(v, where) {
    const n = Number(v);
    if (!Number.isFinite(n)) {
      throw new TypeError(where + ': expected a finite number, got ' + describeValue(v));
    }
    return Math.trunc(n);
  }

  function aClassName(Cls) {
    const name = nativeClassNames.get(Cls);
    return (/^[AEIOU]/.test(name) ? 'an ' : 'a ') + name;
  }

  function requireInstance(v, Cls, where) {
    if (!(v instanceof Cls) || v[kHandle] === undefined) {
      throw new TypeError(where + ': expected ' + aClassName(Cls) + ', got ' + describeValue(v));
    }
    return v;
  }

  // ---- Across the bridge ----

  function handleOf(obj, what) {
    if (obj != null && obj[kHandle] !== undefined) return obj[kHandle];
    throw new TypeError(what + ': Illegal invocation');
  }

  function requireNative(obj, what) {
    handleOf(obj, what);
  }

  function splitArgs(args) {
    const values = [];
    const handles = [];
    for (const a of args) {
      const isObject = a != null && a[kHandle] !== undefined;
      values.push(isObject ? null : a);
      handles.push(isObject ? a[kHandle] : 0);
    }
    return { values, handles };
  }

  function nativeGet(obj, name) {
    return JSON.parse(native.getProp(handleOf(obj, name), name));
  }

  function nativeSet(obj, name, value) {
    const warning = native.setProp(handleOf(obj, name), name, value);
    if (warning !== undefined) console.warn('[Nacre] ' + warning + ', ignored');
  }

  function nativeCall(obj, name, args) {
    const handle = handleOf(obj, name);
    const { values, handles } = splitArgs(args);
    return JSON.parse(native.call(handle, name, values, handles));
  }

  function nativeCallAsync(obj, name, args) {
    const handle = handleOf(obj, name);
    const { values, handles } = splitArgs(args);
    return native.callAsync(handle, name, values, handles);
  }

  function nativeCallObject(obj, name, args) {
    const handle = handleOf(obj, name);
    const { values, handles } = splitArgs(args);
    const result = native.callObj(handle, name, values, handles);
    return result === undefined ? null : result;
  }

  function nativeClassCallValue(className, name, args) {
    const { values, handles } = splitArgs(args);
    return JSON.parse(native.classCallValue(className, name, values, handles));
  }

  function nativeClassCallObject(className, name, args) {
    const { values, handles } = splitArgs(args);
    const result = native.classCall(className, name, values, handles);
    return result === undefined ? null : result;
  }

  function nativeClassObject(className, name) {
    const result = native.classObjProp(className, name);
    return result === undefined ? null : result;
  }

  function subscribeNative(target, type, on) {
    if (target == null || target[kHandle] === undefined) throw new TypeError('addEventListener: Illegal invocation');
    native.subscribe(target[kHandle], type, on);
  }

  // ---- Enum helpers ----

  const enumTables = JSON.parse(native.classCallValue('@bridge', 'enumNames', [], []));
  const IGNORE = Symbol('ignore');

  function enumNames(table) {
    const names = enumTables[table];
    if (names === undefined) throw new Error('internal: no enum table named ' + table);
    return names;
  }

  function enumMessage(table, what, name) {
    return what + ' has no value ' + JSON.stringify(name) + '; expected one of: ' + enumNames(table).join(' / ');
  }

  function enumProperty(table, v, what) {
    const name = String(v);
    if (enumNames(table).includes(name)) return name;
    console.warn('[Nacre] ' + enumMessage(table, what, name) + ', ignored');
    return IGNORE;
  }

  function enumArgument(table, v, what) {
    const name = String(v);
    if (enumNames(table).includes(name)) return name;
    throw new TypeError(enumMessage(table, what, name));
  }

  // ---- Construction ----

  function nearestNative(cls) {
    let c = cls;
    while (typeof c === 'function' && !nativeClassNames.has(c)) c = Object.getPrototypeOf(c);
    return typeof c === 'function' ? c : undefined;
  }

  function finalCheck() {}

  function nativeOnly(newTarget) {
    const name = nativeClassNames.get(nearestNative(newTarget)) || 'this class';
    throw new TypeError('Illegal constructor: ' + name + ' is created by the system, not by new');
  }

  function abstractOnly(newTarget, cls) {
    if (nearestNative(newTarget) === cls) {
      throw new TypeError(
        'Illegal constructor: ' + nativeClassNames.get(cls) +
        ' is abstract and cannot be constructed');
    }
  }

  function constructNative(wrapper, newTarget, className, args) {
    if (nativeClassNames.get(nearestNative(newTarget)) !== className) return;
    const { values, handles } = splitArgs(args);
    const handle = native.construct(className, values, handles, wrapper);
    if (!handle) throw new TypeError('cannot construct ' + className + ' with these arguments');
    Object.defineProperty(wrapper, kHandle, { value: handle });
  }

  native.setWrapperFactory(function (className, handle) {
    const Cls = nativeClasses[className];
    if (Cls === undefined) return null;
    const wrapper = Cls.prototype instanceof EventTarget
      ? Reflect.construct(EventTarget, [], Cls)
      : Object.create(Cls.prototype);
    Object.defineProperty(wrapper, kHandle, { value: handle });
    return wrapper;
  });

  // ---- Events from native ----

  const payloadField = new Map([
    ['MessageEvent', 'data'],
    ['ErrorEvent', 'message'],
    ['WindowInsetsEvent', 'insets'],
    ['NetworkEvent', 'network'],
    ['NetworkCapabilitiesEvent', 'capabilities'],
  ]);

  const eventFieldConverters = new Map([
    ['MessageEvent', (init, socket) => {
      let origin = '';
      try { origin = new ctx.URL(socket.url).origin; } catch (err) { origin = ''; }
      return { ...init, origin };
    }],
    ['TouchInterceptEvent', (init) => {
      if (init.motionEvent && !(init.motionEvent instanceof ctx.MotionEvent) && typeof init.motionEvent === 'object') {
        const type = typeof init.motionEvent.type === 'string' && init.motionEvent.type !== ''
          ? init.motionEvent.type
          : 'touchintercept';
        return { ...init, motionEvent: new ctx.MotionEvent(type, init.motionEvent) };
      }
      return init;
    }],
  ]);

  const alwaysEmitted = new Set(['WebSocket']);

  native.setObjectEventSink(function (wrapper, type, payload, rebuilt, cancelable, answerField,
                                      eventClass) {
    if (type === '@openurl' && typeof ctx.onOpenURLNotice === 'function') {
      ctx.onOpenURLNotice(wrapper, payload && payload.url);
      return false;
    }
    if (type === '@notificationclick' && typeof ctx.onNotificationClick === 'function') {
      ctx.onNotificationClick(wrapper, payload);
      return false;
    }
    if (type === '@locationchange' && typeof ctx.onLocationChange === 'function') {
      ctx.onLocationChange(wrapper, payload);
      return false;
    }
    if (type === '@webmessage' && typeof ctx.onWebMessage === 'function') {
      ctx.onWebMessage(wrapper, payload);
      return false;
    }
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
      } else if (eventClass === 'CustomEvent') {
        init.detail = payload;
      }
    }
    const convert = eventFieldConverters.get(eventClass);
    if (convert !== undefined) init = convert(init, wrapper);
    init.cancelable = cancelable === true;
    const event = new EventClass(type, init);
    dispatchEventOn(wrapper, event);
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
