// Application and its environment snapshot (macOS).
(function (ctx) {
  'use strict';

  const {
    ApplicationReopenEvent,
    ErrorEvent,
    Event,
    EventTarget,
    OpenURLEvent,
    PromiseRejectionEvent,
    dispatchEventOn,
    internalEventHandlers,
    own,
    native,
  } = ctx;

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

  function env() {
    return JSON.parse(native.environmentJSON());
  }

  function rootPlatformSingletons() {
    const sharedApp = globalThis.NSApplication ? globalThis.NSApplication.sharedApplication : null;
    if (sharedApp) own(application, 'nsApplication', sharedApp);
    const statusBar = globalThis.NSStatusBar ? globalThis.NSStatusBar.systemStatusBar : null;
    if (statusBar) own(application, 'statusBar', statusBar);
    return sharedApp;
  }

  function nsApp() {
    return rootPlatformSingletons();
  }

  class Application extends EventTarget {
    constructor() {
      if (!allowConstruct) throw new TypeError('Illegal constructor');
      super();
    }

    get info() {
      if (infoCache === null) infoCache = deepFreeze(JSON.parse(native.infoJSON()));
      return infoCache;
    }
    get bundleIdentifier() { return this.info.CFBundleIdentifier; }
    get version() { return this.info.CFBundleShortVersionString; }
    get build() { return this.info.CFBundleVersion; }
    get isActive() { return env().isActive; }
    get layoutDirection() { return env().layoutDirection; }

    get activationPolicy() {
      const app = nsApp();
      return app ? app.activationPolicy : 'regular';
    }
    set activationPolicy(v) {
      const app = nsApp();
      if (app) app.activationPolicy = v;
    }

    get terminatesAfterLastWindowClosed() {
      const app = nsApp();
      return app ? app.terminatesAfterLastWindowClosed : false;
    }
    set terminatesAfterLastWindowClosed(v) {
      const app = nsApp();
      if (app) app.terminatesAfterLastWindowClosed = v;
    }

    get mainMenu() {
      const app = nsApp();
      return app ? app.mainMenu : null;
    }
    set mainMenu(v) {
      const app = nsApp();
      if (app) app.mainMenu = v;
    }

    get appearance() {
      const app = nsApp();
      return app ? app.appearance : null;
    }
    set appearance(v) {
      const app = nsApp();
      if (app) app.appearance = v;
    }

    get effectiveAppearance() {
      const app = nsApp();
      return app ? app.effectiveAppearance : undefined;
    }

    get windows() {
      const app = nsApp();
      return app ? app.windows : [];
    }
    get keyWindow() {
      const app = nsApp();
      return app ? app.keyWindow : null;
    }
    get mainWindow() {
      const app = nsApp();
      return app ? app.mainWindow : null;
    }

    get fileSystem() {
      return own(this, 'fileSystem', fsDefaultDesc.get.call(globalThis.FileSystem));
    }
    get storage() {
      return own(this, 'storage', globalThis.NSUserDefaults ? globalThis.NSUserDefaults.standardUserDefaults : undefined);
    }

    activate() {
      const app = nsApp();
      if (app) app.activate();
    }
    hide() {
      const app = nsApp();
      if (app) app.hide();
    }
    unhide() {
      const app = nsApp();
      if (app) app.unhide();
    }
    terminate() {
      const app = nsApp();
      if (app) app.terminate();
    }

    openURL(url) {
      return native.openURL(String(url));
    }
  }

  allowConstruct = true;
  const application = new Application();
  allowConstruct = false;
  rootPlatformSingletons();

  internalEventHandlers.set('@shouldterminate', function () {
    const event = new Event('applicationshouldterminate', { cancelable: true });
    return !dispatchEventOn(application, event);
  });

  internalEventHandlers.set('@openurls', function (wrapper, payload) {
    const urls = payload && Array.isArray(payload.urls) ? payload.urls : [];
    const url = payload && typeof payload.url === 'string' ? payload.url : (urls[0] || '');
    dispatchEventOn(application, new OpenURLEvent('openurl', { url, urls }));
    return false;
  });

  internalEventHandlers.set('@reopen', function (wrapper, payload) {
    const hasVisibleWindows = Boolean(payload && payload.hasVisibleWindows);
    const event = new ApplicationReopenEvent('applicationshouldhandlereopen', {
      hasVisibleWindows,
      cancelable: true,
    });
    return !dispatchEventOn(application, event);
  });

  native.setEventSink(function (type, payload) {
    let event;
    if (type === 'error') {
      event = new ErrorEvent(type, Object.assign({ cancelable: true }, payload));
    } else if (type === 'unhandledrejection') {
      event = new PromiseRejectionEvent(type, Object.assign({ cancelable: true }, payload));
    } else if (type === 'rejectionhandled') {
      event = new PromiseRejectionEvent(type, payload);
    } else {
      event = new Event(type);
    }
    return dispatchEventOn(application, event);
  });

  Object.assign(ctx, { Application, application });
})
