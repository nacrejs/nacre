// NSUserDefaults plain-data validation wrappers (class is registered natively in NacreDeviceEnvGen.mm).
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    checkPlainData,
    extendNativePrototype,
    toText,
  } = ctx;

  const baseProto = globalThis.NSUserDefaults.prototype;
  const nativeSet = baseProto.set;
  const nativeRegisterDefaults = baseProto.registerDefaults;

  extendNativePrototype(globalThis.NSUserDefaults, class {
    set(key, value) {
      const k = toText(key);
      if (value === undefined) throw new TypeError('set: value is undefined; pass null to remove the key');
      if (value !== null) {
        checkPlainData(value, 'set(' + JSON.stringify(k) + ')', { verb: 'stored' });
      }
      return nativeSet.call(this, k, value);
    }
    registerDefaults(registrationDictionary) {
      if (registrationDictionary === null || typeof registrationDictionary !== 'object' ||
          Array.isArray(registrationDictionary)) {
        throw new TypeError('registerDefaults needs a plain object');
      }
      const clean = {};
      for (const k of Object.keys(registrationDictionary)) {
        const v = registrationDictionary[k];
        if (v === undefined) continue;
        checkPlainData(v, 'registerDefaults[' + JSON.stringify(k) + ']', { verb: 'stored' });
        clean[k] = v;
      }
      return nativeRegisterDefaults.call(this, clean);
    }
  });
})
