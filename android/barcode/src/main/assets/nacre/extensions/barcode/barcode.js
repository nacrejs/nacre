// JS half of @nacrejs/android-barcode: BarcodeDetectEvent, BarcodePreviewView, BarcodeScanner.
// Native implementation lives in android/barcode/ (BarcodeDomain.kt, BarcodePreviewSession.kt).
(function (ctx) {
  'use strict';

  const {
    constructNative,
    define,
    defineEventClass,
    defineNativeClass,
    describeValue,
    enumProperty,
    IGNORE,
    kSubscribe,
    nativeCallAsync,
    nativeClassObject,
    nativeGet,
    nativeOnly,
    nativeSet,
    requireInstance,
    subscribeNative,
  } = ctx;
  const { View, Bitmap, Event } = globalThis;

  const VALID_FORMATS = new Set([
    'code128', 'code39', 'code93', 'codabar',
    'ean13', 'ean8', 'itf', 'upca', 'upce',
    'qrCode', 'pdf417', 'aztec', 'dataMatrix',
  ]);
  const VALID_ROTATIONS = new Set([0, 90, 180, 270]);
  const PREVIEW_EVENTS = new Set(['start', 'stop', 'detect', 'error']);

  function promising(fn) {
    try {
      return Promise.resolve(fn());
    } catch (err) {
      return Promise.reject(err);
    }
  }

  function decodeBase64Bytes(b64) {
    if (b64 == null) return null;
    const bin = globalThis.atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function normalizeBarcode(raw) {
    if (raw == null || typeof raw !== 'object') return raw;
    const rawBytes = raw.rawBytes instanceof Uint8Array
      ? raw.rawBytes
      : decodeBase64Bytes(raw.rawBytesBase64);
    const box = raw.boundingBox == null
      ? null
      : Object.freeze({
          left: raw.boundingBox.left,
          top: raw.boundingBox.top,
          right: raw.boundingBox.right,
          bottom: raw.boundingBox.bottom,
        });
    const corners = Array.isArray(raw.cornerPoints)
      ? Object.freeze(raw.cornerPoints.map((p) => Object.freeze({ x: p.x, y: p.y })))
      : null;
    return Object.freeze({
      format: raw.format,
      valueType: raw.valueType,
      rawValue: raw.rawValue ?? null,
      rawBytes,
      displayValue: raw.displayValue ?? null,
      boundingBox: box,
      cornerPoints: corners,
    });
  }

  function normalizeFormats(value, where) {
    if (value == null) return null;
    if (!Array.isArray(value)) {
      throw new TypeError(where + ': formats must be an array of BarcodeFormat strings or null, got ' + describeValue(value));
    }
    if (value.length === 0) {
      throw new TypeError(where + ': formats must not be empty; pass null to detect all formats');
    }
    const out = [];
    const seen = new Set();
    for (const item of value) {
      if (typeof item !== 'string' || !VALID_FORMATS.has(item)) {
        throw new TypeError(where + ': unknown BarcodeFormat ' + describeValue(item));
      }
      if (!seen.has(item)) {
        seen.add(item);
        out.push(item);
      }
    }
    return Object.freeze(out);
  }

  function normalizeZoom(value, where) {
    const n = Number(value);
    if (!Number.isFinite(n) || n <= 0) {
      throw new TypeError(where + ': zoomRatio must be a finite positive number, got ' + describeValue(value));
    }
    return n;
  }

  // ---- BarcodeDetectEvent ----

  const BarcodeDetectEvent = defineEventClass('BarcodeDetectEvent', Event, {
    barcodes: [(v) => {
      if (!Array.isArray(v)) throw new TypeError('BarcodeDetectEvent: init.barcodes must be an array');
      return Object.freeze(v.map(normalizeBarcode));
    }, () => Object.freeze([])],
  });

  // ---- BarcodePreviewView ----

  class BarcodePreviewView extends View {
    constructor(activity) {
      super();
      constructNative(this, new.target, 'BarcodePreviewView', [activity]);
    }

    get scaleType() { return nativeGet(this, 'scaleType'); }
    set scaleType(v) {
      const val = enumProperty('barcodePreviewScaleType', v, 'scaleType');
      if (val !== IGNORE) nativeSet(this, 'scaleType', val);
    }

    get lensFacing() { return nativeGet(this, 'lensFacing'); }
    set lensFacing(v) {
      const val = enumProperty('barcodeLensFacing', v, 'lensFacing');
      if (val !== IGNORE) nativeSet(this, 'lensFacing', val);
    }

    get formats() { return nativeGet(this, 'formats'); }
    set formats(v) {
      const normalized = normalizeFormats(v, 'formats');
      nativeSet(this, 'formats', normalized === null ? null : Array.from(normalized));
    }

    get scanning() { return Boolean(nativeGet(this, 'scanning')); }
    set scanning(v) { nativeSet(this, 'scanning', Boolean(v)); }

    get torch() { return Boolean(nativeGet(this, 'torch')); }
    set torch(v) { nativeSet(this, 'torch', Boolean(v)); }

    get zoomRatio() { return nativeGet(this, 'zoomRatio'); }
    set zoomRatio(v) { nativeSet(this, 'zoomRatio', normalizeZoom(v, 'zoomRatio')); }

    get running() {
      return Boolean(nativeGet(this, 'running'));
    }
    get hasTorch() {
      return Boolean(nativeGet(this, 'hasTorch'));
    }
    get minZoomRatio() {
      return nativeGet(this, 'minZoomRatio');
    }
    get maxZoomRatio() {
      return nativeGet(this, 'maxZoomRatio');
    }

    start() {
      return promising(() => nativeCallAsync(this, 'start', []));
    }

    stop() {
      return promising(() => nativeCallAsync(this, 'stop', []));
    }

    focusAt(x, y) {
      return promising(() => {
        if (arguments.length < 2) {
          throw new TypeError('focusAt: 2 arguments required, but only ' + arguments.length + ' present.');
        }
        const nx = Number(x);
        const ny = Number(y);
        if (!Number.isFinite(nx) || !Number.isFinite(ny)) {
          throw new TypeError('focusAt: x and y must be finite numbers');
        }
        return nativeCallAsync(this, 'focusAt', [nx, ny]);
      });
    }

    [kSubscribe](type, on) {
      if (PREVIEW_EVENTS.has(type)) {
        subscribeNative(this, type, on);
      } else if (super[kSubscribe]) {
        super[kSubscribe](type, on);
      }
    }
  }
  defineNativeClass('BarcodePreviewView', BarcodePreviewView);

  // ---- BarcodeScanner ----

  class NacreBarcodeScanner {}
  // Registered in ctx-accessible native class map implicitly by defineNativeClass without exposing?
  // Note: NacreBarcodeScanner does not need a global class; keep it internal via native.setWrapperFactory?
  // Wait: defineNativeClass puts it on globalThis. Instead we register it ONLY in nativeClasses via ctx?
  // Check 01-bridge.js: nativeClasses is NOT exposed on ctx; defineNativeClass puts it on globalThis!
  // Let's keep BarcodeScanner on globalThis directly, and have BarcodeDomain return scannerHandle as NacreBarcodeScanner?
  // Wait: if native returns a handle wrapped by native.setWrapperFactory, nativeClasses needs the key OR BarcodeDomain returns a BarcodeScanner?
  // Better: defineNativeClass('BarcodeScanner', ...) IS on globalThis! We just return BarcodeScanner for scannerHandle!
  // Then new BarcodeScanner() still throws nativeOnly(new.target), and the internal handle is wrapped lazily by nativeClassObject!

  const BarcodeScanner = defineNativeClass('BarcodeScanner', class BarcodeScanner {
    constructor() {
      nativeOnly(new.target);
    }

    static scanBitmap(bitmap, options) {
      return promising(() => {
        if (arguments.length < 1) {
          throw new TypeError('BarcodeScanner.scanBitmap: 1 argument required, but only 0 present.');
        }
        requireInstance(bitmap, Bitmap, 'BarcodeScanner.scanBitmap');
        let formats = null;
        let rotationDegrees = 0;
        if (options !== undefined && options !== null) {
          if (typeof options !== 'object') {
            throw new TypeError('BarcodeScanner.scanBitmap: options must be an object');
          }
          if (options.formats !== undefined) {
            formats = normalizeFormats(options.formats, 'BarcodeScanner.scanBitmap');
          }
          if (options.rotationDegrees !== undefined) {
            const deg = Number(options.rotationDegrees);
            if (!VALID_ROTATIONS.has(deg)) {
              throw new TypeError('BarcodeScanner.scanBitmap: rotationDegrees must be 0, 90, 180, or 270');
            }
            rotationDegrees = deg;
          }
        }
        return nativeCallAsync(
          scannerHandle(),
          'scanBitmap',
          [bitmap, formats === null ? null : Array.from(formats), rotationDegrees],
        ).then((list) => Object.freeze(list.map(normalizeBarcode)));
      });
    }
  });

  let cachedScanner = null;
  function scannerHandle() {
    if (cachedScanner === null) cachedScanner = nativeClassObject('BarcodeScanner', 'nacre:scanner');
    return cachedScanner;
  }

  // Keep reference intact if anything reads via define
  void define;
  void IGNORE;
  void BarcodeDetectEvent;
  void BarcodeScanner;
});
