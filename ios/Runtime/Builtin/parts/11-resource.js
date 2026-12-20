// Async image helpers on UIImage (base UIImage class is registered natively in NacreMediaGen.mm).
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    SIZE_FIELDS,
    extendNativePrototype,
    nativeCallAsync,
    structArg,
  } = ctx;

  extendNativePrototype(globalThis.UIImage, class {
    prepareForDisplay() {
      return nativeCallAsync(this, 'prepareForDisplay', []);
    }
    prepareThumbnail(size) {
      return nativeCallAsync(
        this, 'prepareThumbnailOfSize:', [structArg(size, SIZE_FIELDS, 'prepareThumbnail')]);
    }
  });
})
