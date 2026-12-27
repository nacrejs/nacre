// AImageDecoder, AnimatedImageDrawable EventTarget support, and Bitmap bulk pixel access.
(function (ctx) {
  'use strict';

  const {
    Event,
    application,
    define,
    describeValue,
    nativeCallAsync,
  } = ctx;

  const {
    AImageDecoder,
    AnimatedImageDrawable,
    Bitmap,
    Rect,
  } = globalThis;

  // ---------- 1. AImageDecoder & AImageDecoder.ImageInfo ----------

  const kInfo = Symbol('imageInfo');

  class ImageInfo {
    constructor(token, data) {
      if (token !== kInfo) {
        throw new TypeError('Illegal constructor: AImageDecoder.ImageInfo cannot be constructed directly');
      }
      Object.defineProperty(this, kInfo, { value: data });
    }
    get width() { return this[kInfo].width; }
    get height() { return this[kInfo].height; }
    get mimeType() { return this[kInfo].mimeType; }
    get isAnimated() { return this[kInfo].isAnimated; }
    get colorSpace() { return this[kInfo].colorSpaceName; }
  }
  define(AImageDecoder, 'ImageInfo', ImageInfo);

  function normalizeSource(source) {
    if (typeof source === 'string') {
      if (source.length === 0) {
        throw new TypeError('AImageDecoder: source path must not be empty');
      }
      return source;
    }
    if (source instanceof globalThis.Blob) {
      return source;
    }
    if (source instanceof ArrayBuffer || ArrayBuffer.isView(source)) {
      return new globalThis.Blob([source]);
    }
    throw new TypeError(
      'AImageDecoder: source must be a string, Blob, ArrayBuffer, or ArrayBufferView, got ' +
      describeValue(source),
    );
  }

  function normalizeCrop(crop) {
    if (crop === undefined || crop === null) return undefined;
    if (crop instanceof Rect) {
      return { left: crop.left, top: crop.top, right: crop.right, bottom: crop.bottom };
    }
    if (typeof crop !== 'object') {
      throw new TypeError('AImageDecoder options.crop must be a Rect or { left, top, right, bottom }');
    }
    return { left: crop.left, top: crop.top, right: crop.right, bottom: crop.bottom };
  }

  function normalizeDecodeOptions(options) {
    if (options === undefined || options === null) return '{}';
    if (typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError('AImageDecoder: options must be an object, got ' + describeValue(options));
    }
    const out = {};
    if (options.targetSize !== undefined) out.targetSize = options.targetSize;
    if (options.targetSampleSize !== undefined) out.targetSampleSize = options.targetSampleSize;
    if (options.crop !== undefined) out.crop = normalizeCrop(options.crop);
    if (options.allocator !== undefined) out.allocator = options.allocator;
    if (options.memorySizePolicy !== undefined) out.memorySizePolicy = options.memorySizePolicy;
    if (options.mutable !== undefined) out.mutable = options.mutable;
    if (options.unpremultiplied !== undefined) out.unpremultiplied = options.unpremultiplied;
    if (options.decodeAsAlphaMask !== undefined) out.decodeAsAlphaMask = options.decodeAsAlphaMask;
    return JSON.stringify(out);
  }

  define(AImageDecoder, 'decodeHeader', async function decodeHeader(source) {
    const src = normalizeSource(source);
    const info = await nativeCallAsync(application, '@decodeHeader', [src]);
    return new ImageInfo(kInfo, info);
  });

  define(AImageDecoder, 'decodeBitmap', async function decodeBitmap(source, options) {
    const src = normalizeSource(source);
    const optsJson = normalizeDecodeOptions(options);
    return nativeCallAsync(application, '@decodeBitmap', [src, optsJson]);
  });

  define(AImageDecoder, 'decodeDrawable', async function decodeDrawable(source, options) {
    const src = normalizeSource(source);
    const optsJson = normalizeDecodeOptions(options);
    return nativeCallAsync(application, '@decodeDrawable', [src, optsJson]);
  });

  // ---------- 2. Bitmap.getPixels / Bitmap.setPixels ----------

  const bitmapPtr = Bitmap.prototype._ptr;
  delete Bitmap.prototype._ptr;

  function parsePixelRect(rect) {
    if (rect === undefined || rect === null) {
      return [false, 0, 0, 0, 0];
    }
    if (typeof rect !== 'object') {
      throw new TypeError('Bitmap pixels rect must be a Rect or an object, got ' + describeValue(rect));
    }
    let x;
    let y;
    let w;
    let h;
    if (rect instanceof Rect ||
        ('left' in rect && 'top' in rect && 'right' in rect && 'bottom' in rect)) {
      if (typeof rect.left !== 'number' || typeof rect.top !== 'number' ||
          typeof rect.right !== 'number' || typeof rect.bottom !== 'number') {
        throw new TypeError('Bitmap pixels rect must have numeric left, top, right, bottom');
      }
      x = rect.left;
      y = rect.top;
      w = rect.right - rect.left;
      h = rect.bottom - rect.top;
    } else if ('x' in rect || 'y' in rect ||
               typeof rect.width === 'number' || typeof rect.height === 'number') {
      if (typeof rect.x !== 'number' || typeof rect.y !== 'number' ||
          typeof rect.width !== 'number' || typeof rect.height !== 'number') {
        throw new TypeError('Bitmap pixels rect must have numeric x, y, width, height');
      }
      x = rect.x;
      y = rect.y;
      w = rect.width;
      h = rect.height;
    } else {
      throw new TypeError('Bitmap pixels rect must be a Rect or { x, y, width, height }');
    }
    if (!Number.isInteger(x) || !Number.isInteger(y) ||
        !Number.isInteger(w) || !Number.isInteger(h)) {
      throw new RangeError('Bitmap pixels rect coordinates and dimensions must be integers');
    }
    return [true, x, y, w, h];
  }

  define(Bitmap.prototype, 'getPixels', async function getPixels(rect) {
    if (!(this instanceof Bitmap)) {
      throw new TypeError('getPixels: Illegal invocation');
    }
    const id = bitmapPtr.call(this);
    const [hasRect, x, y, w, h] = parsePixelRect(rect);
    const buffer = await nativeCallAsync(application, '@bitmapGetPixels', [id, hasRect, x, y, w, h]);
    return new Uint8ClampedArray(buffer);
  });

  define(Bitmap.prototype, 'setPixels', async function setPixels(data, rect) {
    if (!(this instanceof Bitmap)) {
      throw new TypeError('setPixels: Illegal invocation');
    }
    if (!(data instanceof ArrayBuffer) && !ArrayBuffer.isView(data)) {
      throw new TypeError('setPixels: data must be a Uint8ClampedArray, ArrayBufferView, or ArrayBuffer');
    }
    const id = bitmapPtr.call(this);
    const [hasRect, x, y, w, h] = parsePixelRect(rect);
    const blob = new globalThis.Blob([data]);
    await nativeCallAsync(application, '@bitmapSetPixels', [id, blob, hasRect, x, y, w, h]);
  });

  // ---------- 3. AnimatedImageDrawable EventTarget support ----------

  const nativeSubscribeAnimated = AnimatedImageDrawable.prototype._subscribe;
  delete AnimatedImageDrawable.prototype._subscribe;

  const animatedMap = new WeakMap();
  const isNativeAnimEvent = (type) => type === 'animationstart' || type === 'animationend';

  function getAnimMap(target) {
    let map = animatedMap.get(target);
    if (!map) {
      map = new Map();
      animatedMap.set(target, map);
    }
    return map;
  }

  function nativeCount(map) {
    let count = 0;
    for (const [type, list] of map) {
      if (isNativeAnimEvent(type) && list.length > 0) count++;
    }
    return count;
  }

  function dispatchAnimatedEvent(target, event) {
    const map = animatedMap.get(target);
    if (!map) return !event.defaultPrevented;
    const list = map.get(event.type);
    if (!list || list.length === 0) return !event.defaultPrevented;
    Object.defineProperty(event, 'target', { value: target, configurable: true, enumerable: true });
    Object.defineProperty(event, 'currentTarget', { value: target, configurable: true, enumerable: true });
    const snapshot = list.slice();
    for (const entry of snapshot) {
      if (entry.removed) continue;
      if (entry.once) {
        const idx = list.indexOf(entry);
        if (idx >= 0) {
          entry.removed = true;
          list.splice(idx, 1);
          if (list.length === 0) {
            map.delete(event.type);
            if (isNativeAnimEvent(event.type)) {
              nativeSubscribeAnimated.call(target, event.type, false);
            }
          }
        }
      }
      try {
        entry.cb.call(target, event);
      } catch (err) {
        console.error(err);
      }
    }
    return !event.defaultPrevented;
  }

  define(AnimatedImageDrawable.prototype, 'addEventListener', function addEventListener(type, callback, options) {
    if (!(this instanceof AnimatedImageDrawable)) {
      throw new TypeError('addEventListener: Illegal invocation');
    }
    if (arguments.length < 2) {
      throw new TypeError("Failed to execute 'addEventListener': 2 arguments required.");
    }
    if (callback === null || callback === undefined) return;
    if (typeof callback !== 'function') {
      throw new TypeError("Failed to execute 'addEventListener': parameter 2 is not of type 'Function'.");
    }
    const t = String(type);
    const once = Boolean(options && typeof options === 'object' && options.once);
    const map = getAnimMap(this);
    let list = map.get(t);
    if (!list) {
      const prevNative = nativeCount(map);
      list = [];
      map.set(t, list);
      if (isNativeAnimEvent(t)) {
        if (prevNative === 0) {
          const ref = new WeakRef(this);
          nativeSubscribeAnimated.call(this, t, true, (evType) => {
            const self = ref.deref();
            if (self) dispatchAnimatedEvent(self, new Event(evType));
          });
        } else {
          nativeSubscribeAnimated.call(this, t, true);
        }
      }
    }
    if (!list.some((e) => e.cb === callback)) {
      list.push({ cb: callback, once, removed: false });
    }
  });

  define(AnimatedImageDrawable.prototype, 'removeEventListener', function removeEventListener(type, callback) {
    if (!(this instanceof AnimatedImageDrawable)) {
      throw new TypeError('removeEventListener: Illegal invocation');
    }
    if (callback === null || callback === undefined) return;
    const t = String(type);
    const map = animatedMap.get(this);
    if (!map) return;
    const list = map.get(t);
    if (!list) return;
    const idx = list.findIndex((e) => e.cb === callback);
    if (idx < 0) return;
    list[idx].removed = true;
    list.splice(idx, 1);
    if (list.length === 0) {
      map.delete(t);
      if (isNativeAnimEvent(t)) {
        nativeSubscribeAnimated.call(this, t, false);
      }
    }
  });

  define(AnimatedImageDrawable.prototype, 'dispatchEvent', function dispatchEvent(event) {
    if (!(this instanceof AnimatedImageDrawable)) {
      throw new TypeError('dispatchEvent: Illegal invocation');
    }
    if (!(event instanceof Event)) {
      throw new TypeError("Failed to execute 'dispatchEvent': parameter 1 is not of type 'Event'.");
    }
    return dispatchAnimatedEvent(this, event);
  });
})
