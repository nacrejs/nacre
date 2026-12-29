// FileSystem (application.fileSystem), KeyStore (application.keyStore), Window properties/actions,
// and ScreenCapture (screenshot event).
(function (ctx) {
  'use strict';

  const {
    Activity,
    Application,
    DOMException,
    addEventListenerOn,
    application,
    define,
    defineNativeClass,
    describeValue,
    isActivityDestroyed,
    kHandle,
    nativeCallAsync,
    nativeCallObject,
    nativeGet,
    nativeOnly,
  } = ctx;

  const isObject = (v) => v !== null && (typeof v === 'object' || typeof v === 'function');

  function settleErrorPayload(result) {
    if (result !== null && typeof result === 'object' && !(result instanceof ArrayBuffer) &&
        Object.prototype.hasOwnProperty.call(result, '@error')) {
      const { name, message, exception, detail } = result['@error'];
      const error = new DOMException(message, name);
      const cause = new Error(detail);
      define(cause, 'name', exception);
      define(error, 'cause', cause);
      throw error;
    }
    return result;
  }

  const nothing = () => undefined;

  // ---------- 1. FileSystem ----------

  function filePath(value, what) {
    if (typeof value !== 'string' || value === '') {
      throw new TypeError(what + ': path must be a non-empty string');
    }
    if (!value.startsWith('/')) {
      throw new TypeError(what + ": path must be absolute (start with '/'), got '" + value + "'");
    }
    return value;
  }

  class FileSystem {
    constructor() { nativeOnly(new.target); }
    get files() { return nativeGet(this, 'files'); }
    get noBackupFiles() { return nativeGet(this, 'noBackupFiles'); }
    get cache() { return nativeGet(this, 'cache'); }
    get assets() { return nativeGet(this, 'assets'); }

    readText(path) {
      return nativeCallAsync(this, 'readText', [filePath(path, 'readText')]).then(settleErrorPayload);
    }
    readBytes(path) {
      return nativeCallAsync(this, 'readBytes', [filePath(path, 'readBytes')]).then(settleErrorPayload);
    }
    writeText(path, text) {
      const p = filePath(path, 'writeText');
      if (typeof text !== 'string') {
        throw new TypeError('writeText: the second argument must be a string');
      }
      return nativeCallAsync(this, 'writeText', [p, text]).then(settleErrorPayload).then(nothing);
    }
    writeBytes(path, blob) {
      const p = filePath(path, 'writeBytes');
      if (!(blob instanceof globalThis.Blob)) {
        throw new TypeError('writeBytes: the second argument must be a Blob');
      }
      return nativeCallAsync(this, 'writeBytes', [p, blob]).then(settleErrorPayload).then(nothing);
    }
    exists(path) {
      return nativeCallAsync(this, 'exists', [filePath(path, 'exists')]).then(settleErrorPayload);
    }
    stat(path) {
      return nativeCallAsync(this, 'stat', [filePath(path, 'stat')]).then(settleErrorPayload);
    }
    makeDirectory(path) {
      return nativeCallAsync(this, 'makeDirectory', [filePath(path, 'makeDirectory')]).then(settleErrorPayload).then(nothing);
    }
    readDirectory(path) {
      return nativeCallAsync(this, 'readDirectory', [filePath(path, 'readDirectory')]).then(settleErrorPayload);
    }
    remove(path) {
      return nativeCallAsync(this, 'remove', [filePath(path, 'remove')]).then(settleErrorPayload).then(nothing);
    }
    move(from, to) {
      return nativeCallAsync(this, 'move', [filePath(from, 'move'), filePath(to, 'move')])
        .then(settleErrorPayload).then(nothing);
    }
    copy(from, to) {
      return nativeCallAsync(this, 'copy', [filePath(from, 'copy'), filePath(to, 'copy')])
        .then(settleErrorPayload).then(nothing);
    }
  }
  defineNativeClass('FileSystem', FileSystem);

  let fileSystemInstance = null;
  Object.defineProperty(Application.prototype, 'fileSystem', {
    get() {
      if (fileSystemInstance === null) fileSystemInstance = nativeCallObject(this, '@fileSystem', []);
      return fileSystemInstance;
    },
    enumerable: true,
    configurable: true,
  });

  // ---------- 2. KeyStore ----------

  const ksFailed = (method) => "Failed to execute '" + method + "' on 'KeyStore'";

  function ksRejecting(fn) {
    try {
      return fn();
    } catch (err) {
      return Promise.reject(err);
    }
  }

  function requireKeyStore(self, what) {
    if (!isObject(self) || !(self instanceof KeyStore) || self[kHandle] === undefined) {
      throw new TypeError(what + ': Illegal invocation');
    }
    return self;
  }

  function checkAlias(alias, count, what) {
    if (count < 1) throw new TypeError(what + ': alias is required');
    if (typeof alias !== 'string' || alias === '') {
      throw new TypeError(what + ': alias must be a non-empty string, got ' + describeValue(alias));
    }
    return alias;
  }

  function checkKsOptions(options, what) {
    if (options === undefined || options === null) return {};
    if (!isObject(options) || Array.isArray(options)) {
      throw new TypeError(what + ': options must be an object, got ' + describeValue(options));
    }
    return options;
  }

  function toBlobArg(value, label, what) {
    if (!(value instanceof ArrayBuffer) && !ArrayBuffer.isView(value)) {
      throw new TypeError(what + ': ' + label + ' must be an ArrayBuffer or ArrayBufferView, got ' +
                          describeValue(value));
    }
    return new globalThis.Blob([value]);
  }

  class KeyStore {
    constructor() { nativeOnly(new.target); }

    generateKey(alias, options) {
      return ksRejecting(() => {
        const what = ksFailed('generateKey');
        const self = requireKeyStore(this, what);
        const name = checkAlias(alias, arguments.length, what);
        const o = checkKsOptions(options, what);

        let keySize = 256;
        if (o.keySize !== undefined) {
          if (typeof o.keySize !== 'number' || !Number.isFinite(o.keySize)) {
            throw new TypeError(what + ': options.keySize must be a number, got ' + describeValue(o.keySize));
          }
          if (o.keySize !== 128 && o.keySize !== 192 && o.keySize !== 256) {
            throw new RangeError(what + ': options.keySize must be 128, 192 or 256, got ' + o.keySize);
          }
          keySize = o.keySize;
        }

        let overwrite = false;
        if (o.overwrite !== undefined) {
          if (typeof o.overwrite !== 'boolean') {
            throw new TypeError(what + ': options.overwrite must be a boolean, got ' + describeValue(o.overwrite));
          }
          overwrite = o.overwrite;
        }

        return nativeCallAsync(self, 'generateKey', [name, keySize, overwrite]).then((r) => {
          settleErrorPayload(r);
        });
      });
    }

    hasKey(alias) {
      return ksRejecting(() => {
        const what = ksFailed('hasKey');
        const self = requireKeyStore(this, what);
        const name = checkAlias(alias, arguments.length, what);
        return nativeCallAsync(self, 'hasKey', [name]).then(settleErrorPayload);
      });
    }

    deleteKey(alias) {
      return ksRejecting(() => {
        const what = ksFailed('deleteKey');
        const self = requireKeyStore(this, what);
        const name = checkAlias(alias, arguments.length, what);
        return nativeCallAsync(self, 'deleteKey', [name]).then((r) => {
          settleErrorPayload(r);
        });
      });
    }

    aliases() {
      return ksRejecting(() => {
        const what = ksFailed('aliases');
        const self = requireKeyStore(this, what);
        return nativeCallAsync(self, 'aliases', []).then(settleErrorPayload);
      });
    }

    getKeyInfo(alias) {
      return ksRejecting(() => {
        const what = ksFailed('getKeyInfo');
        const self = requireKeyStore(this, what);
        const name = checkAlias(alias, arguments.length, what);
        return nativeCallAsync(self, 'getKeyInfo', [name]).then((r) => {
          const info = settleErrorPayload(r);
          return info === null ? null : Object.freeze(info);
        });
      });
    }

    encrypt(alias, data, options) {
      return ksRejecting(() => {
        const what = ksFailed('encrypt');
        const self = requireKeyStore(this, what);
        const name = checkAlias(alias, arguments.length, what);
        if (arguments.length < 2) throw new TypeError(what + ': data is required');
        const dataBlob = toBlobArg(data, 'data', what);
        const o = checkKsOptions(options, what);
        const aadBlob = o.aad === undefined ? null : toBlobArg(o.aad, 'options.aad', what);
        const args = aadBlob === null ? [name, dataBlob] : [name, dataBlob, aadBlob];
        return nativeCallAsync(self, 'encrypt', args).then((result) => {
          const settled = settleErrorPayload(result);
          if (!(settled instanceof ArrayBuffer)) {
            throw new TypeError(what + ': expected ArrayBuffer from native');
          }
          const combined = new Uint8Array(settled);
          return Object.freeze({
            iv: combined.slice(0, 12),
            ciphertext: combined.slice(12),
          });
        });
      });
    }

    decrypt(alias, ciphertext, options) {
      return ksRejecting(() => {
        const what = ksFailed('decrypt');
        const self = requireKeyStore(this, what);
        const name = checkAlias(alias, arguments.length, what);
        if (arguments.length < 2) throw new TypeError(what + ': ciphertext is required');
        const cipherBlob = toBlobArg(ciphertext, 'ciphertext', what);
        if (!isObject(options) || Array.isArray(options)) {
          throw new TypeError(what + ': options must be an object with iv, got ' + describeValue(options));
        }
        if (options.iv === undefined) {
          throw new TypeError(what + ': options.iv is required');
        }
        const ivBlob = toBlobArg(options.iv, 'options.iv', what);
        const aadBlob = options.aad === undefined ? null : toBlobArg(options.aad, 'options.aad', what);
        const args = aadBlob === null ? [name, cipherBlob, ivBlob] : [name, cipherBlob, ivBlob, aadBlob];
        return nativeCallAsync(self, 'decrypt', args).then((result) => {
          const settled = settleErrorPayload(result);
          if (!(settled instanceof ArrayBuffer)) {
            throw new TypeError(what + ': expected ArrayBuffer from native');
          }
          return new Uint8Array(settled);
        });
      });
    }
  }
  defineNativeClass('KeyStore', KeyStore);

  let keyStoreInstance = null;
  Object.defineProperty(Application.prototype, 'keyStore', {
    get() {
      if (keyStoreInstance === null) keyStoreInstance = nativeCallObject(this, '@keyStore', []);
      return keyStoreInstance;
    },
    enumerable: true,
    configurable: true,
  });

  // ---------- 3. Window properties, actions & ScreenCapture ----------

  const ap = Activity.prototype;
  const rawReqOrient = ap._requestedOrientation;
  const rawSetReqOrient = ap._setRequestedOrientation;
  const rawIsSecure = ap._isSecure;
  const rawSetSecure = ap._setSecure;
  const rawBrightness = ap._screenBrightness;
  const rawSetBrightness = ap._setScreenBrightness;
  const rawMultiWindow = ap._isInMultiWindowMode;
  const rawVolStream = ap._volumeControlStream;
  const rawSetVolStream = ap._setVolumeControlStream;
  const rawReportDrawn = ap._reportFullyDrawn;
  const rawFinishRemove = ap._finishAndRemoveTask;
  const rawMoveBack = ap._moveTaskToBack;
  const rawCanScreenCapture = ap._canDetectScreenCapture;
  const rawRecents = ap._recentsScreenshotEnabled;
  const rawSetRecents = ap._setRecentsScreenshotEnabled;
  const rawFinish = ap.finish;
  const hasWindowFocusDesc = Object.getOwnPropertyDescriptor(ap, 'hasWindowFocus');

  for (const k of [
    '_requestedOrientation', '_setRequestedOrientation', '_isSecure', '_setSecure',
    '_screenBrightness', '_setScreenBrightness', '_isInMultiWindowMode',
    '_volumeControlStream', '_setVolumeControlStream', '_reportFullyDrawn',
    '_finishAndRemoveTask', '_moveTaskToBack', '_canDetectScreenCapture',
    '_recentsScreenshotEnabled', '_setRecentsScreenshotEnabled',
  ]) {
    delete ap[k];
  }

  const lastWindowState = new WeakMap();
  const hasRecentsProp = typeof rawRecents === 'function';

  function captureSnapshot(activity) {
    if (lastWindowState.has(activity)) return;
    const snap = {
      requestedOrientation: rawReqOrient.call(activity),
      isSecure: rawIsSecure.call(activity),
      screenBrightness: rawBrightness.call(activity),
      isInMultiWindowMode: rawMultiWindow.call(activity),
      volumeControlStream: rawVolStream.call(activity),
      recentsScreenshotEnabled: hasRecentsProp ? rawRecents.call(activity) : true,
    };
    lastWindowState.set(activity, snap);
  }

  addEventListenerOn(application, 'activitydestroy', (e) => {
    try { captureSnapshot(e.activity); } catch {}
  });

  function destroyedWindowError(what) {
    return new DOMException("Failed to execute '" + what + "' on 'Activity': the activity has been destroyed",
                            'InvalidStateError');
  }

  function toBrightness(v) {
    if (v == null) return null;
    const n = Number(v);
    if (!Number.isFinite(n)) throw new TypeError('screenBrightness: expected a finite number or null, got ' + describeValue(v));
    if (n < 0 || n > 1) throw new RangeError('screenBrightness: expected a number between 0 and 1, got ' + n);
    return n;
  }

  const ORIENTATIONS = new Set([
    'unspecified', 'landscape', 'portrait', 'user', 'behind', 'sensor', 'nosensor',
    'sensorLandscape', 'sensorPortrait', 'reverseLandscape', 'reversePortrait',
    'fullSensor', 'userLandscape', 'userPortrait', 'fullUser', 'locked',
  ]);
  const ORIENTATION_LIST = Array.from(ORIENTATIONS).join(' / ');
  const hasSdk37 = globalThis.Build.VERSION.SDK_INT >= 37;
  const STREAMS = new Set([
    'voiceCall', 'system', 'ring', 'music', 'alarm', 'notification', 'dtmf', 'accessibility',
    ...(hasSdk37 ? ['assistant'] : []),
  ]);
  const STREAM_LIST = Array.from(STREAMS).join(' / ');

  Object.defineProperties(ap, {
    hasWindowFocus: {
      get() {
        if (lastWindowState.has(this) || isActivityDestroyed(this)) return false;
        return hasWindowFocusDesc && hasWindowFocusDesc.get ? hasWindowFocusDesc.get.call(this) : false;
      },
      enumerable: true,
      configurable: true,
    },
    isInMultiWindowMode: {
      get() {
        const kept = lastWindowState.get(this);
        if (kept !== undefined) return kept.isInMultiWindowMode;
        if (isActivityDestroyed(this)) return false;
        return rawMultiWindow.call(this);
      },
      enumerable: true,
      configurable: true,
    },
    requestedOrientation: {
      get() {
        const kept = lastWindowState.get(this);
        return kept !== undefined ? kept.requestedOrientation : rawReqOrient.call(this);
      },
      set(v) {
        const name = String(v);
        if (!ORIENTATIONS.has(name)) {
          console.warn('[Nacre] requestedOrientation has no value ' + JSON.stringify(name) +
                       '; expected one of: ' + ORIENTATION_LIST + ', ignored');
          return;
        }
        const kept = lastWindowState.get(this);
        if (kept !== undefined) kept.requestedOrientation = name;
        else rawSetReqOrient.call(this, name);
      },
      enumerable: true,
      configurable: true,
    },
    isSecure: {
      get() {
        const kept = lastWindowState.get(this);
        return kept !== undefined ? kept.isSecure : rawIsSecure.call(this);
      },
      set(v) {
        const b = Boolean(v);
        const kept = lastWindowState.get(this);
        if (kept !== undefined) kept.isSecure = b;
        else rawSetSecure.call(this, b);
      },
      enumerable: true,
      configurable: true,
    },
    screenBrightness: {
      get() {
        const kept = lastWindowState.get(this);
        return kept !== undefined ? kept.screenBrightness : rawBrightness.call(this);
      },
      set(v) {
        const n = toBrightness(v);
        const kept = lastWindowState.get(this);
        if (kept !== undefined) kept.screenBrightness = n;
        else rawSetBrightness.call(this, n === null ? -1.0 : n);
      },
      enumerable: true,
      configurable: true,
    },
    volumeControlStream: {
      get() {
        const kept = lastWindowState.get(this);
        return kept !== undefined ? kept.volumeControlStream : rawVolStream.call(this);
      },
      set(v) {
        if (v == null) {
          const kept = lastWindowState.get(this);
          if (kept !== undefined) kept.volumeControlStream = null;
          else rawSetVolStream.call(this, null);
          return;
        }
        const name = String(v);
        if (!STREAMS.has(name)) {
          console.warn('[Nacre] volumeControlStream has no value ' + JSON.stringify(name) +
                       '; expected one of: ' + STREAM_LIST + ', ignored');
          return;
        }
        const kept = lastWindowState.get(this);
        if (kept !== undefined) kept.volumeControlStream = name;
        else rawSetVolStream.call(this, name);
      },
      enumerable: true,
      configurable: true,
    },
  });

  if (hasRecentsProp) {
    Object.defineProperty(ap, 'recentsScreenshotEnabled', {
      get() {
        const kept = lastWindowState.get(this);
        return kept !== undefined ? kept.recentsScreenshotEnabled : rawRecents.call(this);
      },
      set(v) {
        const b = Boolean(v);
        const kept = lastWindowState.get(this);
        if (kept !== undefined) kept.recentsScreenshotEnabled = b;
        else rawSetRecents.call(this, b);
      },
      enumerable: true,
      configurable: true,
    });
  }

  define(ap, 'finish', function finish() {
    if (lastWindowState.has(this) || isActivityDestroyed(this)) throw destroyedWindowError('finish');
    rawFinish.call(this);
  });

  define(ap, 'finishAndRemoveTask', function finishAndRemoveTask() {
    if (lastWindowState.has(this) || isActivityDestroyed(this)) throw destroyedWindowError('finishAndRemoveTask');
    rawFinishRemove.call(this);
  });

  define(ap, 'reportFullyDrawn', function reportFullyDrawn() {
    if (lastWindowState.has(this) || isActivityDestroyed(this)) throw destroyedWindowError('reportFullyDrawn');
    rawReportDrawn.call(this);
  });

  define(ap, 'moveTaskToBack', function moveTaskToBack(options) {
    let nonRoot = false;
    if (options != null) {
      if (!isObject(options) || Array.isArray(options)) {
        throw new TypeError("Failed to execute 'moveTaskToBack' on 'Activity': options must be an object, got " +
                            describeValue(options));
      }
      nonRoot = Boolean(options.nonRoot);
    }
    if (lastWindowState.has(this) || isActivityDestroyed(this)) throw destroyedWindowError('moveTaskToBack');
    return rawMoveBack.call(this, nonRoot);
  });

  // Warn once if a listener is added for 'screenshot' on Android 14+ without DETECT_SCREEN_CAPTURE
  const addListenerDesc = Object.getOwnPropertyDescriptor(ap, 'addEventListener');
  const rawAddListener = addListenerDesc && addListenerDesc.value;
  let warnedScreenCapture = false;
  if (globalThis.Build.VERSION.SDK_INT >= 34) {
    define(ap, 'addEventListener', function addEventListener(type, cb, opts) {
      if (type === 'screenshot' && !warnedScreenCapture && !rawCanScreenCapture.call(this)) {
        warnedScreenCapture = true;
        console.warn("[Nacre] screenshot: the App does not declare android.permission.DETECT_SCREEN_CAPTURE " +
                     "(add it to nacre.config.json's permissions); the event will not be sent");
      }
      return rawAddListener ? rawAddListener.call(this, type, cb, opts) : addEventListenerOn(this, type, cb, opts);
    });
  }
})
