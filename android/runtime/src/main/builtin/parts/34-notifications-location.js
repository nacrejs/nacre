// Local notifications (application.notificationManager) and system location (application.locationManager).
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
    dispatchEventOn,
    kSubscribe,
    nativeCallAsync,
    nativeCallObject,
    removeEventListenerOn,
    subscribeNative,
    toInteger,
    toText,
    toTextOrNull,
  } = ctx;

  const Build = globalThis.Build;
  const sdkInt = Build && Build.VERSION ? Build.VERSION.SDK_INT : 30;
  const sdk31 = sdkInt >= 31;
  const sdk34 = sdkInt >= 34;

  const INT_MAX = 2147483647;
  const INT_MIN = -2147483648;
  const DEFAULT_SOUND = 'content://settings/system/notification_sound';

  const IMPORTANCES = new Set(['none', 'min', 'low', 'default', 'high']);
  const VISIBILITIES = new Set(['secret', 'private', 'public']);
  const QUALITIES = new Set(['highAccuracy', 'balancedPowerAccuracy', 'lowPower']);

  const isObject = (v) => v !== null && (typeof v === 'object' || typeof v === 'function');
  const failed = (method, on) => "Failed to execute '" + method + "' on '" + on + "'";

  function requireArguments(count, needed, method, on) {
    if (count < needed) {
      throw new TypeError(failed(method, on) + ': ' + needed + ' argument' + (needed > 1 ? 's' : '') +
                          ' required, but only ' + count + ' present.');
    }
  }

  function requiredText(v, what) {
    if (v === undefined) throw new TypeError(what + ' is required');
    const text = toText(v);
    if (text === '') throw new TypeError(what + ' is empty');
    return text;
  }

  function integerIn(v, what, min, max) {
    const n = toInteger(v, what);
    if (n < min || n > max) throw new RangeError(what + ' must be between ' + min + ' and ' + max + ', got ' + n);
    return n;
  }

  function finiteNumber(v, what) {
    const n = Number(v);
    if (!Number.isFinite(n)) throw new TypeError(what + ' must be a finite number, got ' + describeValue(v));
    return n;
  }

  function enumCheck(allowed, v, what) {
    const s = toText(v);
    if (!allowed.has(s)) {
      throw new TypeError(what + ': invalid value ' + JSON.stringify(s));
    }
    return s;
  }

  function int32Color(v, what) {
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      throw new TypeError(what + ' must be a finite ARGB color integer, got ' + describeValue(v));
    }
    return Math.trunc(v) | 0;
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

  // ==================== Notifications ====================

  let channelPayload;
  let channelFromSystem;

  class NotificationChannel {
    #id;
    #name;
    #importance;
    #description;
    #showBadge;
    #lightColor;
    #vibrationPattern;
    #lockscreenVisibility;
    #bypassDnd;
    #sound;

    constructor(init) {
      const what = "Failed to construct 'NotificationChannel'";
      if (arguments.length < 1) throw new TypeError(what + ': 1 argument required, but only 0 present.');
      const o = init == null ? {} : init;
      if (!isObject(o)) throw new TypeError(what + ': init must be an object, got ' + describeValue(init));
      this.#id = requiredText(o.id, what + ': init.id');
      this.#name = requiredText(o.name, what + ': init.name');
      if (o.importance === undefined) throw new TypeError(what + ': init.importance is required');
      this.#importance = enumCheck(IMPORTANCES, o.importance, what + ': init.importance');
      this.#description = toTextOrNull(o.description);
      this.#showBadge = o.showBadge === undefined ? true : Boolean(o.showBadge);
      this.#lightColor = o.lightColor == null ? null : int32Color(o.lightColor, what + ': init.lightColor');
      if (o.vibrationPattern == null) {
        this.#vibrationPattern = null;
      } else {
        const v = o.vibrationPattern;
        if (!isObject(v) || typeof v[Symbol.iterator] !== 'function') {
          throw new TypeError(what + ': init.vibrationPattern must be an iterable of durations, got ' + describeValue(v));
        }
        this.#vibrationPattern = Object.freeze(Array.from(v, (ms) =>
          integerIn(ms, what + ': init.vibrationPattern', 0, Number.MAX_SAFE_INTEGER)));
      }
      this.#lockscreenVisibility = null;
      this.#bypassDnd = false;
      if (o.sound === undefined) {
        this.#sound = DEFAULT_SOUND;
      } else {
        this.#sound = o.sound === null ? null : requiredText(o.sound, what + ': init.sound');
      }
      Object.freeze(this);
    }

    get id() { return this.#id; }
    get name() { return this.#name; }
    get importance() { return this.#importance; }
    get description() { return this.#description; }
    get showBadge() { return this.#showBadge; }
    get lightColor() { return this.#lightColor; }
    get vibrationPattern() { return this.#vibrationPattern; }
    get lockscreenVisibility() { return this.#lockscreenVisibility; }
    get bypassDnd() { return this.#bypassDnd; }
    get sound() { return this.#sound; }

    static {
      channelPayload = (c) => ({
        id: c.#id,
        name: c.#name,
        importance: c.#importance,
        description: c.#description,
        showBadge: c.#showBadge,
        lightColor: c.#lightColor,
        vibrationPattern: c.#vibrationPattern === null ? null : c.#vibrationPattern.slice(),
        sound: c.#sound,
      });
      channelFromSystem = (raw) => {
        const c = new NotificationChannel({
          id: raw.id,
          name: raw.name,
          importance: raw.importance,
          description: raw.description,
          showBadge: raw.showBadge,
          lightColor: raw.lightColor,
          vibrationPattern: raw.vibrationPattern,
          sound: raw.sound,
        });
        c.#lockscreenVisibility = raw.lockscreenVisibility ?? null;
        c.#bypassDnd = Boolean(raw.bypassDnd);
        return c;
      };
    }
  }
  define(globalThis, 'NotificationChannel', NotificationChannel);

  let notificationPayload;

  function bitmapOption(v, what) {
    if (v == null) return null;
    const Bitmap = globalThis.Bitmap;
    if (typeof Bitmap !== 'function' || !(v instanceof Bitmap)) {
      throw new TypeError(what + ' must be a Bitmap, got ' + describeValue(v));
    }
    return v;
  }

  function styleOf(v, what) {
    if (v == null) return null;
    if (!isObject(v)) throw new TypeError(what + ' must be an object, got ' + describeValue(v));
    const type = requiredText(v.type, what + '.type');
    const bigContentTitle = toTextOrNull(v.bigContentTitle);
    const summaryText = toTextOrNull(v.summaryText);
    if (type === 'bigText') {
      return Object.freeze({
        type,
        bigText: requiredText(v.bigText, what + '.bigText'),
        bigContentTitle,
        summaryText,
      });
    }
    if (type === 'bigPicture') {
      const pic = bitmapOption(v.bigPicture, what + '.bigPicture');
      if (pic === null) throw new TypeError(what + '.bigPicture is required');
      return Object.freeze({ type, bigPicture: pic, bigContentTitle, summaryText });
    }
    if (type === 'inbox') {
      if (!isObject(v.lines) || typeof v.lines[Symbol.iterator] !== 'function') {
        throw new TypeError(what + '.lines must be an iterable of strings, got ' + describeValue(v.lines));
      }
      const lines = Object.freeze(Array.from(v.lines, (line) => toText(line)));
      return Object.freeze({ type, lines, bigContentTitle, summaryText });
    }
    throw new TypeError(what + ': unknown style ' + JSON.stringify(type));
  }

  class ANotification {
    #channelId;
    #contentTitle;
    #contentText;
    #subText;
    #smallIcon;
    #largeIcon;
    #autoCancel;
    #ongoing;
    #onlyAlertOnce;
    #when;
    #showWhen;
    #category;
    #color;
    #number;
    #visibility;
    #publicVersion;
    #timeoutAfter;
    #progress;
    #style;
    #actions;
    #data;

    constructor(options) {
      const what = "Failed to construct 'ANotification'";
      if (arguments.length < 1) throw new TypeError(what + ': 1 argument required, but only 0 present.');
      const o = options == null ? {} : options;
      if (!isObject(o)) throw new TypeError(what + ': options must be an object, got ' + describeValue(options));
      this.#channelId = requiredText(o.channelId, what + ': options.channelId');
      this.#contentTitle = toTextOrNull(o.contentTitle);
      this.#contentText = toTextOrNull(o.contentText);
      this.#subText = toTextOrNull(o.subText);
      this.#smallIcon = bitmapOption(o.smallIcon, what + ': options.smallIcon');
      this.#largeIcon = bitmapOption(o.largeIcon, what + ': options.largeIcon');
      this.#autoCancel = Boolean(o.autoCancel);
      this.#ongoing = Boolean(o.ongoing);
      this.#onlyAlertOnce = Boolean(o.onlyAlertOnce);
      this.#when = o.when == null ? null : integerIn(o.when, what + ': options.when', 0, Number.MAX_SAFE_INTEGER);
      this.#showWhen = Boolean(o.showWhen);
      this.#category = toTextOrNull(o.category);
      this.#color = o.color == null ? null : int32Color(o.color, what + ': options.color');
      this.#number = o.number === undefined ? 0 : integerIn(o.number, what + ': options.number', 0, INT_MAX);
      this.#visibility = o.visibility === undefined
        ? 'private'
        : enumCheck(VISIBILITIES, o.visibility, what + ': options.visibility');
      if (o.publicVersion == null) {
        this.#publicVersion = null;
      } else {
        if (!(o.publicVersion instanceof ANotification)) {
          throw new TypeError(what + ': options.publicVersion must be an ANotification, got ' +
                              describeValue(o.publicVersion));
        }
        this.#publicVersion = o.publicVersion;
      }
      this.#timeoutAfter = o.timeoutAfter == null
        ? null
        : integerIn(o.timeoutAfter, what + ': options.timeoutAfter', 1, INT_MAX);
      if (o.progress == null) {
        this.#progress = null;
      } else {
        const p = o.progress;
        if (!isObject(p)) throw new TypeError(what + ': options.progress must be an object, got ' + describeValue(p));
        const max = integerIn(p.max, what + ': options.progress.max', 0, INT_MAX);
        const progress = p.progress === undefined ? 0 : integerIn(p.progress, what + ': options.progress.progress', 0, max);
        this.#progress = Object.freeze({ max, progress, indeterminate: Boolean(p.indeterminate) });
      }
      this.#style = styleOf(o.style, what + ': options.style');
      const actions = o.actions === undefined ? [] : o.actions;
      if (!isObject(actions) || typeof actions[Symbol.iterator] !== 'function') {
        throw new TypeError(what + ': options.actions must be an iterable, got ' + describeValue(actions));
      }
      const list = Array.from(actions, (a) => {
        if (!isObject(a)) throw new TypeError(what + ': an action must be an object, got ' + describeValue(a));
        return Object.freeze({
          id: requiredText(a.id, what + ': action.id'),
          title: requiredText(a.title, what + ': action.title'),
        });
      });
      if (list.length > 3) throw new RangeError(what + ': at most 3 actions, got ' + list.length);
      this.#actions = Object.freeze(list);
      if (o.data == null) {
        this.#data = null;
      } else {
        checkPlainData(o.data, 'data', { verb: 'attached to a notification' });
        this.#data = JSON.stringify(o.data);
      }
      Object.freeze(this);
    }

    get channelId() { return this.#channelId; }
    get contentTitle() { return this.#contentTitle; }
    get contentText() { return this.#contentText; }
    get subText() { return this.#subText; }
    get smallIcon() { return this.#smallIcon; }
    get largeIcon() { return this.#largeIcon; }
    get autoCancel() { return this.#autoCancel; }
    get ongoing() { return this.#ongoing; }
    get onlyAlertOnce() { return this.#onlyAlertOnce; }
    get when() { return this.#when; }
    get showWhen() { return this.#showWhen; }
    get category() { return this.#category; }
    get color() { return this.#color; }
    get number() { return this.#number; }
    get visibility() { return this.#visibility; }
    get publicVersion() { return this.#publicVersion; }
    get timeoutAfter() { return this.#timeoutAfter; }
    get progress() { return this.#progress; }
    get style() { return this.#style; }
    get actions() { return this.#actions; }
    get data() { return this.#data === null ? null : JSON.parse(this.#data); }

    static {
      notificationPayload = (n, bitmaps) => {
        const ref = (bitmap) => {
          if (bitmap === null) return null;
          bitmaps.push(bitmap);
          return bitmaps.length - 1;
        };
        let style = null;
        if (n.#style !== null) {
          style = { ...n.#style };
          if (style.type === 'bigPicture') {
            style.bigPictureIndex = ref(style.bigPicture);
            delete style.bigPicture;
          }
          if (style.type === 'inbox') style.lines = style.lines.slice();
        }
        return {
          channelId: n.#channelId,
          contentTitle: n.#contentTitle,
          contentText: n.#contentText,
          subText: n.#subText,
          smallIconIndex: ref(n.#smallIcon),
          largeIconIndex: ref(n.#largeIcon),
          autoCancel: n.#autoCancel,
          ongoing: n.#ongoing,
          onlyAlertOnce: n.#onlyAlertOnce,
          showWhen: n.#showWhen,
          when: n.#when,
          category: n.#category,
          color: n.#color,
          number: n.#number,
          visibility: n.#visibility,
          publicVersion: n.#publicVersion === null ? null : notificationPayload(n.#publicVersion, bitmaps),
          timeoutAfter: n.#timeoutAfter,
          progress: n.#progress === null ? null : { ...n.#progress },
          style,
          actions: n.#actions.map((a) => ({ ...a })),
          data: n.#data,
        };
      };
    }
  }
  define(globalThis, 'ANotification', ANotification);

  const NotificationEvent = defineEventClass('NotificationEvent', Event, {
    id: ['integer', undefined],
    tag: ['string?', null],
    action: ['string', ''],
    data: ['any', null],
    activity: ['any', null],
  }, {
    check(o, ctorName) {
      if (o.id === undefined) throw new TypeError("Failed to construct '" + ctorName + "': init.id is required");
      if (o.activity != null && !(o.activity instanceof Activity)) {
        throw new TypeError("Failed to construct '" + ctorName + "': init.activity must be an Activity or null");
      }
    },
  });

  defineEventClass('ChannelBlockChangeEvent', Event, {
    channelId: ['string', undefined],
    isBlocked: ['boolean', false],
  }, {
    check(o, ctorName) {
      if (o.channelId === undefined) {
        throw new TypeError("Failed to construct '" + ctorName + "': init.channelId is required");
      }
    },
  });

  const NotificationManager = globalThis.NotificationManager;
  if (typeof NotificationManager === 'function') {
    const proto = NotificationManager.prototype;
    const channelsDesc = Object.getOwnPropertyDescriptor(proto, '_notificationChannelsJson');
    const activeDesc = Object.getOwnPropertyDescriptor(proto, '_activeNotificationsJson');
    const createRaw = proto._createNotificationChannel;
    const getRaw = proto._getNotificationChannelJson;
    const notifyRaw = proto._notifyRaw;
    const cancelRaw = proto._cancelRaw;
    delete proto._notificationChannelsJson;
    delete proto._activeNotificationsJson;
    delete proto._createNotificationChannel;
    delete proto._getNotificationChannelJson;
    delete proto._notifyRaw;
    delete proto._cancelRaw;

    Object.defineProperty(proto, 'notificationChannels', {
      get() {
        const list = JSON.parse(channelsDesc.get.call(this));
        return Object.freeze(list.map(channelFromSystem));
      },
      enumerable: true,
      configurable: true,
    });

    Object.defineProperty(proto, 'activeNotifications', {
      get() {
        const list = JSON.parse(activeDesc.get.call(this));
        return Object.freeze(list.map((n) => Object.freeze(n)));
      },
      enumerable: true,
      configurable: true,
    });

    define(proto, 'createNotificationChannel', function createNotificationChannel(channel) {
      requireArguments(arguments.length, 1, 'createNotificationChannel', 'NotificationManager');
      if (!(channel instanceof NotificationChannel)) {
        throw new TypeError(failed('createNotificationChannel', 'NotificationManager') +
                            ': expected a NotificationChannel, got ' + describeValue(channel));
      }
      createRaw.call(this, JSON.stringify(channelPayload(channel)));
    });

    define(proto, 'getNotificationChannel', function getNotificationChannel(id) {
      requireArguments(arguments.length, 1, 'getNotificationChannel', 'NotificationManager');
      const raw = JSON.parse(getRaw.call(this, toText(id)));
      return raw === null ? null : channelFromSystem(raw);
    });

    define(proto, 'notify', function notify(id, notification, options) {
      const what = failed('notify', 'NotificationManager');
      requireArguments(arguments.length, 2, 'notify', 'NotificationManager');
      const intId = integerIn(id, what + ': id', INT_MIN, INT_MAX);
      if (!(notification instanceof ANotification)) {
        throw new TypeError(what + ': expected an ANotification, got ' + describeValue(notification));
      }
      let tag = null;
      if (options != null) {
        if (!isObject(options)) throw new TypeError(what + ': options must be an object, got ' + describeValue(options));
        tag = toTextOrNull(options.tag);
      }
      const bitmaps = [];
      const spec = notificationPayload(notification, bitmaps);
      settled(JSON.parse(notifyRaw.call(this, intId, tag, JSON.stringify(spec), bitmaps)));
    });

    define(proto, 'cancel', function cancel(id, options) {
      const what = failed('cancel', 'NotificationManager');
      requireArguments(arguments.length, 1, 'cancel', 'NotificationManager');
      const intId = integerIn(id, what + ': id', INT_MIN, INT_MAX);
      let tag = null;
      if (options != null) {
        if (!isObject(options)) throw new TypeError(what + ': options must be an object, got ' + describeValue(options));
        tag = toTextOrNull(options.tag);
      }
      cancelRaw.call(this, intId, tag);
    });
  }

  const origAppSubscribe = Application.prototype[kSubscribe];
  define(Application.prototype, kSubscribe, function (type, on) {
    if (type === 'notificationclose') {
      subscribeNative(this, type, on);
      return;
    }
    if (typeof origAppSubscribe === 'function') origAppSubscribe.call(this, type, on);
  });

  let cachedNotificationManager = null;
  Object.defineProperty(Application.prototype, 'notificationManager', {
    get() {
      if (cachedNotificationManager === null) {
        cachedNotificationManager = nativeCallObject(application, 'notificationManager', []);
      }
      return cachedNotificationManager;
    },
    enumerable: true,
    configurable: true,
  });

  ctx.onNotificationClick = function onNotificationClick(activity, payload) {
    if (!payload || typeof payload !== 'object') return;
    dispatchEventOn(application, new NotificationEvent('notificationclick', { ...payload, activity }));
  };

  // ==================== Location ====================

  const LocationManager = globalThis.LocationManager;
  const monotonicNowMs = typeof LocationManager === 'function' ? LocationManager._monotonicNowMs : null;
  if (typeof LocationManager === 'function') delete LocationManager._monotonicNowMs;

  let clockOffset = null;
  function perfOf(monotonicMs) {
    if (clockOffset === null && typeof monotonicNowMs === 'function') {
      const before = globalThis.performance.now();
      const now = monotonicNowMs();
      const after = globalThis.performance.now();
      clockOffset = now - (before + after) / 2;
    }
    return clockOffset === null ? monotonicMs : monotonicMs - clockOffset;
  }

  const optionalFinite = (v, what) => (v == null ? null : finiteNumber(v, what));

  const OPTIONAL_LOC_FIELDS = [
    'altitude', 'accuracy', 'verticalAccuracy', 'bearing', 'bearingAccuracy',
    'speed', 'speedAccuracy', 'elapsedRealtimeUncertainty', 'elapsedRealtime',
  ];
  if (sdk34) OPTIONAL_LOC_FIELDS.push('mslAltitude', 'mslAltitudeAccuracy');

  const f32 = Math.fround;
  function computeDistanceAndBearing(lat1Deg, lon1Deg, lat2Deg, lon2Deg) {
    const MAXITERS = 20;
    const lat1 = lat1Deg * Math.PI / 180.0;
    const lat2 = lat2Deg * Math.PI / 180.0;
    const lon1 = lon1Deg * Math.PI / 180.0;
    const lon2 = lon2Deg * Math.PI / 180.0;
    const a = 6378137.0;
    const b = 6356752.3142;
    const f = (a - b) / a;
    const aSqMinusBSqOverBSq = (a * a - b * b) / (b * b);
    const l = lon2 - lon1;
    let aA = 0.0;
    const u1 = Math.atan((1.0 - f) * Math.tan(lat1));
    const u2 = Math.atan((1.0 - f) * Math.tan(lat2));
    const cosU1 = Math.cos(u1);
    const cosU2 = Math.cos(u2);
    const sinU1 = Math.sin(u1);
    const sinU2 = Math.sin(u2);
    const cosU1cosU2 = cosU1 * cosU2;
    const sinU1sinU2 = sinU1 * sinU2;
    let sigma = 0.0;
    let deltaSigma = 0.0;
    let cosSigma = 0.0;
    let sinSigma = 0.0;
    let cosLambda = 0.0;
    let sinLambda = 0.0;
    let lambda = l;
    for (let iter = 0; iter < MAXITERS; iter++) {
      const lambdaOrig = lambda;
      cosLambda = Math.cos(lambda);
      sinLambda = Math.sin(lambda);
      const t1 = cosU2 * sinLambda;
      const t2 = cosU1 * sinU2 - sinU1 * cosU2 * cosLambda;
      sinSigma = Math.sqrt(t1 * t1 + t2 * t2);
      cosSigma = sinU1sinU2 + cosU1cosU2 * cosLambda;
      sigma = Math.atan2(sinSigma, cosSigma);
      const sinAlpha = sinSigma === 0 ? 0.0 : cosU1cosU2 * sinLambda / sinSigma;
      const cosSqAlpha = 1.0 - sinAlpha * sinAlpha;
      const cos2SM = cosSqAlpha === 0 ? 0.0 : cosSigma - 2.0 * sinU1sinU2 / cosSqAlpha;
      const uSquared = cosSqAlpha * aSqMinusBSqOverBSq;
      aA = 1 + (uSquared / 16384.0) * (4096.0 + uSquared * (-768 + uSquared * (320.0 - 175.0 * uSquared)));
      const bB = (uSquared / 1024.0) * (256.0 + uSquared * (-128.0 + uSquared * (74.0 - 47.0 * uSquared)));
      const cC = (f / 16.0) * cosSqAlpha * (4.0 + f * (4.0 - 3.0 * cosSqAlpha));
      const cos2SMSq = cos2SM * cos2SM;
      deltaSigma = bB * sinSigma * (cos2SM + (bB / 4.0) * (cosSigma * (-1.0 + 2.0 * cos2SMSq) -
                   (bB / 6.0) * cos2SM * (-3.0 + 4.0 * sinSigma * sinSigma) * (-3.0 + 4.0 * cos2SMSq)));
      lambda = l + (1.0 - cC) * f * sinAlpha *
               (sigma + cC * sinSigma * (cos2SM + cC * cosSigma * (-1.0 + 2.0 * cos2SMSq)));
      const delta = (lambda - lambdaOrig) / lambda;
      if (Math.abs(delta) < 1.0e-12) break;
    }
    const toDegrees = f32(180.0 / Math.PI);
    const distance = f32(b * aA * (sigma - deltaSigma));
    const initialBearing = f32(f32(Math.atan2(cosU2 * sinLambda, cosU1 * sinU2 - sinU1 * cosU2 * cosLambda)) * toDegrees);
    const finalBearing = f32(f32(Math.atan2(cosU1 * sinLambda, -sinU1 * cosU2 + cosU1 * sinU2 * cosLambda)) * toDegrees);
    return { distance, initialBearing, finalBearing };
  }

  function pointOf(v, what) {
    if (!isObject(v)) throw new TypeError(what + ': expected an object with latitude and longitude, got ' + describeValue(v));
    return { latitude: finiteNumber(v.latitude, what + ': latitude'), longitude: finiteNumber(v.longitude, what + ': longitude') };
  }

  class ALocation {
    #provider;
    #latitude;
    #longitude;
    #time;
    #isMock;
    #optional;

    constructor(init) {
      const what = "Failed to construct 'ALocation'";
      const o = init == null ? {} : init;
      if (!isObject(o)) throw new TypeError(what + ': init must be an object, got ' + describeValue(init));
      this.#provider = toTextOrNull(o.provider);
      this.#latitude = o.latitude === undefined ? 0 : finiteNumber(o.latitude, what + ': init.latitude');
      this.#longitude = o.longitude === undefined ? 0 : finiteNumber(o.longitude, what + ': init.longitude');
      this.#time = o.time === undefined ? 0 : finiteNumber(o.time, what + ': init.time');
      this.#isMock = Boolean(o.isMock);
      const values = Object.create(null);
      for (const key of OPTIONAL_LOC_FIELDS) values[key] = optionalFinite(o[key], what + ': init.' + key);
      this.#optional = values;
      Object.freeze(this);
    }

    get provider() { return this.#provider; }
    get latitude() { return this.#latitude; }
    get longitude() { return this.#longitude; }
    get time() { return this.#time; }
    get elapsedRealtime() { return this.#optional.elapsedRealtime; }
    get altitude() { return this.#optional.altitude; }
    get accuracy() { return this.#optional.accuracy; }
    get verticalAccuracy() { return this.#optional.verticalAccuracy; }
    get bearing() { return this.#optional.bearing; }
    get bearingAccuracy() { return this.#optional.bearingAccuracy; }
    get speed() { return this.#optional.speed; }
    get speedAccuracy() { return this.#optional.speedAccuracy; }
    get elapsedRealtimeUncertainty() { return this.#optional.elapsedRealtimeUncertainty; }
    get mslAltitude() { return this.#optional.mslAltitude ?? null; }
    get mslAltitudeAccuracy() { return this.#optional.mslAltitudeAccuracy ?? null; }
    get isMock() { return this.#isMock; }

    distanceTo(dest) {
      requireArguments(arguments.length, 1, 'distanceTo', 'ALocation');
      const d = pointOf(dest, failed('distanceTo', 'ALocation'));
      return computeDistanceAndBearing(this.#latitude, this.#longitude, d.latitude, d.longitude).distance;
    }

    bearingTo(dest) {
      requireArguments(arguments.length, 1, 'bearingTo', 'ALocation');
      const d = pointOf(dest, failed('bearingTo', 'ALocation'));
      return computeDistanceAndBearing(this.#latitude, this.#longitude, d.latitude, d.longitude).initialBearing;
    }

    static distanceBetween(start, end) {
      requireArguments(arguments.length, 2, 'distanceBetween', 'ALocation');
      const what = failed('distanceBetween', 'ALocation');
      const s = pointOf(start, what);
      const e = pointOf(end, what);
      return computeDistanceAndBearing(s.latitude, s.longitude, e.latitude, e.longitude);
    }
  }
  if (!sdk34) {
    delete ALocation.prototype.mslAltitude;
    delete ALocation.prototype.mslAltitudeAccuracy;
  }
  define(globalThis, 'ALocation', ALocation);

  function locationOf(raw) {
    const init = { ...raw };
    if (raw.elapsedRealtime !== undefined && raw.elapsedRealtime !== null) {
      init.elapsedRealtime = perfOf(raw.elapsedRealtime);
    }
    return new ALocation(init);
  }

  const LocationChangeEvent = defineEventClass('LocationChangeEvent', Event, {
    provider: ['string', undefined],
    locations: [(v, what) => {
      if (!isObject(v) || typeof v[Symbol.iterator] !== 'function') {
        throw new TypeError(what + ' must be an array of ALocation, got ' + describeValue(v));
      }
      const list = Array.from(v);
      for (const l of list) {
        if (!(l instanceof ALocation)) {
          throw new TypeError(what + ' must be an array of ALocation, got ' + describeValue(l));
        }
      }
      return Object.freeze(list);
    }, () => Object.freeze([])],
  }, {
    check(o, ctorName) {
      if (o.provider === undefined) {
        throw new TypeError("Failed to construct '" + ctorName + "': init.provider is required");
      }
    },
  });

  if (typeof LocationManager === 'function') {
    const proto = LocationManager.prototype;
    const getProvidersJson = proto._getProvidersJson;
    const getLastKnownJson = proto._getLastKnownLocationJson;
    const requestUpdatesRaw = proto._requestUpdatesRaw;
    const removeUpdatesRaw = proto._removeUpdates;
    const cancelCurrentRaw = proto._cancelCurrentLocation;
    delete proto._getProvidersJson;
    delete proto._getLastKnownLocationJson;
    delete proto._requestUpdatesRaw;
    delete proto._removeUpdates;
    delete proto._cancelCurrentLocation;

    const optionsObject = (options, what) => {
      const o = options == null ? {} : options;
      if (!isObject(o)) throw new TypeError(what + ': options must be an object, got ' + describeValue(options));
      return o;
    };

    const integerOption = (v, what, min) => {
      if (v == null) return null;
      const n = toInteger(v, what);
      if (n < min) throw new RangeError(what + ' must be at least ' + min + ', got ' + n);
      return n;
    };

    const notOnAndroid11 = (o, names, what) => {
      if (sdk31) return;
      for (const name of names) {
        if (o[name] !== undefined) {
          throw new DOMException(what + ': ' + name + ' needs Android 12 or later', 'NotSupportedError');
        }
      }
    };

    const providerArgument = (manager, v, what) => {
      const name = toText(v);
      if (name === '') throw new TypeError(what + ': the provider name is empty');
      const known = JSON.parse(getProvidersJson.call(manager, false));
      if (!known.includes(name)) {
        throw new TypeError(what + ': there is no provider named ' + JSON.stringify(name) +
                            '; this device has: ' + known.join(' / '));
      }
      return name;
    };

    let lastToken = 0;

    define(proto, 'getProviders', function getProviders(options) {
      const what = failed('getProviders', 'LocationManager');
      const o = optionsObject(options, what);
      return Object.freeze(JSON.parse(getProvidersJson.call(this, Boolean(o.enabledOnly))));
    });

    define(proto, 'getLastKnownLocation', function getLastKnownLocation(provider) {
      const what = failed('getLastKnownLocation', 'LocationManager');
      requireArguments(arguments.length, 1, 'getLastKnownLocation', 'LocationManager');
      const name = providerArgument(this, provider, what);
      const raw = settled(JSON.parse(getLastKnownJson.call(this, name)));
      return raw === null ? null : locationOf(raw);
    });

    define(proto, 'getCurrentLocation', function getCurrentLocation(provider, options) {
      const what = failed('getCurrentLocation', 'LocationManager');
      requireArguments(arguments.length, 1, 'getCurrentLocation', 'LocationManager');
      const name = providerArgument(this, provider, what);
      const o = optionsObject(options, what);
      notOnAndroid11(o, ['quality', 'duration'], what);
      const quality = o.quality === undefined ? null : enumCheck(QUALITIES, o.quality, what + ': quality');
      const duration = integerOption(o.duration, what + ': duration', 1);
      const signal = o.signal;
      if (signal !== undefined) {
        const AbortSignal = globalThis.AbortSignal;
        if (typeof AbortSignal !== 'function' || !(signal instanceof AbortSignal)) {
          throw new TypeError(what + ': signal must be an AbortSignal, got ' + describeValue(signal));
        }
        if (signal.aborted) return Promise.reject(signal.reason);
      }
      const token = ++lastToken;
      const answer = nativeCallAsync(application, '@getCurrentLocation', [name, quality, duration ?? 0, token]);
      return new Promise((resolve, reject) => {
        let done = false;
        const finish = () => {
          done = true;
          if (signal !== undefined) removeEventListenerOn(signal, 'abort', onAbort);
        };
        const onAbort = () => {
          if (done) return;
          finish();
          cancelCurrentRaw.call(this, token);
          reject(signal.reason);
        };
        if (signal !== undefined) addEventListenerOn(signal, 'abort', onAbort, { once: true });
        answer.then((raw) => {
          if (done) return;
          finish();
          try {
            const result = settled(raw);
            resolve(result === null ? null : locationOf(result));
          } catch (err) {
            reject(err);
          }
        }, (err) => {
          if (done) return;
          finish();
          reject(err);
        });
      });
    });

    define(proto, 'requestLocationUpdates', function requestLocationUpdates(provider, request) {
      const what = failed('requestLocationUpdates', 'LocationManager');
      requireArguments(arguments.length, 2, 'requestLocationUpdates', 'LocationManager');
      const name = providerArgument(this, provider, what);
      if (!isObject(request)) throw new TypeError(what + ': request must be an object, got ' + describeValue(request));
      if (request.interval === undefined) throw new TypeError(what + ': request.interval is required');
      notOnAndroid11(request, ['quality', 'minUpdateInterval', 'maxUpdates', 'duration', 'maxUpdateDelay'], what);
      const interval = integerOption(request.interval === null ? 0 : request.interval, what + ': interval', 0);
      let minUpdateDistance = 0;
      if (request.minUpdateDistance !== undefined) {
        minUpdateDistance = finiteNumber(request.minUpdateDistance, what + ': minUpdateDistance');
        if (minUpdateDistance < 0) {
          throw new RangeError(what + ': minUpdateDistance must be at least 0, got ' + minUpdateDistance);
        }
      }
      const quality = request.quality === undefined
        ? 'balancedPowerAccuracy'
        : enumCheck(QUALITIES, request.quality, what + ': quality');
      const payload = {
        interval,
        minUpdateDistance,
        quality,
        minUpdateInterval: integerOption(request.minUpdateInterval, what + ': minUpdateInterval', 0),
        maxUpdates: integerOption(request.maxUpdates, what + ': maxUpdates', 1),
        duration: integerOption(request.duration, what + ': duration', 1),
        maxUpdateDelay: integerOption(request.maxUpdateDelay, what + ': maxUpdateDelay', 0) ?? 0,
      };
      settled(JSON.parse(requestUpdatesRaw.call(this, name, JSON.stringify(payload))));
    });

    define(proto, 'removeUpdates', function removeUpdates(provider) {
      requireArguments(arguments.length, 1, 'removeUpdates', 'LocationManager');
      removeUpdatesRaw.call(this, toText(provider));
    });
  }

  let cachedLocationManager = null;
  Object.defineProperty(Application.prototype, 'locationManager', {
    get() {
      if (cachedLocationManager === null) {
        cachedLocationManager = nativeCallObject(application, 'locationManager', []);
      }
      return cachedLocationManager;
    },
    enumerable: true,
    configurable: true,
  });

  ctx.onLocationChange = function onLocationChange(manager, payload) {
    if (!payload || typeof payload !== 'object') return;
    const locations = Array.isArray(payload.locations) ? payload.locations.map(locationOf) : [];
    dispatchEventOn(manager, new LocationChangeEvent('locationchange', { provider: payload.provider, locations }));
  };
})
