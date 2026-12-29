// ContentResolver (application.contentResolver), View ReceiveContent (Android 12+), and Activity.canShare/share.
(function (ctx) {
  'use strict';

  const {
    Activity,
    Application,
    DOMException,
    Event,
    application,
    clipPayloadOf,
    define,
    defineEventClass,
    describeValue,
    dispatchEventOn,
    nativeCallAsync,
    nativeCallObject,
    wrapClipData,
  } = ctx;

  const {
    Build,
    ClipData,
    ContentResolver,
    View,
  } = globalThis;

  function settleErrorPayload(result) {
    if (result !== null && typeof result === 'object' && !(result instanceof Blob) &&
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

  // ---------- 1. ContentResolver ----------

  let cachedResolver = null;
  Object.defineProperty(Application.prototype, 'contentResolver', {
    get() {
      if (!(this instanceof Application)) {
        throw new TypeError('contentResolver: Illegal invocation');
      }
      if (cachedResolver === null) {
        cachedResolver = nativeCallObject(this, '@contentResolver', []);
      }
      return cachedResolver;
    },
    enumerable: true,
    configurable: true,
  });

  define(ContentResolver.prototype, 'read', function read(uri) {
    if (!(this instanceof ContentResolver)) {
      return Promise.reject(new TypeError('read: Illegal invocation'));
    }
    if (typeof uri !== 'string' || uri.length === 0) {
      return Promise.reject(new TypeError('read: uri must be a non-empty string'));
    }
    return nativeCallAsync(application, '@contentRead', [uri]).then(settleErrorPayload);
  });

  // ---------- 2. ReceiveContent (API 31+) ----------

  const SOURCES = new Set(['app', 'clipboard', 'inputMethod', 'dragAndDrop', 'autofill', 'processText']);

  const ReceiveContentEvent = defineEventClass('ReceiveContentEvent', Event, {
    clip: ['any', null],
    source: ['string', 'app'],
    isPlainTextRequested: ['boolean', false],
    linkUri: ['string?', null],
    remaining: ['any', null],
  }, {
    writable: ['remaining'],
    check(o, ctorName) {
      if (!(o.clip instanceof ClipData)) {
        throw new TypeError(
          ctorName + ': init.clip must be a ClipData, got ' + describeValue(o.clip),
        );
      }
      if (o.source !== undefined && !SOURCES.has(String(o.source))) {
        throw new TypeError(
          ctorName + ': init.source has invalid value ' + JSON.stringify(o.source),
        );
      }
    },
  });

  const remainingDesc = Object.getOwnPropertyDescriptor(ReceiveContentEvent.prototype, 'remaining');
  Object.defineProperty(ReceiveContentEvent.prototype, 'remaining', {
    get: remainingDesc.get,
    set(value) {
      if (value !== null && !(value instanceof ClipData)) {
        throw new TypeError(
          'ReceiveContentEvent.remaining must be a ClipData or null, got ' + describeValue(value),
        );
      }
      remainingDesc.set.call(this, value);
    },
    enumerable: true,
    configurable: true,
  });

  if (Build.VERSION.SDK_INT >= 31 && typeof View.prototype._setReceiveContentMimeTypes === 'function') {
    const getMimeRaw = Object.getOwnPropertyDescriptor(View.prototype, '_receiveContentMimeTypes').get;
    const setMimeRaw = View.prototype._setReceiveContentMimeTypes;
    const answerRaw = View.prototype._answerReceiveContent;
    const performRaw = View.prototype._performReceiveContentRaw;
    delete View.prototype._receiveContentMimeTypes;
    delete View.prototype._setReceiveContentMimeTypes;
    delete View.prototype._answerReceiveContent;
    delete View.prototype._performReceiveContentRaw;

    Object.defineProperty(View.prototype, 'receiveContentMimeTypes', {
      get() {
        return Object.freeze(getMimeRaw.call(this));
      },
      set(value) {
        if (!Array.isArray(value)) {
          throw new TypeError('receiveContentMimeTypes: expected an array of strings, got ' + describeValue(value));
        }
        const types = value.map((item) => {
          if (typeof item !== 'string') {
            throw new TypeError('receiveContentMimeTypes: expected an array of strings');
          }
          return item;
        });
        const viewRef = new WeakRef(this);
        const cb = types.length > 0 ? (detail) => {
          const self = viewRef.deref();
          if (!self) return;
          const clip = wrapClipData(detail.clip);
          const ev = new ReceiveContentEvent('receivecontent', {
            clip,
            source: detail.source,
            isPlainTextRequested: Boolean(detail.isPlainTextRequested),
            linkUri: detail.linkUri ?? null,
            remaining: clip,
          });
          dispatchEventOn(self, ev);
          if (ev.remaining === null) {
            answerRaw.call(self, 'none', null);
          } else {
            const payload = clipPayloadOf(ev.remaining);
            answerRaw.call(self, 'clip', JSON.stringify(payload));
          }
        } : null;
        setMimeRaw.call(this, types, cb);
      },
      enumerable: true,
      configurable: true,
    });

    define(View.prototype, 'performReceiveContent', function performReceiveContent(options) {
      if (!(this instanceof View)) {
        throw new TypeError('performReceiveContent: Illegal invocation');
      }
      if (options === null || typeof options !== 'object') {
        throw new TypeError('performReceiveContent: options must be an object');
      }
      const payload = clipPayloadOf(options.clip);
      if (payload === undefined) {
        throw new TypeError('performReceiveContent: options.clip must be a ClipData');
      }
      const source = options.source === undefined ? 'app' : String(options.source);
      if (!SOURCES.has(source)) {
        throw new TypeError('performReceiveContent: invalid source ' + JSON.stringify(source));
      }
      const plain = Boolean(options.isPlainTextRequested);
      const link = options.linkUri === undefined || options.linkUri === null ? null : String(options.linkUri);
      const res = performRaw.call(this, JSON.stringify(payload), source, plain, link);
      return res === null ? null : wrapClipData(res);
    });
  }

  // ---------- 3. Activity.canShare / Activity.share ----------

  const canShareRaw = Activity.prototype._canShareRaw;
  const sharePtrRaw = Activity.prototype._sharePtr;
  const inspectShareRaw = Activity._inspectShareRaw;
  delete Activity.prototype._canShareRaw;
  delete Activity.prototype._sharePtr;
  delete Activity._inspectShareRaw;

  function serializeShareOptions(options, where) {
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError(where + ': options must be an object');
    }
    const out = {};
    for (const k of ['text', 'url', 'title', 'subject', 'chooserTitle']) {
      if (options[k] !== undefined && options[k] !== null) {
        if (typeof options[k] !== 'string') {
          throw new TypeError(where + ': ' + k + ' must be a string');
        }
        out[k] = options[k];
      }
    }
    if (options.files !== undefined && options.files !== null) {
      if (!Array.isArray(options.files)) {
        throw new TypeError(where + ': files must be an array');
      }
      out.files = options.files.map((entry, idx) => {
        if (typeof entry === 'string') return entry;
        if (entry !== null && typeof entry === 'object' && !Array.isArray(entry)) {
          if (typeof entry.path !== 'string' || entry.path.length === 0) {
            throw new TypeError(where + ': files[' + idx + '].path must be a non-empty string');
          }
          const item = { path: entry.path };
          if (entry.mimeType !== undefined && entry.mimeType !== null) {
            if (typeof entry.mimeType !== 'string') {
              throw new TypeError(where + ': files[' + idx + '].mimeType must be a string');
            }
            item.mimeType = entry.mimeType;
          }
          if (entry.name !== undefined && entry.name !== null) {
            if (typeof entry.name !== 'string') {
              throw new TypeError(where + ': files[' + idx + '].name must be a string');
            }
            item.name = entry.name;
          }
          return item;
        }
        throw new TypeError(where + ': files[' + idx + '] must be a path string or ShareFile object');
      });
    }
    return JSON.stringify(out);
  }

  define(Activity.prototype, 'canShare', function canShare(options) {
    if (!(this instanceof Activity)) {
      throw new TypeError('canShare: Illegal invocation');
    }
    const json = serializeShareOptions(options, 'canShare');
    return canShareRaw.call(this, json);
  });

  define(Activity.prototype, 'share', async function share(options) {
    if (!(this instanceof Activity)) {
      throw new TypeError('share: Illegal invocation');
    }
    const json = serializeShareOptions(options, 'share');
    const actId = sharePtrRaw.call(this);
    return nativeCallAsync(application, '@share', [actId, json]);
  });

  define(Activity, '_inspectShare', function _inspectShare(options) {
    const json = serializeShareOptions(options, '_inspectShare');
    return inspectShareRaw(json);
  });
})
