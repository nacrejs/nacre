// Application, its environment snapshot and the singleton
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    ErrorEvent,
    Event,
    EventTarget,
    PromiseRejectionEvent,
    define,
    disown,
    dispatchEventOn,
    internalEventHandlers,
    own,
    ownAll,
    ownOne,
    native,
  } = ctx;

  // ---------- Application ----------

  function deepFreeze(value) {
    if (value === null || typeof value !== 'object' || Object.isFrozen(value)) return value;
    Object.freeze(value);
    for (const key of Object.getOwnPropertyNames(value)) deepFreeze(value[key]);
    return value;
  }

  let allowConstruct = false;
  const fsDefaultDesc = Object.getOwnPropertyDescriptor(globalThis.FileSystem, '__default');
  delete globalThis.FileSystem.__default;
  let infoCache = null;

  // Live environment values. Every read asks native for a fresh snapshot and parses the JSON once:
  // these values change rarely and aren't read often, so the simplest approach comes first; revisit
  // if it becomes a hot spot.
  function env() {
    return JSON.parse(native.environmentJSON());
  }


  class Application extends EventTarget {
    constructor() {
      if (!allowConstruct) throw new TypeError('Illegal constructor');
      super();
    }

    // Read-only snapshot of Info.plist. The copy the runtime has parsed, not the source file
    get info() {
      if (infoCache === null) infoCache = deepFreeze(JSON.parse(native.infoJSON()));
      return infoCache;
    }
    get bundleIdentifier() { return this.info.CFBundleIdentifier; }
    get version() { return this.info.CFBundleShortVersionString; }
    get build() { return this.info.CFBundleVersion; }

    // --- Run state ---
    // Changes when moving between foreground and background, so native is asked every time
    get state() { return env().state; }
    get protectedDataAvailable() { return env().protectedDataAvailable; }

    // --- Environment and preferences ---
    // Actual capability = declared in Info.plist AND allowed by the environment.
    // To read the declared value use
    // info.UIApplicationSceneManifest.UIApplicationSupportsMultipleScenes
    get supportsMultipleScenes() { return env().supportsMultipleScenes; }
    get layoutDirection() { return env().layoutDirection; }
    get contentSizeCategory() { return env().contentSizeCategory; }
    get backgroundRefreshStatus() { return env().backgroundRefreshStatus; }
    // Only exists from iOS 27; reads false on earlier versions
    get prefersReducedResourceUsage() {
      const value = env().prefersReducedResourceUsage;
      return value === undefined ? false : value;
    }

    // --- Writable ---
    // Writes switch to the main thread and take effect asynchronously; reads return native's actual
    // value
    get idleTimerDisabled() { return env().idleTimerDisabled; }
    set idleTimerDisabled(value) { native.setIdleTimerDisabled(Boolean(value)); }

    // The scenes the system has connected. **Usually empty at launch**: scenes connect after
    // didFinishLaunching, so the UI must be driven by the sceneconnect event rather than fetched
    // here.
    // application.keychain isn't here: it comes with the Keychain capability package, whose own
    // part adds it to the prototype (it exists only when installed).
    /**
     * File reading and writing. All Promises: JS is on the main thread, and synchronous reads would
     * freeze the UI
     */
    get fileSystem() {
      return own(this, 'fileSystem', fsDefaultDesc.get.call(globalThis.FileSystem));
    }
    /** Local storage. The standard instance of NSUserDefaults, an app-level singleton */
    get storage() {
      return own(this, 'storage', NSUserDefaults.standardUserDefaults);
    }
    get scenes() { return ownAll(this, 'scenes', native.scenes()); }

    // --- Methods ---
    // Opens a URL: switch to Safari, dial a number, jump to another app. Resolves to false when the
    // URL is invalid or the system refuses.
    // options has no keys to pass through yet; it is a placeholder
    openURL(url, options) {
      return native.openURL(String(url));
    }
  }

  allowConstruct = true;
  const application = new Application();
  allowConstruct = false;

  // The runtime's single entry point for dispatching events. The return value tells the native side
  // whether JS called preventDefault()
  native.setEventSink(function (type, payload) {
    let event;
    if (type === 'error') {
      event = new ErrorEvent(type, Object.assign({ cancelable: true }, payload));
    } else if (type === 'unhandledrejection') {
      event = new PromiseRejectionEvent(type, Object.assign({ cancelable: true }, payload));
    } else if (type === 'rejectionhandled') {
      // A rejection already reported got a handler later. The engine fires it in a queued task;
      // as on the Web it is not cancelable: there is no default action to skip
      event = new PromiseRejectionEvent(type, payload);
    } else {
      // Events dispatched from native notifications: the runtime deliberately runs them one turn
      // later, by which time the dispatcher has long returned, so they aren't cancelable.
      // The two that carry a scene (sceneconnect / scenedisconnect) are SceneEvents
      const SceneEvent = ctx.eventClasses.get('SceneEvent');
      event = payload != null && 'scene' in payload
        ? new SceneEvent(type, { scene: payload.scene })
        : new Event(type);
      // The scene wrappers are kept alive by application: it is permanent, whereas once a scene's
      // wrapper is collected, later events dispatched to that scene land on a new wrapper and all
      // listeners are lost.
      const scene = payload == null ? null : payload.scene;
      if (type === 'sceneconnect') ownOne(application, 'scenes', scene);
      else if (type === 'scenedisconnect') disown(application, 'scenes', scene);
    }
    return dispatchEventOn(application, event);
  });


  // ---------- Opened by a link: openurl ----------
  // Another app or a link opened this app. The system hands it to a particular scene; the event is
  // on application (the great majority of apps have one scene, and one place is easier to write)
  // and carries which scene it was.
  //
  // url: the full address from the system, as is, not parsed. sourceApplication: the bundle ID of
  // the source app, null when the system doesn't provide it; universal links don't have it.
  // url and scene are required: an "opened" without an address or without knowing which scene makes
  // no sense.
  // So e.scene needs no null check in listeners
  const OpenURLEvent = ctx.defineEventClass('OpenURLEvent', Event,
    { url: ['string', ''], scene: ['UIWindowScene?', null], sourceApplication: ['string?', null] }, {
      check(o) {
        if (o.url === undefined || o.url === null) {
          throw new TypeError("Failed to construct 'OpenURLEvent': url is required");
        }
        if (!(o.scene instanceof UIWindowScene)) {
          throw new TypeError("Failed to construct 'OpenURLEvent': scene must be a UIWindowScene");
        }
      },
    });

  // Native dispatches each address as the internal event @openurl on its scene (NacreOpenURL.mm),
  // which is turned into application's openurl here. Native has already deferred it, so it isn't
  // cancelable
  internalEventHandlers.set('@openurl', (scene, payload) => {
    dispatchEventOn(application, new OpenURLEvent('openurl', {
      url: payload.url,
      scene,
      sourceApplication: payload.sourceApplication,
    }));
  });

  // What this part provides to the others
  Object.assign(ctx, { Application, application });
})
