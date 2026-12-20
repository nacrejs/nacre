// Layers: CALayer and its subclasses
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    POINT_FIELDS,
    RECT_FIELDS,
    SIZE_FIELDS,
    constructNative,
    defineNativeClass,
    disown,
    extendNativePrototype,
    handleOf,
    has,
    nativeCall,
    nativeCallObject,
    nativeGet,
    nativeGetObject,
    nativeGetObjectArray,
    nativeGetOwned,
    nativeSet,
    nativeSetObjectArray,
    nativeSetOwned,
    ownAll,
    ownOne,
    ownedValue,
    requireNative,
    structArg,
    toBoolean,
    toInteger,
    toNumber,
    toNumbersOrNull,
    toPoint,
    toRect,
    toSize,
    toText,
    toTextOrNull,
  } = ctx;

  // These are defined in later parts, so forward to them (the original was one big IIFE relying on
  // function hoisting)
  const colorArg = (...a) => ctx.colorArg(...a);
  const colorString = (...a) => ctx.colorString(...a);

  // CALayer itself is registered natively in NacreCaLayerGen.mm.
  // Attach remaining array / typed-string / owned-contents extensions.
  const CALayer = globalThis.CALayer;
  const superlayerOf = (layer) => (layer instanceof CALayer ? layer.superlayer : null);
  extendNativePrototype(CALayer, class {
    get contents() {
      const mine = ownedValue(this, 'contents');
      return mine === undefined ? nativeGetObject(this, 'contents') : mine;
    }
    set contents(value) {
      nativeSetOwned(this, 'contents', value);
    }

    get sublayers() {
      return ownAll(this, 'sublayers', nativeGetObjectArray(this, 'sublayers'));
    }
    addSublayer(layer) {
      const from = superlayerOf(layer);
      nativeCall(this, 'addSublayer:', [layer]);
      disown(from, 'sublayers', layer);
      ownOne(this, 'sublayers', layer);
    }
    insertSublayer(layer, options) {
      const o = options || {};
      const from = superlayerOf(layer);
      if (has(o, 'atIndex')) {
        nativeCall(this, 'insertSublayer:atIndex:', [layer, toInteger(o.atIndex, 'atIndex')]);
      } else if (has(o, 'above')) {
        nativeCall(this, 'insertSublayer:above:', [layer, o.above]);
      } else if (has(o, 'below')) {
        nativeCall(this, 'insertSublayer:below:', [layer, o.below]);
      } else {
        throw new TypeError(
          'insertSublayer needs one of { atIndex } / { above } / { below }');
      }
      disown(from, 'sublayers', layer);
      ownOne(this, 'sublayers', layer);
    }
    removeFromSuperlayer() {
      const from = superlayerOf(this);
      nativeCall(this, 'removeFromSuperlayer', []);
      disown(from, 'sublayers', this);
    }

    get cornerCurve() {
      requireNative(this, 'cornerCurve');
      return nativeGet(this, 'cornerCurve');
    }
    set cornerCurve(value) {
      requireNative(this, 'cornerCurve');
      nativeSet(this, 'cornerCurve', value);
    }
  });

})
