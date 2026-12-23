// The JS half of Keychain. Native class is registered in NacreKeychain.mm.
(function (ctx) {
  'use strict';

  const {
    Application,
    extendNativePrototype,
    nativeCallAsync,
    own,
  } = ctx;

  function keychainKey(value, what) {
    if (typeof value !== 'string' || value === '') {
      throw new TypeError(what + ': key must be a non-empty string');
    }
    return value;
  }
  function accessibleOf(options, what) {
    const o = options || {};
    if (o.accessible === undefined) return null;
    if (typeof o.accessible !== 'string') {
      throw new TypeError(what + ': accessible must be a string');
    }
    return o.accessible;
  }

  const KC = globalThis.Keychain;
  const defaultDesc = Object.getOwnPropertyDescriptor(KC, '__default');
  delete KC.__default;

  extendNativePrototype(KC, class {
    get(key) {
      return nativeCallAsync(this, 'get', [keychainKey(key, 'get')]);
    }
    getBytes(key) {
      return nativeCallAsync(this, 'getBytes', [keychainKey(key, 'getBytes')]);
    }
    set(key, value, options) {
      const k = keychainKey(key, 'set');
      if (typeof value !== 'string') {
        throw new TypeError('set: value must be a string; use setBytes for binary');
      }
      return nativeCallAsync(this, 'set', [k, value, accessibleOf(options, 'set')])
        .then(() => undefined);
    }
    setBytes(key, blob, options) {
      const k = keychainKey(key, 'setBytes');
      if (!(blob instanceof Blob)) {
        throw new TypeError('setBytes: the second argument must be a Blob');
      }
      return nativeCallAsync(this, 'setBytes', [k, blob, accessibleOf(options, 'setBytes')])
        .then(() => undefined);
    }
    remove(key) {
      return nativeCallAsync(this, 'remove', [keychainKey(key, 'remove')])
        .then(() => undefined);
    }
    has(key) {
      return nativeCallAsync(this, 'has', [keychainKey(key, 'has')]);
    }
    keys() {
      return nativeCallAsync(this, 'keys', []);
    }
    clear() {
      return nativeCallAsync(this, 'clear', []).then(() => undefined);
    }
  });

  Object.defineProperty(Application.prototype, 'keychain', {
    configurable: true,
    enumerable: false,
    get() {
      return own(this, 'keychain', defaultDesc.get.call(KC));
    },
  });
})
