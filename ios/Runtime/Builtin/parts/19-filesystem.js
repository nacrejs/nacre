// File reading and writing
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    extendNativePrototype, nativeCallAsync,
  } = ctx;

  // ---------- File reading and writing ----------
  //
  // All Promises. Not because of the "async is always a Promise" principle, but because **JS runs
  // on the main thread**: reading a file synchronously would freeze the UI. The storage above can
  // be synchronous because UserDefaults is an in-memory cache.
  //
  // FileSystem class & synchronous path properties are registered in NacreFileSystem.mm.
  function filePath(value, what) {
    if (typeof value !== 'string' || value === '') {
      throw new TypeError(what + ': path must be a non-empty string');
    }
    return value;
  }

  extendNativePrototype(globalThis.FileSystem, class {
    readText(path) {
      return nativeCallAsync(this, 'readText', [filePath(path, 'readText')]);
    }
    readBytes(path) {
      return nativeCallAsync(this, 'readBytes', [filePath(path, 'readBytes')]);
    }
    writeText(path, text) {
      const p = filePath(path, 'writeText');
      if (typeof text !== 'string') {
        throw new TypeError('writeText: the second argument must be a string');
      }
      return nativeCallAsync(this, 'writeText', [p, text]).then(() => undefined);
    }
    /**
     * The second argument takes a Blob. To write an ArrayBuffer, wrap it first with new
     * Blob([buffer])
     */
    writeBytes(path, blob) {
      const p = filePath(path, 'writeBytes');
      if (!(blob instanceof Blob)) {
        throw new TypeError('writeBytes: the second argument must be a Blob');
      }
      return nativeCallAsync(this, 'writeBytes', [p, blob]).then(() => undefined);
    }
    exists(path) {
      return nativeCallAsync(this, 'exists', [filePath(path, 'exists')]);
    }
    /** A directory is removed together with its contents */
    remove(path) {
      return nativeCallAsync(this, 'remove', [filePath(path, 'remove')]).then(() => undefined);
    }
    /** Intermediate directories are created automatically; no error if it already exists */
    makeDirectory(path) {
      return nativeCallAsync(this, 'makeDirectory', [filePath(path, 'makeDirectory')])
        .then(() => undefined);
    }
    /** Names only, without paths */
    readDirectory(path) {
      return nativeCallAsync(this, 'readDirectory', [filePath(path, 'readDirectory')]);
    }
    /** { size, isDirectory, modified }, where modified is a timestamp in milliseconds */
    stat(path) {
      return nativeCallAsync(this, 'stat', [filePath(path, 'stat')]);
    }
    move(from, to) {
      return nativeCallAsync(this, 'move', [filePath(from, 'move'), filePath(to, 'move')])
        .then(() => undefined);
    }
    copy(from, to) {
      return nativeCallAsync(this, 'copy', [filePath(from, 'copy'), filePath(to, 'copy')])
        .then(() => undefined);
    }
  });


  // What this part provides to the others
  Object.assign(ctx, { filePath });
})
