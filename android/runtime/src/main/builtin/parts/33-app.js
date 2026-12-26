// App layer: application's package info, openURL(), trimmemory, openurl; an activity's lifecycle,
// back and configuration. The native side is AppDomain.kt.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx.
//
// Members are added to the existing Application (21-application.js) and Activity (10-view.js),
// without changing those two files.
//
// The runtime lives and dies with the app, while activities come and go and there may be none, so
// app-wide things do not go through an activity: here application is bound to this process's
// Application object (native's construct hands back the app itself), and package info, openURL()
// and trimmemory all go through it directly. Being opened by a link is received by some activity;
// native dispatches it on that activity (internal name @openurl), and here it is turned into
// openurl on application, carrying activity.
(function (ctx) {
  'use strict';

  const {
    Activity,
    Application,
    Event,
    addEventListenerOn,
    application,
    define,
    defineEventClass,
    describeValue,
    dispatchEventOn,
    eventClasses,
    isDestroyed,
    kHandle,
    kSubscribe,
    native,
    nativeCallAsync,
    nativeGet,
    nativeSet,
    onActivityRelease,
    removeEventListenerOn,
    subscribeNative,
    toText,
  } = ctx;

  // ---- Bind application to the app itself ----

  const handle = native.construct('Application', [], [], application);
  if (!handle) throw new Error('internal: cannot bind application to the Android Application');
  Object.defineProperty(application, kHandle, { value: handle });

  // ---- Event classes ----

  const SWIPE_EDGES = ['left', 'right', 'none'];
  const TRIM_MEMORY_LEVELS = [
    'runningModerate', 'runningLow', 'runningCritical', 'uiHidden', 'background', 'moderate', 'complete',
  ];
  function enumChoice(values, v, what) {
    const name = String(v);
    if (!values.includes(name)) {
      throw new TypeError(what + ' has no value ' + JSON.stringify(name) + '; expected one of: ' + values.join(' / '));
    }
    return name;
  }

  // The predictive back gesture: start and progress. progress is 0 to 1; touchX and touchY are
  // the finger's position in the window, in dp, and null when there is no finger, such as
  // pressing the back key; swipeEdge is which edge it slid in from ('left', 'right', or 'none'
  // when there is no edge)
  const BackEvent = defineEventClass('BackEvent', Event, {
    progress: ['number', 0],
    touchX: ['number?', null],
    touchY: ['number?', null],
    swipeEdge: [(v, what) => enumChoice(SWIPE_EDGES, v, what), 'none'],
  });

  // Memory warning. level follows ComponentCallbacks2's TRIM_MEMORY_ constants: prefix removed,
  // first letter lowercased
  const TrimMemoryEvent = defineEventClass('TrimMemoryEvent', Event, {
    level: [(v, what) => enumChoice(TRIM_MEMORY_LEVELS, v, what), ''],
  }, {
    check(o, ctorName) {
      if (o.level === undefined) {
        throw new TypeError("Failed to construct '" + ctorName + "': init.level is required");
      }
    },
  });

  // Opened by a link. url is the address the intent carries, as is; activity is the activity that
  // received it, required
  const OpenURLEvent = defineEventClass('OpenURLEvent', Event, {
    url: ['string', ''],
    activity: ['any', null],
  }, {
    check(o, ctorName) {
      if (!(o.activity instanceof Activity)) {
        throw new TypeError("Failed to construct '" + ctorName + "': init.activity must be an Activity, got " +
                            describeValue(o.activity));
      }
    },
  });

  // The event class used for @openurl that native dispatches on an activity: carries only url, not
  // attached to the global object
  class OpenURLNotice extends Event {
    constructor(type, init) {
      super(type, init);
      this.url = init.url;
    }
  }
  eventClasses.set('@OpenURLNotice', OpenURLNotice);

  // ---- Configuration: a configuration snapshot from the system ----

  const kToken = Symbol('configuration');
  const configurationFields = ['orientation', 'screenWidth', 'screenHeight', 'smallestScreenWidth',
                               'density', 'fontScale', 'isNightModeActive', 'locales', 'layoutDirection'];

  class Configuration {
    #values;
    constructor(token, values) {
      if (token !== kToken) throw new TypeError('Illegal constructor: Configuration is given by the system');
      this.#values = values;
    }
    // One read-only getter per field. Written inside the class (a static block) so that #values
    // is visible
    static {
      for (const name of configurationFields) {
        Object.defineProperty(this.prototype, name, {
          get() { return this.#values[name]; },
          enumerable: true,
          configurable: true,
        });
      }
    }
  }

  function makeConfiguration(raw) {
    const values = Object.create(null);
    for (const name of configurationFields) values[name] = raw[name];
    values.locales = Object.freeze(raw.locales.slice());
    return Object.freeze(new Configuration(kToken, values));
  }

  // ---- Members on activities ----

  // Events native actually dispatches. Other names (create, destroy, openurl…) are JS's own
  // custom events
  const appActivityEvents = new Set(['start', 'resume', 'pause', 'stop', 'back', 'backstart',
                                     'backprogress', 'backcancel', 'configurationchange', '@openurl']);
  const baseSubscribe = Activity.prototype[kSubscribe];
  Activity.prototype[kSubscribe] = function (type, on) {
    // Native has already let go of a destroyed activity; do not notify native any more
    if (isDestroyed(this)) return;
    if (appActivityEvents.has(type)) subscribeNative(this, type, on);
    else baseSubscribe.call(this, type, on);
  };

  // Values kept when the activity is destroyed (before native lets go of it): afterwards
  // configuration gives the one at the moment of destruction, and handlesBack is read and written
  // only here
  const lastValues = new WeakMap();  // Activity -> { configuration, handlesBack }
  onActivityRelease((activity) => {
    lastValues.set(activity, {
      configuration: nativeGet(activity, 'configuration'),
      handlesBack: nativeGet(activity, 'handlesBack'),
    });
  });

  Object.defineProperties(Activity.prototype, {
    // Lifecycle state, AndroidX's Lifecycle.State in lowercase: initialized, created, started,
    // resumed, destroyed. Only the system can change it; changes come with the four events start,
    // resume, pause, stop
    lifecycleState: {
      get() { return isDestroyed(this) ? 'destroyed' : nativeGet(this, 'lifecycleState'); },
      enumerable: true, configurable: true,
    },
    // A snapshot of screen orientation, size (dp), density, font scale, dark mode, locale…; each
    // read is a new snapshot. Changes come with configurationchange. After the activity is
    // destroyed, it is the one at the moment of destruction
    configuration: {
      get() {
        const last = lastValues.get(this);
        return makeConfiguration(last !== undefined ? last.configuration : nativeGet(this, 'configuration'));
      },
      enumerable: true, configurable: true,
    },
    // Whether the back key and back gesture are handled by JS or left to the system. The system
    // needs to know before the gesture starts, so set it in advance. Only JS changes it, so there
    // is no change event. After the activity is destroyed it can still be read and written, but has
    // no effect
    handlesBack: {
      get() {
        const last = lastValues.get(this);
        return last !== undefined ? last.handlesBack : nativeGet(this, 'handlesBack');
      },
      set(value) {
        const last = lastValues.get(this);
        if (last !== undefined) last.handlesBack = Boolean(value);
        else nativeSet(this, 'handlesBack', Boolean(value));
      },
      enumerable: true, configurable: true,
    },
  });

  // ---- Members on application ----

  let packageInfo = null;
  function info() {
    if (packageInfo === null) packageInfo = nativeGet(application, 'packageInfo');
    return packageInfo;
  }

  Object.defineProperties(Application.prototype, {
    // Package info. Does not change while the app runs; no change event
    packageName: { get() { return info().packageName; }, enumerable: true, configurable: true },
    versionName: { get() { return info().versionName; }, enumerable: true, configurable: true },
    versionCode: { get() { return info().versionCode; }, enumerable: true, configurable: true },
    // Whether at least one app activity is currently in the foreground (excluding config change
    // recreation). Changes come with 'foreground' and 'background'
    isForeground: { get() { return nativeGet(this, 'isForeground'); }, enumerable: true, configurable: true },
  });

  // Hand a URL to the system to open (ACTION_VIEW). Resolves to true if opened; resolves to false
  // if no app can handle it, without rejecting. Opened with the app's context, so it can be called
  // even with no activity
  define(Application.prototype, 'openURL', function openURL(url) {
    if (arguments.length < 1) {
      throw new TypeError("Failed to execute 'openURL' on 'Application': 1 argument required, but only 0 present.");
    }
    return nativeCallAsync(this, 'openURL', [toText(url)]);
  });

  // Opens the system's app details settings page for this application. Resolves to true if opened
  define(Application.prototype, 'openSettings', function openSettings() {
    return nativeCallAsync(this, 'openSettings', []);
  });

  // openurl: while someone subscribes on application, every activity (existing and future)
  // subscribes to @openurl and forwards it
  let watchingOpenURL = false;
  const forwardOpenURL = (e) => {
    dispatchEventOn(application, new OpenURLEvent('openurl', { url: e.url, activity: e.target }));
  };
  function watchOpenURL(activity, on) {
    if (on) addEventListenerOn(activity, '@openurl', forwardOpenURL);
    else removeEventListenerOn(activity, '@openurl', forwardOpenURL);
  }
  // 21-application.js registers the activity in activities before dispatching, and this listener
  // runs before the app's
  addEventListenerOn(application, 'activitycreate', (e) => {
    if (watchingOpenURL) watchOpenURL(e.activity, true);
  });

  const baseAppSubscribe = Application.prototype[kSubscribe];
  Application.prototype[kSubscribe] = function (type, on) {
    if (type === 'trimmemory' || type === 'foreground' || type === 'background') {
      subscribeNative(this, type, on);
    } else if (type === 'openurl') {
      watchingOpenURL = on;
      for (const activity of this.activities) watchOpenURL(activity, on);
    } else if (typeof baseAppSubscribe === 'function') {
      baseAppSubscribe.call(this, type, on);
    }
  };

  define(globalThis, 'Configuration', Configuration);
})
