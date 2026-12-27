// NativeModules (application.nativeModules, NativeModule) and Autofill (View + Activity.autofillManager).
(function (ctx) {
  'use strict';

  const {
    Activity,
    Application,
    CustomEvent,
    EventTarget,
    addEventListenerOn,
    application,
    define,
    defineNativeClass,
    describeValue,
    dispatchEventOn,
    kSubscribe,
    nativeCall,
    nativeCallAsync,
    nativeCallObject,
    nativeOnly,
  } = ctx;

  const { AutofillManager, View } = globalThis;

  // ---------- 1. NativeModules & NativeModule ----------

  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const hasNativeBase64 = typeof Uint8Array.prototype.toBase64 === 'function' &&
                          typeof Uint8Array.fromBase64 === 'function';

  function encodeBase64(view) {
    if (hasNativeBase64) return view.toBase64();
    let out = '';
    const n = view.length;
    for (let i = 0; i < n; i += 3) {
      const a = view[i];
      const b = i + 1 < n ? view[i + 1] : 0;
      const c = i + 2 < n ? view[i + 2] : 0;
      out += B64[a >> 2] + B64[((a & 3) << 4) | (b >> 4)] +
             (i + 1 < n ? B64[((b & 15) << 2) | (c >> 6)] : '=') +
             (i + 2 < n ? B64[c & 63] : '=');
    }
    return out;
  }

  let b64Reverse = null;
  function decodeBase64(text) {
    if (hasNativeBase64) return Uint8Array.fromBase64(text).buffer;
    if (b64Reverse === null) {
      b64Reverse = new Uint8Array(128);
      for (let i = 0; i < 64; i++) b64Reverse[B64.charCodeAt(i)] = i;
    }
    let pad = 0;
    if (text.endsWith('==')) pad = 2;
    else if (text.endsWith('=')) pad = 1;
    const size = (text.length / 4) * 3 - pad;
    const out = new Uint8Array(size > 0 ? size : 0);
    let at = 0;
    for (let i = 0; i < text.length; i += 4) {
      const v = (b64Reverse[text.charCodeAt(i)] << 18) | (b64Reverse[text.charCodeAt(i + 1)] << 12) |
                (b64Reverse[text.charCodeAt(i + 2)] << 6) | b64Reverse[text.charCodeAt(i + 3)];
      if (at < size) out[at++] = v >> 16;
      if (at < size) out[at++] = (v >> 8) & 255;
      if (at < size) out[at++] = v & 255;
    }
    return out.buffer;
  }

  function encode(value, path, bytes) {
    if (value === null || value === undefined) return null;
    if (typeof value !== 'object') return value;
    if (value instanceof ArrayBuffer) {
      bytes.push([path.slice(), encodeBase64(new Uint8Array(value))]);
      return null;
    }
    if (ArrayBuffer.isView(value)) {
      bytes.push([path.slice(),
                  encodeBase64(new Uint8Array(value.buffer, value.byteOffset, value.byteLength))]);
      return null;
    }
    if (Array.isArray(value)) {
      const out = new Array(value.length);
      for (let i = 0; i < value.length; i++) {
        path.push(i);
        out[i] = encode(value[i], path, bytes);
        path.pop();
      }
      return out;
    }
    const out = {};
    for (const key of Object.keys(value)) {
      const item = value[key];
      if (item === undefined) continue;
      path.push(key);
      Object.defineProperty(out, key, {
        value: encode(item, path, bytes),
        writable: true, enumerable: true, configurable: true,
      });
      path.pop();
    }
    return out;
  }

  function encodeArguments(args, where) {
    const bytes = [];
    const tree = new Array(args.length);
    for (let i = 0; i < args.length; i++) {
      ctx.checkPlainData(args[i], where + ': argument ' + (i + 1),
                         { verb: 'passed to a native module', nulls: true, binary: true });
    }
    for (let i = 0; i < args.length; i++) tree[i] = encode(args[i], [i], bytes);
    return { tree, bytes };
  }

  function decode(value, bytes) {
    let result = value === undefined ? null : value;
    if (Array.isArray(bytes)) {
      for (const [path, text] of bytes) {
        const buffer = decodeBase64(text);
        if (path.length === 0) { result = buffer; continue; }
        let at = result;
        for (let i = 0; i < path.length - 1; i++) at = at[path[i]];
        Object.defineProperty(at, path[path.length - 1], {
          value: buffer, writable: true, enumerable: true, configurable: true,
        });
      }
    }
    return result;
  }

  function makeError(info) {
    const o = info || {};
    const message = typeof o.message === 'string' ? o.message : '';
    const name = typeof o.name === 'string' && o.name !== '' ? o.name : 'Error';
    let error;
    if (name === 'TypeError') error = new TypeError(message);
    else if (name === 'RangeError') error = new RangeError(message);
    else {
      error = new Error(message);
      if (name !== 'Error') define(error, 'name', name);
    }
    if (o.code !== undefined) error.code = o.code;
    if (o.domain !== undefined) error.domain = o.domain;
    return error;
  }

  function open(envelope, where) {
    if (envelope === null || typeof envelope !== 'object') {
      throw new TypeError(where + ': the native side returned nothing usable');
    }
    if (envelope.ok !== true) throw makeError(envelope.error);
    return decode(envelope.value, envelope.bytes);
  }

  const states = new WeakMap();
  const modules = new Map();
  let allowModule = false;

  function stateOf(module, what) {
    const state = states.get(module);
    if (state === undefined) throw new TypeError(what + ': Illegal invocation');
    return state;
  }

  function list(names) {
    return names.length === 0 ? 'none' : names.join(', ');
  }

  function checkMethod(state, method, wantAsync, where) {
    const mine = wantAsync ? state.async : state.sync;
    if (mine.has(method)) return;
    const other = wantAsync ? state.sync : state.async;
    if (other.has(method)) {
      throw new TypeError(
        where + ': "' + method + '" is ' + (wantAsync ? 'a sync' : 'an async') +
        ' method of native module "' + state.name + '"; use ' +
        (wantAsync ? 'call("' : 'callAsync("') + method + '", …) instead');
    }
    throw new TypeError(
      where + ': native module "' + state.name + '" has no method "' + method +
      '"; sync methods: ' + list(state.methods.sync) +
      '; async methods: ' + list(state.methods.async));
  }

  function methodName(args, where) {
    if (args.length < 1) throw new TypeError(where + ': a method name is required');
    return String(args[0]);
  }

  class NativeModule extends EventTarget {
    constructor() {
      if (!allowModule) {
        throw new TypeError('Illegal constructor: NativeModule is created by the runtime, ' +
                            'use application.nativeModules.get(name)');
      }
      super();
    }

    get name() { return stateOf(this, 'name').name; }
    get methods() { return stateOf(this, 'methods').methods; }
    get events() { return stateOf(this, 'events').events; }

    call(method, ...args) {
      const state = stateOf(this, 'call');
      const where = 'call';
      const name = methodName(arguments, where);
      checkMethod(state, name, false, where);
      const { tree, bytes } = encodeArguments(args, state.name + '.' + name);
      return open(nativeCall(state.hub, 'call', [state.name, name, tree, bytes]), state.name + '.' + name);
    }

    callAsync(method, ...args) {
      const state = stateOf(this, 'callAsync');
      const where = 'callAsync';
      const name = methodName(arguments, where);
      checkMethod(state, name, true, where);
      const label = state.name + '.' + name;
      const { tree, bytes } = encodeArguments(args, label);
      return nativeCallAsync(state.hub, 'callAsync', [state.name, name, tree, bytes])
        .then((result) => {
          if (result instanceof ArrayBuffer) return result;
          return open(result, label);
        });
    }

    [kSubscribe](type, on) {
      const state = stateOf(this, 'addEventListener');
      if (type.charCodeAt(0) === 64) {
        throw new TypeError('addEventListener has no value "' + type +
                            '"; names starting with @ are reserved for the runtime');
      }
      if (!state.eventSet.has(type)) return;
      nativeCall(state.hub, 'listen', [state.name, type, on]);
    }
  }
  define(globalThis, 'NativeModule', NativeModule);

  function createModule(hub, name, info) {
    allowModule = true;
    let module;
    try {
      module = new NativeModule();
    } finally {
      allowModule = false;
    }
    const sync = Object.freeze(info.sync.slice());
    const async = Object.freeze(info.async.slice());
    const events = Object.freeze(info.events.slice());
    states.set(module, {
      hub,
      name,
      methods: Object.freeze({ sync, async }),
      events,
      sync: new Set(sync),
      async: new Set(async),
      eventSet: new Set(events),
    });
    return module;
  }

  defineNativeClass('NativeModules', class NativeModules {
    constructor() { nativeOnly(new.target); }

    get names() {
      return Object.freeze(nativeCall(this, 'names', []));
    }

    has(name) {
      return nativeCall(this, 'describe', [String(name)]) !== null;
    }

    get(name) {
      const key = String(name);
      const known = modules.get(key);
      if (known !== undefined) return known;
      const info = nativeCall(this, 'describe', [key]);
      if (info === null) {
        throw new TypeError(
          'nativeModules.get: no native module named "' + key + '"; registered modules: ' +
          list(nativeCall(this, 'names', [])));
      }
      const module = createModule(this, key, info);
      modules.set(key, module);
      return module;
    }
  });

  addEventListenerOn(application, '@nativemodule', (event) => {
    const payload = event.detail;
    if (payload === null || typeof payload !== 'object') return;
    const module = modules.get(payload.module);
    if (module === undefined) return;
    dispatchEventOn(module, new CustomEvent(String(payload.type), {
      detail: decode(payload.detail, payload.bytes),
    }));
  });

  let hub = null;
  Object.defineProperty(Application.prototype, 'nativeModules', {
    configurable: true,
    enumerable: false,
    get() {
      if (hub === null) hub = nativeCallObject(this, 'nativeModules', []);
      return hub;
    },
  });

  // ---------- 2. Autofill ----------

  const isObject = (v) => v !== null && (typeof v === 'object' || typeof v === 'function');

  const hintsGetRaw = Object.getOwnPropertyDescriptor(View.prototype, '_autofillHints').get;
  const hintsSetRaw = View.prototype._setAutofillHints;
  delete View.prototype._autofillHints;
  delete View.prototype._setAutofillHints;

  Object.defineProperty(View.prototype, 'autofillHints', {
    get() {
      return Object.freeze(hintsGetRaw.call(this));
    },
    set(value) {
      if (!isObject(value) || typeof value[Symbol.iterator] !== 'function') {
        throw new TypeError('autofillHints: expected an array of strings, got ' + describeValue(value));
      }
      const hints = Array.from(value, (h) => `${h}`);
      if (hints.includes('')) {
        throw new TypeError('autofillHints: a hint cannot be an empty string');
      }
      hintsSetRaw.call(this, hints);
    },
    enumerable: true,
    configurable: true,
  });

  const cachedAutofill = new WeakMap();
  const mgrMap = new WeakMap();
  const rawEnabledGet = Object.getOwnPropertyDescriptor(AutofillManager.prototype, '_isEnabled').get;
  const rawServicesGet = Object.getOwnPropertyDescriptor(AutofillManager.prototype, '_hasEnabledAutofillServices').get;
  const rawSupportedGet = Object.getOwnPropertyDescriptor(AutofillManager.prototype, '_isAutofillSupported').get;
  delete AutofillManager.prototype._isEnabled;
  delete AutofillManager.prototype._hasEnabledAutofillServices;
  delete AutofillManager.prototype._isAutofillSupported;

  const amDesc = Object.getOwnPropertyDescriptor(Activity.prototype, 'autofillManager');
  Object.defineProperty(Activity.prototype, 'autofillManager', {
    get() {
      let m = mgrMap.get(this);
      if (m === undefined) {
        m = amDesc.get.call(this);
        mgrMap.set(this, m);
      }
      return m;
    },
    enumerable: true,
    configurable: true,
  });

  addEventListenerOn(application, 'activitydestroy', (ev) => {
    const act = ev.activity;
    const m = mgrMap.get(act);
    if (m !== undefined) {
      cachedAutofill.set(m, Object.freeze({
        isEnabled: rawEnabledGet.call(m),
        hasEnabledAutofillServices: rawServicesGet.call(m),
        isAutofillSupported: rawSupportedGet.call(m),
      }));
    }
  });

  for (const [pub, rawGet] of [
    ['isEnabled', rawEnabledGet],
    ['hasEnabledAutofillServices', rawServicesGet],
    ['isAutofillSupported', rawSupportedGet],
  ]) {
    Object.defineProperty(AutofillManager.prototype, pub, {
      get() {
        const kept = cachedAutofill.get(this);
        return kept !== undefined ? kept[pub] : rawGet.call(this);
      },
      enumerable: true,
      configurable: true,
    });
  }
})
