// Minimal JS shim for UISheetPresentationControllerDetent.customDetent and
// UISheetPresentationController.animateChanges (native classes live in NacrePresentationAlertsGen.mm).
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    callWithBlock,
    extendNativePrototype,
    has,
    internalEventHandlers,
    nativeCall,
    nativeClassCall,
    nativeGetObject,
    toText,
  } = ctx;

  const resolvers = new WeakMap();
  internalEventHandlers.set('@resolve', (detent) => {
    const fn = resolvers.get(detent);
    if (fn === undefined) return;
    const context = nativeGetObject(detent, '@currentContext');
    const result = fn(context);
    if (typeof result !== 'number' || !Number.isFinite(result) || result <= 0) {
      throw new RangeError('customDetent resolver must return a positive number, got ' +
                           String(result));
    }
    nativeCall(detent, 'nacre:provideDetentHeight:', [result]);
  });

  globalThis.UISheetPresentationControllerDetent.customDetent = function customDetent(options) {
    if (options === null || typeof options !== 'object') {
      throw new TypeError('customDetent needs an options object');
    }
    let identifier = null;
    if (has(options, 'identifier') && options.identifier !== null &&
        options.identifier !== undefined) {
      identifier = toText(options.identifier);
    }
    if (has(options, 'resolver') && options.resolver !== undefined) {
      if (typeof options.resolver !== 'function') {
        throw new TypeError('customDetent: resolver must be a function');
      }
      const detent = nativeClassCall('UISheetPresentationControllerDetent',
                                     'customDetentWithIdentifier:resolver', [identifier]);
      resolvers.set(detent, options.resolver);
      return detent;
    }
    if (!has(options, 'height') || options.height === undefined) {
      throw new TypeError('customDetent needs either height or resolver');
    }
    if (typeof options.height !== 'number') {
      throw new TypeError('customDetent: height must be a number');
    }
    if (!Number.isFinite(options.height) || options.height <= 0) {
      throw new RangeError('customDetent: height must be a positive number');
    }
    return nativeClassCall('UISheetPresentationControllerDetent',
                           'customDetentWithIdentifier:height:', [identifier, options.height]);
  };

  extendNativePrototype(globalThis.UISheetPresentationController, class {
    animateChanges(changes) {
      if (typeof changes !== 'function') {
        throw new TypeError('animateChanges: changes must be a function');
      }
      callWithBlock(changes, (block) => {
        nativeCall(this, 'animateChanges:', [block]);
      });
    }
  });
})
