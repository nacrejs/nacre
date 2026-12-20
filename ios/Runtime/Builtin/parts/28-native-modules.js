// Native modules: application.nativeModules
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
//
// App teams and third parties register their own native code as "modules" (for the native side see
// NacreModule.h); JS gets them here by name, calls their methods and listens to their events.
// Third-party JS is ordinary npm package code bundled into the user's build, and can only use what
// is public here.
//
// For the bridge, all modules share one native object (the one application.nativeModules wraps),
// with the module and method names as arguments, so there is no new bridge channel.
(function (ctx) {
  'use strict';

  const {
    Application,
    Event,
    EventTarget,
    define,
    dispatchEventOn,
    extendNativePrototype,
    internalEventHandlers,
    kSubscribe,
    nativeCallAsync,
    own,
  } = ctx;

  // ---------- base64 ----------
  //
  // For getting binary data across the bridge. The bridge carries JSON text, which can't hold
  // bytes, so each block of binary data is written as base64. When the engine has Uint8Array's
  // toBase64 / fromBase64 built in (implemented in C++) they are used; otherwise the JS version
  // below.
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

  // ---------- Values: JS -> native ----------
  //
  // Only plain data gets across, plus binary data. **Checked before crossing the bridge** with the
  // single check for arbitrary data handed to native (core's 07-plain-data.js, shared by five entry
  // points): JSON.stringify would write NaN as null, drop functions and call toJSON on Dates, and
  // by the time it reaches native there would be no telling what it was. This entry point accepts
  // null and binary data; object members whose value is undefined count as absent, and array
  // elements and arguments that are undefined count as null.
  //
  // Encoding only happens after the check. Binary data is split off: its position in the tree is
  // left as null, and an entry [position, base64] is added to bytes. Native uses that table to put
  // the NSData back.

  function encode(value, path, bytes) {
    if (value === null || value === undefined) return null;
    if (typeof value !== 'object') return value;
    if (value instanceof ArrayBuffer) {
      bytes.push([path.slice(), encodeBase64(new Uint8Array(value))]);
      return null;
    }
    if (ArrayBuffer.isView(value)) {
      // Pass only the range the view covers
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
      // Members whose value is undefined count as absent
      if (item === undefined) continue;
      path.push(key);
      // defineProperty, because a key may be called __proto__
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

  // ---------- Values: native -> JS ----------
  // The reverse: put the ArrayBuffers back into the tree using the bytes table
  function decode(value, bytes) {
    let result = value === undefined ? null : value;
    if (Array.isArray(bytes)) {
      for (const [path, text] of bytes) {
        const buffer = decodeBase64(text);
        if (path.length === 0) { result = buffer; continue; }
        let at = result;
        for (let i = 0; i < path.length - 1; i++) at = at[path[i]];
        // defineProperty, because a key may be called __proto__
        Object.defineProperty(at, path[path.length - 1], {
          value: buffer, writable: true, enumerable: true, configurable: true,
        });
      }
    }
    return result;
  }

  // Errors reported by native. When name is TypeError / RangeError, an instance of that class is
  // created (user code may use instanceof); other names are an Error with name set. code and domain
  // are attached only when present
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

  // The envelope native hands back: { ok: true, value, bytes? } or { ok: false, error }
  function open(envelope, where) {
    if (envelope === null || typeof envelope !== 'object') {
      throw new TypeError(where + ': the native side returned nothing usable');
    }
    if (envelope.ok !== true) throw makeError(envelope.error);
    return decode(envelope.value, envelope.bytes);
  }

  // ---------- NativeModule ----------

  // Internal state of module objects. A WeakMap instead of properties: nothing is visible on the
  // object
  const states = new WeakMap();   // NativeModule -> { hub, name, methods, events, sync, async }
  // Name -> module object. Kept in the closure rather than on the hub's wrapper: if the wrapper is
  // ever rebuilt, this table and the listeners on the module objects are still there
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

  // Method not found, or sync and async mixed up. Both are reported before crossing the bridge,
  // saying what to use instead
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
    /** { sync: [...], async: [...] }, frozen; every read returns the same object */
    get methods() { return stateOf(this, 'methods').methods; }
    get events() { return stateOf(this, 'events').events; }

    /**
     * Synchronous call: the return value comes back right away; errors reported by native are
     * thrown here
     */
    call(method, ...args) {
      const state = stateOf(this, 'call');
      const where = 'call';
      const name = methodName(arguments, where);
      checkMethod(state, name, false, where);
      const { tree, bytes } = encodeArguments(args, state.name + '.' + name);
      return open(nativeCallSync.call(state.hub, state.name, name, tree, bytes),
                  state.name + '.' + name);
    }

    /**
     * Asynchronous call: returns a Promise. A missing method, a sync/async mix-up or arguments that
     * can't be passed throw right away, like other async APIs (fileSystem.writeText too), rather
     * than returning a rejected Promise
     */
    callAsync(method, ...args) {
      const state = stateOf(this, 'callAsync');
      const where = 'callAsync';
      const name = methodName(arguments, where);
      checkMethod(state, name, true, where);
      const label = state.name + '.' + name;
      const { tree, bytes } = encodeArguments(args, label);
      return nativeCallAsync(state.hub, 'callAsync', [state.name, name, tree, bytes])
        .then((result) => {
          // When native hands back a block of binary data directly it takes the bytes path, and the
          // result is an ArrayBuffer
          if (result instanceof ArrayBuffer) return result;
          return open(result, label);
        });
    }

    // Listeners for an event name go from none to some, or from some to none: tell native "start
    // listening / stop sending".
    // Events nobody listens to don't cross the bridge. Undeclared names aren't rejected; they count
    // as custom events: the listener is only registered, without subscribing on the native side
    // (like other native objects; see the subscription entry point in NacreRuntime.mm)
    [kSubscribe](type, on) {
      const state = stateOf(this, 'addEventListener');
      if (type.charCodeAt(0) === 64 /* @ */) {
        throw new TypeError('addEventListener has no value "' + type +
                            '"; names starting with @ are reserved for the runtime');
      }
      if (!state.eventSet.has(type)) return;
      nativeListen.call(state.hub, state.name, type, on);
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

  // ---------- NativeModules ----------
  const NativeModulesClass = globalThis.NativeModules;
  const nativeNamesDesc = Object.getOwnPropertyDescriptor(NativeModulesClass.prototype, 'names');
  const nativeDescribe = NativeModulesClass.prototype.__describe;
  const nativeCallSync = NativeModulesClass.prototype.__callSync;
  const nativeListen = NativeModulesClass.prototype.__listen;
  const nativeSharedDesc = Object.getOwnPropertyDescriptor(NativeModulesClass, '__shared');
  delete NativeModulesClass.prototype.__describe;
  delete NativeModulesClass.prototype.__callSync;
  delete NativeModulesClass.prototype.__listen;
  delete NativeModulesClass.__shared;

  extendNativePrototype(NativeModulesClass, class {
    get names() {
      return Object.freeze(nativeNamesDesc.get.call(this));
    }

    has(name) {
      return nativeDescribe.call(this, String(name)) !== null;
    }

    get(name) {
      const key = String(name);
      const known = modules.get(key);
      if (known !== undefined) return known;
      const info = nativeDescribe.call(this, key);
      if (info === null) {
        throw new TypeError(
          'nativeModules.get: no native module named "' + key + '"; registered modules: ' +
          list(nativeNamesDesc.get.call(this)));
      }
      const module = createModule(this, key, info);
      modules.set(key, module);
      return module;
    }
  });

  internalEventHandlers.set('@nativemodule', (hub, payload) => {
    if (payload === null || typeof payload !== 'object') return;
    const module = modules.get(payload.module);
    if (module === undefined) return;
    dispatchEventOn(module, new ctx.CustomEvent(String(payload.type), {
      detail: decode(payload.detail, payload.bytes),
    }));
  });

  Object.defineProperty(Application.prototype, 'nativeModules', {
    configurable: true,
    enumerable: false,
    get() {
      return own(this, 'nativeModules', nativeSharedDesc.get.call(NativeModulesClass));
    },
  });
})
