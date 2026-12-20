// A layer's 3D transform and mask: CALayer's transform / sublayerTransform / isDoubleSided / mask.
// The CATransform3D struct class is in 02-struct.js (together with the other structs).
//
// This is one part of the built-in script: the whole file is a single function expression that the
// runtime runs in file-name order, calling it once with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    TRANSFORM3D_FIELDS,
    nativeGet,
    nativeGetOwned,
    nativeSet,
    nativeSetOwned,
    requireNative,
    structArg,
    toBoolean,
    toTransform3D,
  } = ctx;

  // The layer's 3D transform. What is written may be a CATransform3D or a plain object with all 16
  // fields (like { ...CATransform3D.identity, m34: -1 / 500 } for perspective)
  Object.defineProperty(CALayer.prototype, 'transform', {
    configurable: true,
    enumerable: false,
    get() { requireNative(this, 'transform'); return toTransform3D(nativeGet(this, 'transform')); },
    set(value) {
      requireNative(this, 'transform');
      nativeSet(this, 'transform', structArg(value, TRANSFORM3D_FIELDS, 'transform'));
    },
  });
  // A transform applied to all sublayers. Commonly used to give a group of sublayers a shared
  // perspective
  Object.defineProperty(CALayer.prototype, 'sublayerTransform', {
    configurable: true,
    enumerable: false,
    get() {
      requireNative(this, 'sublayerTransform');
      return toTransform3D(nativeGet(this, 'sublayerTransform'));
    },
    set(value) {
      requireNative(this, 'sublayerTransform');
      nativeSet(this, 'sublayerTransform', structArg(value, TRANSFORM3D_FIELDS, 'sublayerTransform'));
    },
  });
  // Whether it is still drawn when turned to its back. In a flip effect, set the back one to false
  Object.defineProperty(CALayer.prototype, 'isDoubleSided', {
    configurable: true,
    enumerable: false,
    get() { requireNative(this, 'isDoubleSided'); return nativeGet(this, 'isDoubleSided'); },
    set(value) { requireNative(this, 'isDoubleSided'); nativeSet(this, 'isDoubleSided', toBoolean(value)); },
  });
  // Mask: only the parts of this layer where the mask layer is opaque are shown. Native holds it
  // strongly, and JS records an ownership edge
  Object.defineProperty(CALayer.prototype, 'mask', {
    configurable: true,
    enumerable: false,
    get() { requireNative(this, 'mask'); return nativeGetOwned(this, 'mask'); },
    set(value) { requireNative(this, 'mask'); nativeSetOwned(this, 'mask', value, 'CALayer'); },
  });
})
