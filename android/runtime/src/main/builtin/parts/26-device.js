// Device capabilities: Build, SharedPreferences (storage), ClipboardManager, Toast, and Permissions.
(function (ctx) {
  'use strict';

  const {
    Activity,
    Application,
    DOMException,
    Event,
    addEventListenerOn,
    application,
    checkPlainData,
    define,
    defineEventClass,
    describeValue,
    nativeCallObject,
    nativeGet,
    toText,
    toTextOrNull,
  } = ctx;

  const isObject = (v) => v !== null && (typeof v === 'object' || typeof v === 'function');

  // ---------- 1. Build ----------

  const Build = globalThis.Build;
  const buildSnapshot = Build._snapshot;
  const nativeCheckSelfPermission = Build._checkSelfPermission;
  delete Build._snapshot;
  delete Build._checkSelfPermission;

  const BUILD_FIELDS = [
    ['BOARD', 0], ['BOOTLOADER', 0], ['BRAND', 0], ['DEVICE', 0], ['DISPLAY', 0], ['FINGERPRINT', 0],
    ['HARDWARE', 0], ['HOST', 0], ['ID', 0], ['MANUFACTURER', 0], ['MODEL', 0], ['PRODUCT', 0],
    ['SUPPORTED_32_BIT_ABIS', 0], ['SUPPORTED_64_BIT_ABIS', 0], ['SUPPORTED_ABIS', 0], ['TAGS', 0],
    ['TIME', 0], ['TYPE', 0], ['UNKNOWN', 0], ['USER', 0],
    ['ODM_SKU', 31], ['SKU', 31], ['SOC_MANUFACTURER', 31], ['SOC_MODEL', 31],
    ['STRONGBOX_MANUFACTURER', 37], ['STRONGBOX_MODEL', 37],
  ];

  function deepFreeze(v) {
    if (v !== null && typeof v === 'object') {
      for (const k of Object.keys(v)) deepFreeze(v[k]);
      Object.freeze(v);
    }
    return v;
  }

  let buildValues = null;
  const readBuildAll = () => {
    if (buildValues === null) buildValues = deepFreeze(buildSnapshot());
    return buildValues;
  };
  const buildSdkInt = readBuildAll().version.SDK_INT;

  for (const [name, level] of BUILD_FIELDS) {
    if (buildSdkInt >= level) {
      Object.defineProperty(Build, name, {
        get: () => readBuildAll().build[name],
        enumerable: true,
        configurable: false,
      });
    }
  }
  Object.defineProperty(Build, 'VERSION', {
    get: () => readBuildAll().version,
    enumerable: true,
    configurable: false,
  });
  Object.defineProperty(Build, 'fingerprintedPartitions', {
    get: () => readBuildAll().fingerprintedPartitions,
    enumerable: true,
    configurable: false,
  });

  // ---------- 2. SharedPreferences (application.storage) ----------

  defineEventClass('SharedPreferencesChangeEvent', Event, {
    key: ['string?', null],
  });

  const SharedPreferences = globalThis.SharedPreferences;
  const storageGetRaw = SharedPreferences.prototype._getRaw;
  const storageSetRaw = SharedPreferences.prototype._setRaw;
  delete SharedPreferences.prototype._getRaw;
  delete SharedPreferences.prototype._setRaw;

  function storageKey(key, what) {
    if (typeof key !== 'string') {
      throw new TypeError(what + ': key must be a string');
    }
    return key;
  }

  define(SharedPreferences.prototype, 'get', function get(key) {
    const raw = storageGetRaw.call(this, storageKey(key, 'get'));
    if (raw === null) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return raw;
    }
  });

  define(SharedPreferences.prototype, 'set', function set(key, value) {
    const k = storageKey(key, 'set');
    if (value === null) {
      this.remove(k);
      return;
    }
    if (value === undefined) {
      throw new TypeError('set: value is undefined; pass null to remove the key');
    }
    checkPlainData(value, 'set(' + JSON.stringify(k) + ')', { verb: 'stored' });
    storageSetRaw.call(this, k, JSON.stringify(value));
  });

  let storageInstance = null;
  Object.defineProperty(Application.prototype, 'storage', {
    get() {
      if (storageInstance === null) storageInstance = nativeCallObject(this, '@storage', []);
      return storageInstance;
    },
    enumerable: true,
    configurable: true,
  });

  // ---------- 3. ClipboardManager, ClipData, ClipDescription ----------

  const kClipToken = Symbol('clip');

  class ClipDescription {
    #label; #mimeTypes; #timestamp; #isStyledText; #isSensitive; #isRemoteDevice;
    constructor(token, raw) {
      if (token !== kClipToken) {
        throw new TypeError('Illegal constructor: ClipDescription is built with a ClipData');
      }
      this.#label = raw.label;
      this.#mimeTypes = Object.freeze(raw.mimeTypes.slice());
      this.#timestamp = raw.timestamp;
      this.#isStyledText = raw.isStyledText;
      this.#isSensitive = raw.isSensitive;
      this.#isRemoteDevice = raw.isRemoteDevice;
      Object.freeze(this);
    }
    get label() { return this.#label; }
    get mimeTypes() { return this.#mimeTypes; }
    get timestamp() { return this.#timestamp; }
    get isStyledText() { return this.#isStyledText; }
    get isSensitive() { return this.#isSensitive; }
    get isRemoteDevice() { return this.#isRemoteDevice; }
  }

  function toClipItem(v, what) {
    if (!isObject(v)) throw new TypeError(what + ': expected an object, got ' + describeValue(v));
    const item = {
      text: toTextOrNull(v.text),
      htmlText: toTextOrNull(v.htmlText),
      uri: toTextOrNull(v.uri),
    };
    if (item.text === null && item.htmlText === null && item.uri === null) {
      throw new TypeError(what + ': an item needs text, htmlText or uri');
    }
    if (item.htmlText !== null && item.text === null) {
      throw new TypeError(what + ': htmlText needs text too (the plain text for receivers that do not read HTML)');
    }
    return Object.freeze(item);
  }

  function clipMimeTypesOf(items) {
    const out = [];
    const add = (t) => { if (!out.includes(t)) out.push(t); };
    for (const item of items) {
      if (item.htmlText !== null) add('text/html');
      else if (item.text !== null) add('text/plain');
      if (item.uri !== null) add('text/uri-list');
    }
    return out;
  }

  let clipPayloadOf = null;

  class ClipData {
    #description; #items;
    constructor(init) {
      if (arguments.length === 2 && init === kClipToken) {
        const raw = arguments[1];
        this.#description = new ClipDescription(kClipToken, raw);
        this.#items = Object.freeze(raw.items.map((item) => Object.freeze({
          text: item.text,
          htmlText: item.htmlText,
          uri: item.uri,
        })));
      } else {
        const where = "Failed to construct 'ClipData'";
        if (arguments.length < 1) throw new TypeError(where + ': 1 argument required, but only 0 present.');
        if (!isObject(init)) throw new TypeError(where + ": parameter 1 is not of type 'object'.");
        const label = toTextOrNull(init.label);
        const isSensitive = Boolean(init.isSensitive);
        const rawItems = init.items;
        if (rawItems === null || typeof rawItems !== 'object' || typeof rawItems[Symbol.iterator] !== 'function') {
          throw new TypeError(where + ': items must be an array, got ' + describeValue(rawItems));
        }
        const items = [];
        for (const entry of rawItems) {
          items.push(toClipItem(entry, where + ': items[' + items.length + ']'));
        }
        if (items.length === 0) throw new TypeError(where + ': items must have at least one item');
        this.#items = Object.freeze(items);
        this.#description = new ClipDescription(kClipToken, {
          label,
          mimeTypes: clipMimeTypesOf(items),
          timestamp: null,
          isStyledText: null,
          isSensitive,
          isRemoteDevice: false,
        });
      }
      Object.freeze(this);
    }
    get description() { return this.#description; }
    get items() { return this.#items; }
    static {
      clipPayloadOf = (v) => {
        if (!isObject(v) || !(#items in v)) return undefined;
        const d = v.#description;
        return {
          label: d.label,
          mimeTypes: d.mimeTypes.slice(),
          isSensitive: d.isSensitive,
          items: v.#items.map((i) => ({ text: i.text, htmlText: i.htmlText, uri: i.uri })),
        };
      };
    }
  }

  define(globalThis, 'ClipData', ClipData);
  define(globalThis, 'ClipDescription', ClipDescription);

  const ClipboardManager = globalThis.ClipboardManager;
  const cmPrimaryClipJson = ClipboardManager.prototype._primaryClipJson;
  const cmPrimaryClipDescJson = ClipboardManager.prototype._primaryClipDescriptionJson;
  const cmSetPrimaryClipJson = ClipboardManager.prototype._setPrimaryClipJson;
  delete ClipboardManager.prototype._primaryClipJson;
  delete ClipboardManager.prototype._primaryClipDescriptionJson;
  delete ClipboardManager.prototype._setPrimaryClipJson;

  Object.defineProperty(ClipboardManager.prototype, 'primaryClip', {
    get() {
      const raw = cmPrimaryClipJson.call(this);
      return raw === null ? null : new ClipData(kClipToken, raw);
    },
    set(value) {
      if (value == null) {
        cmSetPrimaryClipJson.call(this, null);
        return;
      }
      const payload = clipPayloadOf(value);
      if (payload === undefined) {
        throw new TypeError("Failed to set the 'primaryClip' property on 'ClipboardManager': the value is not of type 'ClipData'.");
      }
      cmSetPrimaryClipJson.call(this, JSON.stringify(payload));
    },
    enumerable: true,
    configurable: true,
  });

  Object.defineProperty(ClipboardManager.prototype, 'primaryClipDescription', {
    get() {
      const raw = cmPrimaryClipDescJson.call(this);
      return raw === null ? null : new ClipDescription(kClipToken, raw);
    },
    enumerable: true,
    configurable: true,
  });

  let clipboardInstance = null;
  Object.defineProperty(Application.prototype, 'clipboardManager', {
    get() {
      if (clipboardInstance === null) clipboardInstance = nativeCallObject(this, '@clipboardManager', []);
      return clipboardInstance;
    },
    enumerable: true,
    configurable: true,
  });

  Object.assign(ctx, {
    clipDataOf: (raw) => new ClipData(kClipToken, raw),
    clipPayloadOf: (v) => clipPayloadOf(v),
  });

  // ---------- 4. Toast ----------

  const NativeToast = globalThis.Toast;
  const nativeToastSetText = NativeToast.prototype._setText;
  const nativeToastSetDuration = NativeToast.prototype._setDuration;
  const nativeToastShow = NativeToast.prototype.show;
  const nativeToastCancel = NativeToast.prototype.cancel;
  delete NativeToast.prototype._setText;
  delete NativeToast.prototype._setDuration;

  const kToastState = Symbol('toast');
  const toastHeld = new Map();
  let lastToastOrder = 0;

  function toastStateOf(toast, what) {
    const state = isObject(toast) ? toast[kToastState] : undefined;
    if (state === undefined) throw new TypeError(what + ': Illegal invocation');
    return state;
  }

  function onToastShow(e) {
    const toast = e.target;
    const entry = toastHeld.get(toast);
    if (entry === undefined) {
      toastHeld.set(toast, { order: ++lastToastOrder, shown: true });
      return;
    }
    entry.shown = true;
    for (const [other, { order, shown }] of toastHeld) {
      if (!shown && order < entry.order) toastHeld.delete(other);
    }
  }

  function onToastClose(e) {
    toastHeld.delete(e.target);
  }

  function checkToastDuration(v, where) {
    const s = String(v);
    if (s === 'short' || s === 'long') return s;
    throw new TypeError(where + ' has no value ' + JSON.stringify(s) + '; expected one of: short / long');
  }

  class Toast extends NativeToast {
    constructor(options) {
      const where = "Failed to construct 'Toast'";
      if (arguments.length < 1) throw new TypeError(where + ': 1 argument required, but only 0 present.');
      const dict = options == null ? {} : options;
      if (!isObject(dict)) throw new TypeError(where + ": parameter 1 is not of type 'object'.");
      const duration = dict.duration === undefined
        ? 'short'
        : checkToastDuration(dict.duration, where + ': duration');
      if (dict.text === undefined) throw new TypeError(where + ': required member text is undefined.');
      const text = toText(dict.text);
      super(text, duration);
      Object.defineProperty(this, kToastState, { value: { text, duration } });
      addEventListenerOn(this, 'show', onToastShow);
      addEventListenerOn(this, 'close', onToastClose);
    }

    get text() { return toastStateOf(this, 'text').text; }
    set text(v) {
      const state = toastStateOf(this, 'text');
      state.text = toText(v);
      nativeToastSetText.call(this, state.text);
    }

    get duration() { return toastStateOf(this, 'duration').duration; }
    set duration(v) {
      const state = toastStateOf(this, 'duration');
      const s = String(v);
      if (s !== 'short' && s !== 'long') {
        console.warn('[Nacre] duration has no value ' + JSON.stringify(s) + '; expected one of: short / long, ignored');
        return;
      }
      state.duration = s;
      nativeToastSetDuration.call(this, s);
    }

    show() {
      toastStateOf(this, 'show');
      const entry = toastHeld.get(this);
      if (entry === undefined) toastHeld.set(this, { order: ++lastToastOrder, shown: false });
      else if (!entry.shown) entry.order = ++lastToastOrder;
      nativeToastShow.call(this);
    }

    cancel() {
      toastStateOf(this, 'cancel');
      const entry = toastHeld.get(this);
      if (entry !== undefined && !entry.shown) toastHeld.delete(this);
      nativeToastCancel.call(this);
    }
  }
  define(globalThis, 'Toast', Toast);

  // ---------- 5. Permissions ----------

  const nativeIsActivityDestroyed = Activity.prototype._isDestroyed;
  const nativeShouldShowRationale = Activity.prototype._shouldShowRequestPermissionRationale;
  const nativeRequestPermissions = Activity.prototype._requestPermissions;
  delete Activity.prototype._isDestroyed;
  delete Activity.prototype._shouldShowRequestPermissionRationale;
  delete Activity.prototype._requestPermissions;

  const failedPerm = (method, on) => "Failed to execute '" + method + "' on '" + on + "'";

  function requirePermArg(count, method, on) {
    if (count < 1) throw new TypeError(failedPerm(method, on) + ': 1 argument required, but only 0 present.');
  }

  function permissionName(v, method, on) {
    const name = toText(v);
    if (name === '') throw new TypeError(failedPerm(method, on) + ': the permission name is empty');
    return name;
  }

  function destroyedPermError(method) {
    return new DOMException(failedPerm(method, 'Activity') + ': the activity has been destroyed', 'InvalidStateError');
  }

  let declaredPerms = null;
  function declaredPermissions() {
    if (declaredPerms === null) declaredPerms = Object.freeze(nativeGet(application, '@requestedPermissions'));
    return declaredPerms;
  }

  define(Application.prototype, 'checkSelfPermission', function checkSelfPermission(permission) {
    requirePermArg(arguments.length, 'checkSelfPermission', 'Application');
    const name = permissionName(permission, 'checkSelfPermission', 'Application');
    return nativeCheckSelfPermission(name);
  });

  define(Activity.prototype, 'shouldShowRequestPermissionRationale', function shouldShowRequestPermissionRationale(permission) {
    requirePermArg(arguments.length, 'shouldShowRequestPermissionRationale', 'Activity');
    const name = permissionName(permission, 'shouldShowRequestPermissionRationale', 'Activity');
    if (nativeIsActivityDestroyed.call(this)) throw destroyedPermError('shouldShowRequestPermissionRationale');
    return nativeShouldShowRationale.call(this, name);
  });

  const pendingPerms = new WeakSet();

  define(Activity.prototype, 'requestPermissions', function requestPermissions(permissions) {
    const what = failedPerm('requestPermissions', 'Activity');
    requirePermArg(arguments.length, 'requestPermissions', 'Activity');
    if (!isObject(permissions) || typeof permissions[Symbol.iterator] !== 'function') {
      throw new TypeError(what + ': expected an array of permission names, got ' + describeValue(permissions));
    }
    const names = [];
    for (const v of permissions) {
      const name = toText(v);
      if (!names.includes(name)) names.push(name);
    }
    if (names.length === 0) throw new RangeError(what + ': at least one permission name is required');
    const known = declaredPermissions();
    for (const name of names) {
      if (!known.includes(name)) {
        throw new TypeError(what + ': ' + JSON.stringify(name) + " is not declared in the App's manifest; " +
                            'add it to "permissions" in nacre.config.json. Declared: ' +
                            (known.length > 0 ? known.join(' / ') : 'none'));
      }
    }
    if (nativeIsActivityDestroyed.call(this)) throw destroyedPermError('requestPermissions');
    if (pendingPerms.has(this)) {
      throw new DOMException(what + ': another permission request on this activity is still waiting for its answer',
                             'InvalidStateError');
    }
    pendingPerms.add(this);
    const done = () => { pendingPerms.delete(this); };
    let answer;
    try {
      answer = new Promise((resolve, reject) => {
        nativeRequestPermissions.call(this, names, (result) => {
          if (result && typeof result === 'object' && result['@error']) {
            const e = result['@error'];
            if (e.name === 'RangeError') reject(new RangeError(e.message));
            else if (e.name === 'TypeError') reject(new TypeError(e.message));
            else reject(new DOMException(e.message, e.name || 'AbortError'));
          } else {
            resolve(result);
          }
        });
      });
    } catch (err) {
      done();
      throw err;
    }
    return answer.then(
      (result) => { done(); return result; },
      (err) => { done(); throw err; },
    );
  });

  Object.assign(ctx, {
    clipPayloadOf,
    wrapClipData: (raw) => new ClipData(kClipToken, raw),
    isActivityDestroyed: (act) => nativeIsActivityDestroyed.call(act),
  });
})
