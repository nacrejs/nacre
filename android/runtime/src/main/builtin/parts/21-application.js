// Application singleton, lifecycle/trimmemory/openurl/back events, and Activity event classes.
(function (ctx) {
  'use strict';

  const {
    ErrorEvent,
    Event,
    EventTarget,
    PromiseRejectionEvent,
    constructNative,
    defineEventClass,
    defineNativeClass,
    describeValue,
    dispatchEventOn,
    kSubscribe,
    native,
    nativeCallAsync,
    nativeCallObject,
    nativeGet,
    subscribeNative,
  } = ctx;

  // Activity is registered natively via RegisterViewGen before this part runs.
  const Activity = globalThis.Activity;

  const kToken = Symbol('application');
  let activities = Object.freeze([]);
  let packageInfo = null;
  const appNativeEvents = new Set([
    'foreground', 'background', 'trimmemory', 'openurl', 'animatordurationscalechange',
  ]);

  function info() {
    if (packageInfo === null) packageInfo = nativeGet(ctx.application, '@packageInfo');
    return packageInfo;
  }

  class Application extends EventTarget {
    constructor(token) {
      if (token !== kToken) throw new TypeError('Illegal constructor: Application is a singleton; use application');
      super();
    }

    get activities() {
      return activities;
    }

    get packageName() { return info().packageName; }
    get versionName() { return info().versionName; }
    get versionCode() { return info().versionCode; }
    get isForeground() { return nativeGet(this, 'isForeground'); }
    get biometricManager() { return nativeCallObject(this, '@biometricManager', []); }
    get connectivityManager() { return nativeCallObject(this, '@connectivityManager', []); }

    openURL(url) {
      if (arguments.length < 1) {
        return Promise.reject(new TypeError("Failed to execute 'openURL' on 'Application': 1 argument required, but only 0 present."));
      }
      return nativeCallAsync(this, 'openURL', [String(url)]);
    }

    openSettings() {
      return nativeCallAsync(this, 'openSettings', []);
    }

    [kSubscribe](type, on) {
      if (appNativeEvents.has(type)) subscribeNative(this, type, on);
    }
  }
  defineNativeClass('Application', Application);

  const application = new Application(kToken);
  constructNative(application, Application, 'Application', []);

  const ActivityEvent = defineEventClass('ActivityEvent', Event, { activity: ['any', null] }, {
    check(o) {
      if (!(o.activity instanceof Activity)) {
        throw new TypeError("Failed to construct 'ActivityEvent': init.activity must be an Activity, got " +
                            describeValue(o.activity));
      }
    },
  });

  const OpenURLEvent = defineEventClass('OpenURLEvent', Event, {
    url: ['string', ''],
    activity: ['any', null],
  }, {
    check(o) {
      if (!(o.activity instanceof Activity)) {
        throw new TypeError("Failed to construct 'OpenURLEvent': init.activity must be an Activity, got " +
                            describeValue(o.activity));
      }
    },
  });

  defineEventClass('TrimMemoryEvent', Event, { level: ['string', ''] }, {
    check(o) {
      if (typeof o.level !== 'string' || o.level.length === 0) {
        throw new TypeError("Failed to construct 'TrimMemoryEvent': init.level must be a non-empty string");
      }
    },
  });

  defineEventClass('BackEvent', Event, {
    progress: ['number', 0],
    touchX: ['number?', null],
    touchY: ['number?', null],
    swipeEdge: ['string', 'none'],
  });

  function onOpenURLNotice(activity, url) {
    if (typeof url !== 'string') return;
    dispatchEventOn(application, new OpenURLEvent('openurl', { url, activity }));
  }

  native.setEventSink(function (type, payload) {
    if (type === 'activitycreate') {
      const activity = payload.activity;
      activities = Object.freeze([...activities, activity]);
      dispatchEventOn(application, new ActivityEvent(type, { activity }));
      return true;
    }
    if (type === 'activitydestroy') {
      const activity = payload.activity;
      dispatchEventOn(application, new ActivityEvent(type, { activity }));
      activities = Object.freeze(activities.filter((a) => a !== activity));
      return true;
    }
    if (type === 'error') {
      return dispatchEventOn(application, new ErrorEvent(type, Object.assign({ cancelable: true }, payload)));
    }
    if (type === 'unhandledrejection') {
      return dispatchEventOn(application,
        new PromiseRejectionEvent(type, Object.assign({ cancelable: true }, payload)));
    }
    if (type === 'rejectionhandled') {
      return dispatchEventOn(application, new PromiseRejectionEvent(type, payload));
    }
    return true;
  });

  Object.assign(ctx, { Activity, Application, application, onOpenURLNotice });
})
