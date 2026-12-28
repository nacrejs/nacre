// Media picker (activity.pickVisualMedia), camera capture (activity.takePicture),
// ContentResolver write / persistable permissions, and MediaStore constants.
(function (ctx) {
  'use strict';

  const {
    Activity,
    DOMException,
    application,
    define,
    describeValue,
    isActivityDestroyed,
    nativeCallAsync,
    toInteger,
    toText,
    toTextOrNull,
  } = ctx;

  const { ContentResolver, MediaStore } = globalThis;

  const isObject = (v) => v !== null && (typeof v === 'object' || typeof v === 'function');
  const failed = (method, on) => "Failed to execute '" + method + "' on '" + on + "'";

  const MEDIA_TYPES = new Set(['imageAndVideo', 'imageOnly', 'videoOnly']);
  const MEDIA_TABS = new Set(['photos', 'albums']);

  function requireArguments(count, needed, method, on) {
    if (count < needed) {
      throw new TypeError(failed(method, on) + ': ' + needed + ' argument' + (needed > 1 ? 's' : '') +
                          ' required, but only ' + count + ' present.');
    }
  }

  function enumCheck(allowed, v, what) {
    const s = toText(v);
    if (!allowed.has(s)) throw new TypeError(what + ': invalid value ' + JSON.stringify(s));
    return s;
  }

  function settled(result) {
    if (result !== null && typeof result === 'object' && Object.prototype.hasOwnProperty.call(result, '@error')) {
      const { name, message, exception, detail } = result['@error'];
      const error = new DOMException(message, name);
      if (exception != null) {
        const cause = new Error(detail);
        define(cause, 'name', exception);
        define(error, 'cause', cause);
      }
      throw error;
    }
    return result;
  }

  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function uint8ToBase64(bytes) {
    let out = '';
    for (let i = 0; i < bytes.length; i += 3) {
      const a = bytes[i];
      const hasB = i + 1 < bytes.length;
      const hasC = i + 2 < bytes.length;
      const b = hasB ? bytes[i + 1] : 0;
      const c = hasC ? bytes[i + 2] : 0;
      const n = (a << 16) | (b << 8) | c;
      out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] +
             (hasB ? B64[(n >> 6) & 63] : '=') + (hasC ? B64[n & 63] : '=');
    }
    return out;
  }

  // ---- Activity.pickVisualMedia & Activity.takePicture ----

  let mediaActivityPtrRaw = null;
  if (typeof Activity === 'function') {
    mediaActivityPtrRaw = Activity.prototype._mediaActivityPtr;
    delete Activity.prototype._mediaActivityPtr;
  }

  let getConstantsJson = null;
  let getContentUriRaw = null;
  let getPickMaxLimit = null;
  if (typeof MediaStore === 'function') {
    getConstantsJson = MediaStore._constantsJson;
    getContentUriRaw = MediaStore._getContentUri;
    getPickMaxLimit = MediaStore._pickImagesMaxLimit;
    delete MediaStore._constantsJson;
    delete MediaStore._getContentUri;
    delete MediaStore._pickImagesMaxLimit;
  }

  let maxLimit = null;
  function pickImagesMaxLimit() {
    if (maxLimit === null && typeof getPickMaxLimit === 'function') maxLimit = getPickMaxLimit();
    return maxLimit ?? 2147483647;
  }

  const picking = new WeakSet();
  const capturing = new WeakSet();

  if (typeof Activity === 'function') {
    define(Activity.prototype, 'pickVisualMedia', function pickVisualMedia(options) {
      const what = failed('pickVisualMedia', 'Activity');
      if (!(this instanceof Activity)) throw new TypeError(what + ': Illegal invocation');
      const o = options == null ? {} : options;
      if (!isObject(o)) throw new TypeError(what + ': options must be an object, got ' + describeValue(options));
      const mediaType = o.mediaType === undefined
        ? 'imageAndVideo'
        : enumCheck(MEDIA_TYPES, o.mediaType, what + ': mediaType');
      const mimeType = toTextOrNull(o.mimeType);
      if (mimeType === '') throw new TypeError(what + ': mimeType is empty');
      const maxItems = o.maxItems === undefined ? 1 : toInteger(o.maxItems, what + ': maxItems');
      if (maxItems < 1) throw new RangeError(what + ': maxItems must be at least 1, got ' + maxItems);
      const limit = pickImagesMaxLimit();
      if (maxItems > limit) {
        throw new RangeError(what + ': maxItems must be at most ' + limit + ' (the picker\'s limit), got ' + maxItems);
      }
      const isOrderedSelection = Boolean(o.isOrderedSelection);
      const defaultTab = o.defaultTab === undefined
        ? 'photos'
        : enumCheck(MEDIA_TABS, o.defaultTab, what + ': defaultTab');
      let accentColor = null;
      if (o.accentColor != null) {
        if (typeof o.accentColor !== 'number' || !Number.isFinite(o.accentColor)) {
          throw new TypeError(what + ': accentColor must be a finite ARGB color integer, got ' + describeValue(o.accentColor));
        }
        accentColor = Math.trunc(o.accentColor) | 0;
      }
      if (isActivityDestroyed(this)) {
        throw new DOMException(what + ': the activity has been destroyed', 'InvalidStateError');
      }
      if (picking.has(this)) {
        throw new DOMException(what + ': another picker on this activity is still open', 'InvalidStateError');
      }
      picking.add(this);
      const actId = mediaActivityPtrRaw.call(this);
      const opts = { mediaType, mimeType, maxItems, isOrderedSelection, defaultTab, accentColor };
      const done = nativeCallAsync(application, '@pickVisualMedia', [actId, JSON.stringify(opts)]);
      return done.finally(() => { picking.delete(this); });
    });

    define(Activity.prototype, 'takePicture', function takePicture(options) {
      const what = failed('takePicture', 'Activity');
      if (!(this instanceof Activity)) throw new TypeError(what + ': Illegal invocation');
      const o = options == null ? {} : options;
      if (!isObject(o) || Array.isArray(o)) {
        throw new TypeError(what + ': options must be an object, got ' + describeValue(options));
      }
      let path = null;
      if (o.path !== undefined && o.path !== null) {
        if (typeof o.path !== 'string' || o.path === '') {
          throw new TypeError(what + ': options.path must be a non-empty string, got ' + describeValue(o.path));
        }
        if (!o.path.startsWith('/')) {
          throw new TypeError(what + ": options.path must be absolute (start with '/'), got " + JSON.stringify(o.path));
        }
        path = o.path;
      }
      if (isActivityDestroyed(this)) {
        throw new DOMException(what + ': the activity has been destroyed', 'InvalidStateError');
      }
      if (capturing.has(this)) {
        throw new DOMException(what + ': another camera capture on this activity is still open', 'InvalidStateError');
      }
      capturing.add(this);
      const actId = mediaActivityPtrRaw.call(this);
      const done = nativeCallAsync(application, '@takePicture', [actId, path]);
      return done.finally(() => { capturing.delete(this); });
    });
  }

  // ---- ContentResolver write & persisted permissions ----

  function contentValuesJson(v, what) {
    if (!isObject(v) || Array.isArray(v)) {
      throw new TypeError(what + ': values must be a plain object, got ' + describeValue(v));
    }
    const out = Object.create(null);
    for (const [k, raw] of Object.entries(v)) {
      if (k === '') throw new TypeError(what + ': a column name cannot be empty');
      if (raw === undefined) continue;
      if (raw === null || typeof raw === 'string' || typeof raw === 'boolean') {
        out[k] = raw;
      } else if (typeof raw === 'number') {
        if (!Number.isFinite(raw)) {
          throw new TypeError(what + ': column ' + JSON.stringify(k) + ' must be finite, got ' + describeValue(raw));
        }
        out[k] = raw;
      } else if (raw instanceof Uint8Array) {
        out[k] = { '@bytes': uint8ToBase64(raw) };
      } else {
        throw new TypeError(what + ': unsupported value for column ' + JSON.stringify(k) + ': ' + describeValue(raw));
      }
    }
    return JSON.stringify(out);
  }

  function grantFlags(options, what) {
    const o = options == null ? {} : options;
    if (!isObject(o)) throw new TypeError(what + ': options must be an object, got ' + describeValue(options));
    const read = o.read === undefined ? true : Boolean(o.read);
    const write = Boolean(o.write);
    if (!read && !write) throw new TypeError(what + ': read or write must be true');
    return [read, write];
  }

  if (typeof ContentResolver === 'function') {
    const cp = ContentResolver.prototype;
    const persistedDesc = Object.getOwnPropertyDescriptor(cp, '_persistedUriPermissionsJson');
    const persistPermRaw = cp._persistablePermissionRaw;
    delete cp._persistedUriPermissionsJson;
    delete cp._persistablePermissionRaw;

    const requireUri = (uri, what) => {
      const s = String(uri);
      if (s === '') throw new TypeError(what + ': uri cannot be empty');
      return s;
    };

    define(cp, 'insert', function insert(uri, values) {
      if (!(this instanceof ContentResolver)) return Promise.reject(new TypeError('insert: Illegal invocation'));
      const what = failed('insert', 'ContentResolver');
      try {
        requireArguments(arguments.length, 2, 'insert', 'ContentResolver');
        const u = requireUri(uri, what);
        const json = contentValuesJson(values, what);
        return nativeCallAsync(application, '@mediaInsert', [u, json]).then(settled);
      } catch (err) {
        return Promise.reject(err);
      }
    });

    define(cp, 'update', function update(uri, values) {
      if (!(this instanceof ContentResolver)) return Promise.reject(new TypeError('update: Illegal invocation'));
      const what = failed('update', 'ContentResolver');
      try {
        requireArguments(arguments.length, 2, 'update', 'ContentResolver');
        const u = requireUri(uri, what);
        const json = contentValuesJson(values, what);
        return nativeCallAsync(application, '@mediaUpdate', [u, json]).then(settled);
      } catch (err) {
        return Promise.reject(err);
      }
    });

    define(cp, 'delete', function del(uri) {
      if (!(this instanceof ContentResolver)) return Promise.reject(new TypeError('delete: Illegal invocation'));
      const what = failed('delete', 'ContentResolver');
      try {
        requireArguments(arguments.length, 1, 'delete', 'ContentResolver');
        const u = requireUri(uri, what);
        return nativeCallAsync(application, '@mediaDelete', [u]).then(settled);
      } catch (err) {
        return Promise.reject(err);
      }
    });

    define(cp, 'write', function write(uri, data, options) {
      if (!(this instanceof ContentResolver)) return Promise.reject(new TypeError('write: Illegal invocation'));
      const what = failed('write', 'ContentResolver');
      try {
        requireArguments(arguments.length, 2, 'write', 'ContentResolver');
        const u = requireUri(uri, what);
        const BlobCtor = globalThis.Blob;
        let blob;
        if (data instanceof BlobCtor) blob = data;
        else if (data instanceof ArrayBuffer || ArrayBuffer.isView(data)) blob = new BlobCtor([data]);
        else throw new TypeError(what + ': data must be a Blob, an ArrayBuffer or an ArrayBufferView, got ' + describeValue(data));
        const o = options == null ? {} : options;
        if (!isObject(o)) throw new TypeError(what + ': options must be an object, got ' + describeValue(options));
        return nativeCallAsync(application, '@mediaWrite', [u, Boolean(o.append), blob]).then(settled).then(() => undefined);
      } catch (err) {
        return Promise.reject(err);
      }
    });

    define(cp, 'takePersistableUriPermission', function takePersistableUriPermission(uri, options) {
      if (!(this instanceof ContentResolver)) throw new TypeError('takePersistableUriPermission: Illegal invocation');
      const what = failed('takePersistableUriPermission', 'ContentResolver');
      requireArguments(arguments.length, 1, 'takePersistableUriPermission', 'ContentResolver');
      const [read, write] = grantFlags(options, what);
      settled(JSON.parse(persistPermRaw.call(this, true, String(uri), read, write)));
    });

    define(cp, 'releasePersistableUriPermission', function releasePersistableUriPermission(uri, options) {
      if (!(this instanceof ContentResolver)) throw new TypeError('releasePersistableUriPermission: Illegal invocation');
      const what = failed('releasePersistableUriPermission', 'ContentResolver');
      requireArguments(arguments.length, 1, 'releasePersistableUriPermission', 'ContentResolver');
      const [read, write] = grantFlags(options, what);
      settled(JSON.parse(persistPermRaw.call(this, false, String(uri), read, write)));
    });

    Object.defineProperty(cp, 'persistedUriPermissions', {
      get() {
        const list = JSON.parse(persistedDesc.get.call(this));
        return Object.freeze(list.map((p) => Object.freeze(p)));
      },
      enumerable: true,
      configurable: true,
    });
  }

  // ---- MediaStore ----

  let constantsCache = null;
  function constant() {
    if (constantsCache === null) {
      const c = JSON.parse(getConstantsJson());
      Object.freeze(c.columns);
      constantsCache = c;
    }
    return constantsCache;
  }

  function collection(key, withExternal) {
    const o = {};
    if (withExternal) {
      Object.defineProperty(o, 'EXTERNAL_CONTENT_URI', { get: () => constant()[key], enumerable: true });
    }
    Object.defineProperty(o, 'getContentUri', {
      value: function getContentUri(volumeName) {
        if (arguments.length < 1) {
          throw new TypeError("Failed to execute 'getContentUri': 1 argument required, but only 0 present.");
        }
        const volume = toText(volumeName);
        if (volume === '') throw new TypeError("Failed to execute 'getContentUri': the volume name is empty");
        return getContentUriRaw(key, volume);
      },
      enumerable: true,
    });
    return Object.freeze(o);
  }

  if (typeof MediaStore === 'function') {
    Object.defineProperty(MediaStore, 'VOLUME_EXTERNAL', { get: () => constant().VOLUME_EXTERNAL, enumerable: true });
    Object.defineProperty(MediaStore, 'VOLUME_EXTERNAL_PRIMARY', { get: () => constant().VOLUME_EXTERNAL_PRIMARY, enumerable: true });
    Object.defineProperty(MediaStore, 'MediaColumns', { get: () => constant().columns, enumerable: true });
    const statics = {
      Images: Object.freeze({ Media: collection('images', true) }),
      Video: Object.freeze({ Media: collection('video', true) }),
      Audio: Object.freeze({ Media: collection('audio', true) }),
      Downloads: collection('downloads', true),
      Files: collection('files', false),
    };
    for (const [name, value] of Object.entries(statics)) {
      Object.defineProperty(MediaStore, name, { value, enumerable: true });
    }
  }
})
