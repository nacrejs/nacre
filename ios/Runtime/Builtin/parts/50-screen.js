// UIScreen handwritten extensions on top of NacreScreenGen.mm.
(function (ctx) {
  'use strict';

  const {
    extendNativePrototype,
    nativeGet,
    nativeGetObjectArray,
    nativeSet,
    requireNative,
    toNumber,
  } = ctx;

  // Enforce [0, 1] validation on brightness and expose availableModes until array bridging migrates.
  extendNativePrototype(globalThis.UIScreen, class {
    get brightness() { requireNative(this, 'brightness'); return nativeGet(this, 'brightness'); }
    set brightness(value) {
      requireNative(this, 'brightness');
      const n = toNumber(value, 'brightness');
      if (n < 0 || n > 1) throw new TypeError('brightness must be between 0 and 1, got ' + n);
      nativeSet(this, 'brightness', n);
    }
    get availableModes() { requireNative(this, 'availableModes'); return nativeGetObjectArray(this, 'availableModes'); }
  });
})
