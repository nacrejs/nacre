// Recognizing barcodes in images: BarcodeDetector (following the Web's Shape Detection API).
// The native side is in NacreBarcodeDetector.mm.
//
// This is one part of the built-in script: the whole file is a single function expression that the
// runtime runs in file-name order, calling it once with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    define,
    describeValue,
    extendNativePrototype,
    has,
    native,
    nativeCallAsync,
  } = ctx;

  const FORMATS = ['aztec', 'code_128', 'code_39', 'code_93', 'codabar', 'data_matrix',
                   'ean_13', 'ean_8', 'itf', 'pdf417', 'qr_code', 'upc_a', 'upc_e'];

  function toFormats(value) {
    if (value === null || typeof value !== 'object' || typeof value[Symbol.iterator] !== 'function') {
      throw new TypeError('BarcodeDetector formats must be an array of format names, got ' +
                          describeValue(value));
    }
    const list = Array.from(value, (item) => String(item));
    for (const name of list) {
      if (!FORMATS.includes(name)) {
        throw new TypeError('BarcodeDetector formats has no value ' + JSON.stringify(name) +
                            '; expected one of: ' + FORMATS.join(', '));
      }
    }
    if (list.length === 0) throw new TypeError('BarcodeDetector formats must not be empty');
    return list;
  }

  const NativeDetector = globalThis.BarcodeDetector;
  const nativeSupportedFormats = NativeDetector.__supportedFormats;
  delete NativeDetector.__supportedFormats;

  extendNativePrototype(NativeDetector, class {
    detect(image) {
      if (this == null || !(this instanceof BarcodeDetector) || native.handleOf(this) === undefined) {
        return Promise.reject(new TypeError('detect: Illegal invocation'));
      }
      if (!(image instanceof UIImage) && !(image instanceof Blob)) {
        return Promise.reject(new TypeError('detect needs a UIImage or a Blob, got ' +
                                            describeValue(image)));
      }
      try {
        return nativeCallAsync(this, 'detect', [image]);
      } catch (err) {
        return Promise.reject(err);
      }
    }
  });

  const ProxiedDetector = new Proxy(NativeDetector, {
    construct(target, args, newTarget) {
      const options = args[0];
      const o = options == null ? {} : options;
      if (typeof o !== 'object' && typeof o !== 'function') {
        throw new TypeError('BarcodeDetector options must be an object, got ' + describeValue(o));
      }
      const formats = has(o, 'formats') ? toFormats(o.formats) : null;
      return Reflect.construct(target, [formats], newTarget);
    },
    get(target, prop, receiver) {
      if (prop === 'getSupportedFormats') {
        return function getSupportedFormats() {
          try {
            return Promise.resolve(nativeSupportedFormats.call(NativeDetector));
          } catch (err) {
            return Promise.reject(err);
          }
        };
      }
      return Reflect.get(target, prop, receiver);
    },
  });
  define(globalThis, 'BarcodeDetector', ProxiedDetector);
})
