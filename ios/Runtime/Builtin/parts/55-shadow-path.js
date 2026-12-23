// A layer's shadowPath: the shadow is drawn in the shape of this path. The native side is in
// NacreShadowPath.mm.
//
// This is one part of the built-in script: the whole file is a single function expression that the
// runtime runs in file-name order, calling it once with the shared ctx.
(function (ctx) {
  'use strict';

  const { nativeGetObject, nativeSetOwned, ownedValue, requireNative } = ctx;

  // Written the same way as CAShapeLayer.path: the object written is returned as is (native stores
  // a CGPath, and reading could only wrap a new one). After the wrapper has been collected and
  // rebuilt, reads give a new object rebuilt from native
  Object.defineProperty(CALayer.prototype, 'shadowPath', {
    configurable: true,
    enumerable: false,
    get() {
      requireNative(this, 'shadowPath');
      const mine = ownedValue(this, 'shadowPath');
      return mine === undefined ? nativeGetObject(this, 'shadowPath') : mine;
    },
    set(value) {
      requireNative(this, 'shadowPath');
      nativeSetOwned(this, 'shadowPath', value, 'UIBezierPath');
    },
  });
})
