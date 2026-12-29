// Convenience binary decoder on BitmapFactory accepting Blob, ArrayBuffer, or TypedArray.
(function (ctx) {
  'use strict';

  const { define } = ctx;
  if (typeof globalThis.BitmapFactory === 'function') {
    define(globalThis.BitmapFactory, 'decodeBytes', function decodeBytes(data) {
      if (data instanceof globalThis.Blob) {
        return globalThis.BitmapFactory.decodeBlob(data);
      }
      if (data instanceof ArrayBuffer || ArrayBuffer.isView(data)) {
        return globalThis.BitmapFactory.decodeBlob(new globalThis.Blob([data]));
      }
      throw new TypeError('BitmapFactory.decodeBytes: expected a Blob, ArrayBuffer, or ArrayBufferView');
    });
  }
})
