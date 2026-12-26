// Images: AImageDecoder (reads the header, decodes to a Bitmap or Drawable), Bitmap,
// BitmapDrawable, AnimatedImageDrawable (animated images), ImageView. The native side is
// ImageDomain.kt and AnimatedImagePlace.kt.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx.
//
// Following the general rules for binding classes:
//
// - Decoding always happens in the background and returns a Promise (Java's decoding is
//   synchronous, and decoding a large image on the main thread stalls). The source is given
//   directly: a Blob, an ArrayBuffer, a typed array, or a path in the project's assets/. Java's
//   decoding callback (OnHeaderDecodedListener) is replaced by settings in the second argument.
//   Arguments are checked in JS on the spot; both the errors found that way and exceptions Java
//   throws itself reject the Promise.
// - Bitmap is a value object: it has a native object as soon as it is created, with no free /
//   attached distinction, and any activity can use it. Sizes are px (indices into the pixel data).
// - BitmapDrawable keeps its state only in JS; each time it is used on an attached view, a native
//   object is created on that activity (the appearance group's mechanism, see 30-appearance.js),
//   using that activity's density.
// - An animated image (AnimatedImageDrawable) has only the one native object that was decoded,
//   and like Bitmap it is a value object. Each place it is used on a view is a thin Drawable on
//   the native side (AnimatedImagePlace) that draws it: several views show the same frame and
//   play together.
// - ImageView's members are all states: they read back what was written; lengths are dp.
// - Encoding (compress) and reading / writing many pixels (getPixels, setPixels) also happen in the
//   background and return a Promise. Pixels cross as RGBA bytes, not premultiplied, sRGB, row by
//   row, like the Web's ImageData.data, whatever the bitmap's config. compress encodes the pixels
//   as they were at the call, and setPixels copies the data at the call. While one of the three is
//   working on a bitmap, recycle() is rejected.
// - Invalid input: what Web IDL cannot convert throws TypeError, out of range throws
//   RangeError, a misspelled enum name or color logs a warning and leaves the value unchanged
//   in a property position; using a recycled image, or reading or writing pixels of an image held
//   in GPU memory, throws InvalidStateError; writing to an immutable image throws
//   NoModificationAllowedError.
(function (ctx) {
  'use strict';

  const {
    Drawable,
    IGNORE,
    colorArgument,
    colorState,
    colorText,
    define,
    defineModel,
    defineModelSlot,
    defineModelState,
    defineNativeClass,
    defineViewState,
    describeValue,
    enumArgument,
    enumProperty,
    initModel,
    kHandle,
    kModel,
    kSubscribe,
    native,
    nativeCall,
    nativeCallAsync,
    nativeCallObject,
    nativeClassCallObject,
    nativeClassCallValue,
    nativeGet,
    nativeSet,
    parseColor,
    px,
    requireInstance,
    stateValue,
    subscribeNative,
    toInteger,
    toText,
  } = ctx;
  // Defined in 10-view.js and core's 23-fetch.js, attached to the global object
  const { View, Blob } = globalThis;

  // ---- Helpers ----

  const isObject = (v) => v !== null && (typeof v === 'object' || typeof v === 'function');

  function requireArgs(args, count, where) {
    if (args.length < count) {
      throw new TypeError(where + ': ' + count + ' argument' + (count > 1 ? 's' : '') + ' required, but only ' +
                          args.length + ' present.');
    }
  }
  function invalidState(message) {
    return new ctx.DOMException(message, 'InvalidStateError');
  }
  // Dictionary members: undefined counts as not given; a required one that is missing
  // throws TypeError
  function required(dict, key, where) {
    const v = dict[key];
    if (v === undefined) throw new TypeError(where + ': required member ' + key + ' is undefined.');
    return v;
  }
  function dictionary(v, where) {
    if (!isObject(v)) throw new TypeError(where + ': expected an object, got ' + describeValue(v));
    return v;
  }
  function toNumber(v, where) {
    const n = Number(v);
    if (!Number.isFinite(n)) throw new TypeError(where + ': expected a finite number, got ' + describeValue(v));
    return n;
  }
  // Integers: greater than 0, not less than 0
  function positiveInteger(v, where) {
    const n = toInteger(v, where);
    if (n <= 0) throw new RangeError(where + ': expected an integer greater than 0, got ' + n);
    return n;
  }
  function nonNegativeInteger(v, where) {
    const n = toInteger(v, where);
    if (n < 0) throw new RangeError(where + ': expected an integer not less than 0, got ' + n);
    return n;
  }
  function nonNegative(v, where) {
    const n = toNumber(v, where);
    if (n < 0) throw new RangeError(where + ': expected a number not less than 0, got ' + n);
    return n;
  }
  function unit(v, where) {
    const n = toNumber(v, where);
    if (n < 0 || n > 1) throw new RangeError(where + ': expected a number between 0 and 1, got ' + n);
    return n;
  }
  // Methods that return a Promise: errors found in the arguments also reject the Promise (per
  // Web IDL)
  function promised(fn) {
    try {
      return fn();
    } catch (err) {
      return Promise.reject(err);
    }
  }

  // Things only the runtime itself can create: the constructor recognizes this token
  const kFactory = Symbol('image');

  // ---- AImageDecoder ----
  //
  // Java's ImageDecoder. WebCodecs also has an ImageDecoder, so the names clash, and by the naming
  // rule it gets an A prefix

  // Where the image comes from: a path (in the project's assets/), a Blob, an ArrayBuffer, a typed
  // array (copied into a Blob). Each decode creates a source on the native side (Java's
  // ImageDecoder.Source), discarded after use and never handed to JS
  function sourceOf(input, where) {
    let path = null;
    let blob = null;
    if (typeof input === 'string') {
      path = input;
    } else if (input instanceof Blob && input[kHandle] !== undefined) {
      blob = input;
    } else if (input instanceof ArrayBuffer || ArrayBuffer.isView(input)) {
      blob = new Blob([input]);
    } else {
      throw new TypeError(where + ': expected a Blob, an ArrayBuffer, a typed array or a path in assets/, got ' +
                          describeValue(input));
    }
    const source = Object.create(null);
    const handle = native.construct('@imageSource', [path], [blob === null ? 0 : blob[kHandle]], source);
    if (!handle) throw new TypeError(where + ': cannot read the image');
    Object.defineProperty(source, kHandle, { value: handle });
    return source;
  }

  // Decoding settings, converted as a Web IDL dictionary: null / undefined is empty, and a member
  // that is undefined counts as not given. All sizes are px. Conflicting combinations are rejected
  // on the spot (Java only throws IllegalStateException at decode time)
  function settingsOf(options, where, drawable) {
    if (options == null) return {};
    if (!isObject(options)) throw new TypeError(where + ": parameter 2 is not of type 'object'.");
    const out = {};
    if (options.targetSize !== undefined) {
      const s = dictionary(options.targetSize, where + ': targetSize');
      out.targetSize = [positiveInteger(required(s, 'width', where + ': targetSize'), where + ': targetSize.width'),
                        positiveInteger(required(s, 'height', where + ': targetSize'), where + ': targetSize.height')];
    }
    if (options.targetSampleSize !== undefined) {
      if (out.targetSize !== undefined) {
        throw new TypeError(where + ': targetSize and targetSampleSize cannot both be given');
      }
      out.targetSampleSize = positiveInteger(options.targetSampleSize, where + ': targetSampleSize');
    }
    if (options.crop !== undefined) {
      const c = dictionary(options.crop, where + ': crop');
      const at = where + ': crop';
      out.crop = [
        nonNegativeInteger(required(c, 'x', at), at + '.x'),
        nonNegativeInteger(required(c, 'y', at), at + '.y'),
        positiveInteger(required(c, 'width', at), at + '.width'),
        positiveInteger(required(c, 'height', at), at + '.height'),
      ];
    }
    if (options.allocator !== undefined) out.allocator = enumArgument('imageAllocator', options.allocator, 'allocator');
    if (options.memorySizePolicy !== undefined) {
      out.memorySizePolicy = enumArgument('imageMemoryPolicy', options.memorySizePolicy, 'memorySizePolicy');
    }
    for (const key of ['mutableRequired', 'unpremultipliedRequired', 'decodeAsAlphaMaskEnabled']) {
      if (options[key] !== undefined) out[key] = Boolean(options[key]);
    }
    if (out.allocator === 'hardware' && out.mutableRequired === true) {
      throw new TypeError(where + ": a bitmap with allocator 'hardware' cannot be mutable");
    }
    if (out.allocator === 'hardware' && out.decodeAsAlphaMaskEnabled === true) {
      throw new TypeError(where + ": a bitmap with allocator 'hardware' cannot be an alpha mask");
    }
    if (drawable && out.mutableRequired === true) {
      throw new TypeError(where + ': a drawable cannot be decoded as mutable; use decodeBitmap()');
    }
    return out;
  }

  class AImageDecoder {
    constructor() {
      throw new TypeError('Illegal constructor: AImageDecoder cannot be constructed; ' +
                          'use AImageDecoder.decodeBitmap() or AImageDecoder.decodeDrawable()');
    }

    // Reads only the start of the image: width and height (px), type, whether it is animated. Does
    // not decode pixels
    static decodeHeader(input) {
      const where = "Failed to execute 'decodeHeader' on 'AImageDecoder'";
      return promised(() => {
        requireArgs(arguments, 1, where);
        return nativeCallAsync(sourceOf(input, where), 'decodeHeader', []).then((raw) => new ImageInfo(kFactory, raw));
      });
    }

    // Decodes to one Bitmap (the first frame for an animated image)
    static decodeBitmap(input, options) {
      const where = "Failed to execute 'decodeBitmap' on 'AImageDecoder'";
      return promised(() => {
        requireArgs(arguments, 1, where);
        const settings = settingsOf(options, where, false);
        return nativeCallAsync(sourceOf(input, where), 'decodeBitmap', [settings]);
      });
    }

    // Decodes to a Drawable: an AnimatedImageDrawable for an animated image, otherwise a
    // BitmapDrawable holding the decoded image
    static decodeDrawable(input, options) {
      const where = "Failed to execute 'decodeDrawable' on 'AImageDecoder'";
      return promised(() => {
        requireArgs(arguments, 1, where);
        const settings = settingsOf(options, where, true);
        return nativeCallAsync(sourceOf(input, where), 'decodeDrawable', [settings]).then((result) => {
          if (result instanceof Bitmap) return new BitmapDrawable(result);
          // The animated image's wrapper is created by the engine after the native object exists
          // (not through the constructor); add the Drawable record here
          if (result[kModel] === undefined) initModel(result);
          return result;
        });
      });
    }

    static isMimeTypeSupported(mimeType) {
      requireArgs(arguments, 1, "Failed to execute 'isMimeTypeSupported' on 'AImageDecoder'");
      return nativeClassCallValue('AImageDecoder', 'isMimeTypeSupported', [toText(mimeType)]);
    }
  }
  define(globalThis, 'AImageDecoder', AImageDecoder);

  // The result of decodeHeader: a snapshot with read-only fields
  class ImageInfo {
    #size;
    #mimeType;
    #isAnimated;

    constructor(token, raw) {
      if (token !== kFactory) {
        throw new TypeError('Illegal constructor: AImageDecoder.ImageInfo is created by AImageDecoder.decodeHeader()');
      }
      this.#size = Object.freeze({ width: raw.width, height: raw.height });
      this.#mimeType = raw.mimeType;
      this.#isAnimated = raw.isAnimated;
    }

    // { width, height }, px
    get size() { return this.#size; }
    get mimeType() { return this.#mimeType; }
    get isAnimated() { return this.#isAnimated; }
  }
  define(AImageDecoder, 'ImageInfo', ImageInfo);

  // ---- Bitmap: a value object ----

  // Which BitmapDrawables hold this image (weak references: a BitmapDrawable nobody uses is
  // collected). Used by recycle to check "is any attached view using it"
  const holders = new WeakMap();  // Bitmap -> Set<WeakRef<BitmapDrawable>>

  function hold(bitmap, d) {
    if (bitmap === null) return;
    let set = holders.get(bitmap);
    if (set === undefined) holders.set(bitmap, (set = new Set()));
    set.add(new WeakRef(d));
  }

  // Whether some attached view is using it: a BitmapDrawable holding it currently has a place (only
  // attached views have places)
  function displayed(bitmap) {
    const set = holders.get(bitmap);
    if (set === undefined) return false;
    let found = false;
    for (const ref of [...set]) {
      const d = ref.deref();
      if (d === undefined || stateValue(d, 'bitmap') !== bitmap) {
        set.delete(ref);
        continue;
      }
      if (d[kModel].places.size > 0) found = true;
    }
    return found;
  }

  function infoOf(bitmap) {
    return nativeGet(bitmap, '@info');
  }
  function requireUsable(bitmap, where) {
    if (infoOf(bitmap).isRecycled) throw invalidState(where + ': the bitmap has been recycled');
  }
  // Reading pixels: not recycled, not held in GPU memory
  function requireReadable(info, where) {
    if (info.isRecycled) throw invalidState(where + ': the bitmap has been recycled');
    if (info.config === 'hardware') {
      throw invalidState(where + ": the pixels of a bitmap with config 'hardware' are not readable");
    }
  }
  // Writing pixels: also mutable
  function requireWritable(info, where) {
    if (info.isRecycled) throw invalidState(where + ': the bitmap has been recycled');
    if (info.config === 'hardware') {
      throw invalidState(where + ": the pixels of a bitmap with config 'hardware' cannot be changed");
    }
    if (!info.isMutable) {
      throw new ctx.DOMException(where + ': the bitmap is immutable; copy({ isMutable: true }) it first',
                                 'NoModificationAllowedError');
    }
  }

  // An area of the bitmap, { x, y, width, height } in px, as [x, y, width, height]. null /
  // undefined is the whole bitmap (null is returned; the size is only known after the bitmap's
  // state is checked)
  function areaArgument(rect, where) {
    if (rect == null) return null;
    const at = where + ': rect';
    if (!isObject(rect)) throw new TypeError(at + ': expected an object { x, y, width, height }, got ' + describeValue(rect));
    return [
      toInteger(required(rect, 'x', at), at + '.x'),
      toInteger(required(rect, 'y', at), at + '.y'),
      positiveInteger(required(rect, 'width', at), at + '.width'),
      positiveInteger(required(rect, 'height', at), at + '.height'),
    ];
  }
  function areaInside(area, info, where) {
    if (area === null) return [0, 0, info.width, info.height];
    const [x, y, width, height] = area;
    if (x < 0 || y < 0 || x + width > info.width || y + height > info.height) {
      throw new RangeError(where + ': the area (' + x + ', ' + y + ', ' + width + ' × ' + height +
                           ') is outside the bitmap (' + info.width + ' × ' + info.height + ')');
    }
    return area;
  }

  // Bitmaps that getPixels, setPixels or compress is working on, and how many such calls. recycle()
  // is rejected while there are any: the background thread is still using the pixels
  const working = new WeakMap();  // Bitmap -> number
  function track(bitmap, promise) {
    working.set(bitmap, (working.get(bitmap) || 0) + 1);
    const done = () => {
      const n = working.get(bitmap) - 1;
      if (n === 0) working.delete(bitmap);
      else working.set(bitmap, n);
    };
    return promise.then((v) => { done(); return v; }, (err) => { done(); throw err; });
  }

  // Bitmap.createBitmap({ width, height, config }): a blank bitmap, all transparent, mutable
  function blankBitmap(options, where) {
    const o = dictionary(options, where);
    const width = positiveInteger(required(o, 'width', where), where + ': width');
    const height = positiveInteger(required(o, 'height', where), where + ': height');
    const config = o.config === undefined ? 'argb8888' : enumArgument('bitmapConfig', o.config, where + ': config');
    if (config === 'hardware') {
      throw new TypeError(where + ": a blank bitmap cannot have config 'hardware' (it would have no pixels to " +
                          "write); create it with another config and copy({ config: 'hardware' }) it");
    }
    return nativeClassCallObject('Bitmap', 'createBitmap', [width, height, config]);
  }
  function requireBitmap(v, where) {
    return requireInstance(v, Bitmap, where);
  }
  // Nullable Bitmap argument: must not be recycled
  function bitmapOrNull(v, where) {
    if (v == null) return null;
    requireBitmap(v, where);
    requireUsable(v, where);
    return v;
  }

  class Bitmap {
    constructor() {
      throw new TypeError('Illegal constructor: Bitmap is created by AImageDecoder.decodeBitmap(), ' +
                          'Bitmap.createScaledBitmap() or Bitmap.createBitmap()');
    }

    // Reads one pixel, as a color string. Coordinates are px
    getPixel(x, y) {
      const where = "Failed to execute 'getPixel' on 'Bitmap'";
      requireArgs(arguments, 2, where);
      const px = toInteger(x, where);
      const py = toInteger(y, where);
      const info = infoOf(this);
      if (info.isRecycled) throw invalidState(where + ': the bitmap has been recycled');
      if (info.config === 'hardware') {
        throw invalidState(where + ": the pixels of a bitmap with config 'hardware' are not readable");
      }
      if (px < 0 || px >= info.width || py < 0 || py >= info.height) {
        throw new RangeError(where + ': (' + px + ', ' + py + ') is outside the bitmap (' + info.width + ' × ' +
                             info.height + ')');
      }
      return colorText(nativeCall(this, 'getPixel', [px, py]));
    }

    // Writes one pixel. The color is a CSS color string, written as is (not premultiplied). The
    // bitmap must be mutable
    setPixel(x, y, color) {
      const where = "Failed to execute 'setPixel' on 'Bitmap'";
      requireArgs(arguments, 3, where);
      const px = toInteger(x, where);
      const py = toInteger(y, where);
      const argb = colorArgument(where, color);
      const info = infoOf(this);
      requireWritable(info, where);
      if (px < 0 || px >= info.width || py < 0 || py >= info.height) {
        throw new RangeError(where + ': (' + px + ', ' + py + ') is outside the bitmap (' + info.width + ' × ' +
                             info.height + ')');
      }
      nativeCall(this, 'setPixel', [px, py, argb]);
    }

    // Fills the whole bitmap with one color. The bitmap must be mutable
    eraseColor(color) {
      const where = "Failed to execute 'eraseColor' on 'Bitmap'";
      requireArgs(arguments, 1, where);
      const argb = colorArgument(where, color);
      requireWritable(infoOf(this), where);
      nativeCall(this, 'eraseColor', [argb]);
    }

    // Reads the pixels of an area (the whole bitmap without rect) in the background: RGBA, one byte
    // per channel, not premultiplied, sRGB, row by row. Each call gives a new array
    getPixels(rect) {
      const where = "Failed to execute 'getPixels' on 'Bitmap'";
      return promised(() => {
        const area = areaArgument(rect, where);
        const info = infoOf(this);
        requireReadable(info, where);
        return track(this, nativeCallAsync(this, 'getPixels', areaInside(area, info, where)))
          .then((buffer) => new Uint8ClampedArray(buffer));
      });
    }

    // Writes the pixels of an area (the whole bitmap without rect) in the background. data is in
    // getPixels' format and holds exactly width × height × 4 bytes; it is copied at the call
    setPixels(data, rect) {
      const where = "Failed to execute 'setPixels' on 'Bitmap'";
      return promised(() => {
        requireArgs(arguments, 1, where);
        if (!(data instanceof Uint8ClampedArray || data instanceof Uint8Array)) {
          throw new TypeError(where + ': data: expected a Uint8ClampedArray or a Uint8Array, got ' + describeValue(data));
        }
        const area = areaArgument(rect, where);
        const info = infoOf(this);
        requireWritable(info, where);
        const [x, y, width, height] = areaInside(area, info, where);
        const expected = width * height * 4;
        if (data.length !== expected) {
          throw new RangeError(where + ': data holds ' + data.length + ' bytes, but the area (' + width + ' × ' +
                               height + ') needs ' + expected + ' (width × height × 4)');
        }
        // A Blob holds a copy of the bytes on the native side: changing data afterwards changes
        // nothing
        return track(this, nativeCallAsync(this, 'setPixels', [x, y, width, height, new Blob([data])]))
          .then(() => undefined);
      });
    }

    // A new bitmap with the same pixels. config defaults to this one's, isMutable to false
    copy(options) {
      const where = "Failed to execute 'copy' on 'Bitmap'";
      let config;
      let isMutable = false;
      if (options != null) {
        if (!isObject(options)) throw new TypeError(where + ": parameter 1 is not of type 'object'.");
        if (options.config !== undefined) config = enumArgument('bitmapConfig', options.config, where + ': config');
        if (options.isMutable !== undefined) isMutable = Boolean(options.isMutable);
      }
      const info = infoOf(this);
      if (info.isRecycled) throw invalidState(where + ': the bitmap has been recycled');
      if (config === undefined) config = info.config === null ? 'argb8888' : info.config;
      if (config === 'hardware' && isMutable) {
        throw new TypeError(where + ": a bitmap with config 'hardware' cannot be mutable; give another config");
      }
      return nativeCallObject(this, 'copy', [config, isMutable]);
    }

    // Encodes the pixels at the call to a file in the background: a Blob whose type is the format's
    // MIME type. quality is an integer 0–100 (decimal truncated toward zero), default 92, and only
    // matters for 'jpeg' and 'webpLossy'
    compress(options) {
      const where = "Failed to execute 'compress' on 'Bitmap'";
      return promised(() => {
        requireArgs(arguments, 1, where);
        const o = dictionary(options, where);
        const format = enumArgument('bitmapCompressFormat', required(o, 'format', where), where + ': format');
        let quality = 92;
        if (o.quality !== undefined) {
          quality = toInteger(o.quality, where + ': quality');
          if (quality < 0 || quality > 100) {
            throw new RangeError(where + ': quality: expected an integer between 0 and 100, got ' + quality);
          }
        }
        requireUsable(this, where);
        // For WEBP_LOSSLESS 100 is how hard to try (smallest file); PNG ignores it
        const lossy = format === 'jpeg' || format === 'webpLossy';
        return track(this, nativeCallAsync(this, 'compress', [format, lossy ? quality : 100]));
      });
    }

    // Frees the memory the pixels take right away. Rejected if an attached view is still using it
    // (Java does not reject, and the whole app crashes when the system draws it), or while
    // getPixels, setPixels or compress is working on it. Calling it again after recycling does
    // nothing
    recycle() {
      if (working.has(this)) {
        throw invalidState("Failed to execute 'recycle' on 'Bitmap': getPixels(), setPixels() or compress() " +
                           'has not finished with the bitmap');
      }
      if (displayed(this)) {
        throw invalidState("Failed to execute 'recycle' on 'Bitmap': the bitmap is displayed by a view " +
                           'that is attached to an activity');
      }
      nativeCall(this, 'recycle', []);
    }

    // Scales to a new image. filter is whether to interpolate when scaling, default true. For an
    // immutable image whose size does not change, Java hands back the original as is
    static createScaledBitmap(src, options) {
      const where = "Failed to execute 'createScaledBitmap' on 'Bitmap'";
      requireArgs(arguments, 2, where);
      requireBitmap(src, where);
      if (!isObject(options)) throw new TypeError(where + ": parameter 2 is not of type 'object'.");
      const width = positiveInteger(required(options, 'width', where), where + ': width');
      const height = positiveInteger(required(options, 'height', where), where + ': height');
      const filter = options.filter === undefined ? true : Boolean(options.filter);
      requireUsable(src, where);
      return nativeCallObject(src, 'createScaledBitmap', [width, height, filter]);
    }

    // Two forms: createBitmap(src, { x, y, width, height }) crops a region from the original (px);
    // createBitmap({ width, height, config }) creates a blank bitmap
    static createBitmap(src, options) {
      const where = "Failed to execute 'createBitmap' on 'Bitmap'";
      requireArgs(arguments, 1, where);
      if (!(src instanceof Bitmap)) return blankBitmap(src, where);
      requireArgs(arguments, 2, where);
      if (!isObject(options)) throw new TypeError(where + ": parameter 2 is not of type 'object'.");
      const x = nonNegativeInteger(required(options, 'x', where), where + ': x');
      const y = nonNegativeInteger(required(options, 'y', where), where + ': y');
      const width = positiveInteger(required(options, 'width', where), where + ': width');
      const height = positiveInteger(required(options, 'height', where), where + ': height');
      const info = infoOf(src);
      if (info.isRecycled) throw invalidState(where + ': the bitmap has been recycled');
      if (x + width > info.width || y + height > info.height) {
        throw new RangeError(where + ': the area (' + x + ', ' + y + ', ' + width + ' × ' + height +
                             ') is outside the bitmap (' + info.width + ' × ' + info.height + ')');
      }
      return nativeCallObject(src, 'createBitmap', [x, y, width, height]);
    }
  }
  // Read-only: all facts about the image itself, read from native
  for (const name of ['width', 'height', 'config', 'byteCount', 'allocationByteCount', 'isMutable',
                      'isPremultiplied', 'hasAlpha', 'isRecycled']) {
    Object.defineProperty(Bitmap.prototype, name, {
      get() { return nativeGet(this, name); },
      enumerable: false,
      configurable: true,
    });
  }
  // Pixels per inch: BitmapDrawable uses it together with the activity's density to work out how
  // big the image is on screen. null means not set (one pixel is one pixel on screen)
  Object.defineProperty(Bitmap.prototype, 'density', {
    get() { return nativeGet(this, 'density'); },
    set(v) { nativeSet(this, 'density', v == null ? null : positiveInteger(v, 'density')); },
    enumerable: false,
    configurable: true,
  });
  defineNativeClass('Bitmap', Bitmap);

  // ---- BitmapDrawable: state kept only in JS ----

  class BitmapDrawable extends Drawable {
    // bitmap may be null (draws nothing)
    constructor(bitmap) {
      const where = "Failed to construct 'BitmapDrawable'";
      requireArgs(arguments, 1, where);
      const b = bitmapOrNull(bitmap, where);
      super();
      this[kModel].values.set('bitmap', b);
      hold(b, this);
    }
  }
  defineNativeClass('BitmapDrawable', BitmapDrawable);
  // Each place converts the image size using that activity's density (dpi): at 160 dpi one pixel of
  // the image is 1 dp
  defineModel(BitmapDrawable, {
    nativeClass: 'BitmapDrawable',
    construct: (d, page) => [stateValue(d, 'bitmap'), Math.round(page.density * 160)],
  });
  // The image: given at construction, and can be replaced (Java's setBitmap only exists from
  // Android 12; here replacing it rebuilds that place, so it works on 11 too)
  defineModelState(BitmapDrawable, 'bitmap', {
    order: 100,
    initial: null,
    convert: (v, what) => bitmapOrNull(v, what),
    after: (d, value) => hold(value, d),
    apply: () => {},  // it is a constructor argument
    rebuild: () => true,
  });
  // Tiling: 'clamp' | 'repeat' | 'mirror' | 'decal' (Android 12 and later); null means no tiling
  for (const [name, order] of [['tileModeX', 110], ['tileModeY', 111]]) {
    defineModelState(BitmapDrawable, name, {
      order,
      initial: null,
      convert: (v, what) => (v == null ? null : enumProperty('bitmapTileMode', v, what)),
      apply: (standIn, value) => nativeSet(standIn, name, value),
    });
  }
  // Whether to interpolate when scaling
  defineModelState(BitmapDrawable, 'isFilterBitmap', {
    order: 120,
    initial: true,
    convert: (v) => Boolean(v),
    apply: (standIn, value) => nativeSet(standIn, 'isFilterBitmap', value),
  });

  // ---- AnimatedImageDrawable: a value object with only the one decoded native object ----

  const animationEvents = new Set(['animationstart', 'animationend']);

  class AnimatedImageDrawable extends Drawable {
    constructor() {
      throw new TypeError('Illegal constructor: AnimatedImageDrawable is created by AImageDecoder.decodeDrawable()');
    }

    // How many more times to repeat after playing once; 'infinite' plays forever. The default is
    // what the file says
    get repeatCount() { return nativeGet(this, 'repeatCount'); }
    set repeatCount(v) {
      if (typeof v === 'string') {
        const name = enumProperty('repeatCount', v, 'repeatCount');
        if (name !== IGNORE) nativeSet(this, 'repeatCount', name);
        return;
      }
      nativeSet(this, 'repeatCount', nonNegativeInteger(v, 'repeatCount'));
    }

    get isRunning() { return nativeGet(this, 'isRunning'); }

    // Start and stop playing. Can be called even when not used on a view; it only actually moves
    // when the system draws it
    start() { nativeCall(this, 'start', []); }
    stop() { nativeCall(this, 'stop', []); }

    [kSubscribe](type, on) {
      if (animationEvents.has(type)) subscribeNative(this, type, on);
    }
  }
  defineNativeClass('AnimatedImageDrawable', AnimatedImageDrawable);
  // Each place is a thin Drawable on the native side that draws this animated image (it is the
  // constructor argument)
  defineModel(AnimatedImageDrawable, {
    nativeClass: '@animatedImagePlace',
    construct: (d) => [d],
  });

  // ---- ImageView ----

  class ImageView extends View {}
  defineNativeClass('ImageView', ImageView);

  // The Drawable to display (BitmapDrawable, an animated image, or another Drawable); null
  // displays nothing
  defineModelSlot(ImageView, 'drawable', {
    order: 600,
    Cls: Drawable,
    set: (standIn, d) => nativeCall(standIn, 'setImageDrawable', [d]),
  });
  // Sizes itself to the image's aspect ratio. Java's setAdjustViewBounds(true) changes scaleType to
  // fitCenter (measured), so after setting it, scaleType is set back to the JS value
  defineViewState(ImageView, 'adjustViewBounds', {
    order: 610,
    initial: false,
    convert: (v) => Boolean(v),
    apply: (standIn, value, page, view) => {
      nativeSet(standIn, 'adjustViewBounds', value);
      nativeSet(standIn, 'scaleType', view.scaleType);
    },
  });
  defineViewState(ImageView, 'scaleType', {
    order: 611,
    initial: 'fitCenter',
    convert: (v, what) => enumProperty('scaleType', v, what),
    apply: (standIn, value) => nativeSet(standIn, 'scaleType', value),
  });
  // Maximum width and height, dp; null is unlimited. Only takes effect with adjustViewBounds (same
  // as Java)
  for (const [name, order] of [['maxWidth', 620], ['maxHeight', 621]]) {
    defineViewState(ImageView, name, {
      order,
      initial: null,
      units: 'dp',
      convert: (v, what) => (v == null ? null : nonNegative(v, what)),
      apply: (standIn, value, page) => nativeSet(standIn, name, value === null ? null : px(page, value)),
    });
  }
  // The image's opacity, 0–1 (Java uses 0–255)
  defineViewState(ImageView, 'imageAlpha', {
    order: 630,
    initial: 1,
    convert: (v, what) => unit(v, what),
    apply: (standIn, value) => nativeSet(standIn, 'imageAlpha', Math.round(value * 255)),
  });
  defineViewState(ImageView, 'cropToPadding', {
    order: 640,
    initial: false,
    convert: (v) => Boolean(v),
    apply: (standIn, value) => nativeSet(standIn, 'cropToPadding', value),
  });
  // Tints the image: null, or { color, mode }. mode is a blend mode (PorterDuff.Mode in camelCase),
  // default 'srcAtop' (same as Java's one-argument setColorFilter). Reads back a frozen copy with
  // mode filled in
  defineViewState(ImageView, 'colorFilter', {
    order: 650,
    initial: null,
    convert: (v, what) => {
      if (v == null) return null;
      if (!isObject(v)) throw new TypeError(what + ': expected an object { color, mode } or null, got ' + describeValue(v));
      const color = colorState(required(v, 'color', what), what);
      if (color === IGNORE) return IGNORE;
      const mode = v.mode === undefined ? 'srcAtop' : enumProperty('porterDuffMode', v.mode, what + '.mode');
      if (mode === IGNORE) return IGNORE;
      return Object.freeze({ color, mode });
    },
    apply: (standIn, value) => nativeCall(standIn, '@colorFilter',
                                          value === null ? [null, null] : [parseColor(value.color), value.mode]),
  });
})
