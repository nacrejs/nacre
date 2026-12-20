// Override points of pages: orientation and the status bar; the scene's geometry, rotation and the
// current status bar state.
//
// In UIKit, orientation and the status bar are getters that page subclasses override; here they are
// writable properties: native stores the written value and answers for the page when the system
// asks (the native side is in NacrePageOverrides.mm: the three page kinds you can `new` are native
// subclasses the runtime provides, and they override those getters; writing them on system pages
// throws).
//
// This is one part of the built-in script: the whole file is a single function expression that the
// runtime runs in file-name order, calling it once with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    addEventListenerOn,
    constructNative,
    define,
    kSubscribe,
    nativeCall,
    nativeCallVoid,
    nativeGetObject,
    nativeGetOwned,
    removeEventListenerOn,
    requireNative,
    subscribeNative,
    toBoolean,
  } = ctx;

  // UIViewController override points are registered natively in NacreControllerBridge.mm /
  // NacreControllerGen.mm. Keep UIWindowScene geometry and UIStatusBarManager below.

  // ---- Scenes: geometry, the current status bar state, requesting rotation, geometrychange ----
  Object.defineProperty(UIWindowScene.prototype, 'effectiveGeometry', {
    configurable: true,
    enumerable: false,
    // Every read gives a new one: it is the value at the moment of reading
    get() { requireNative(this, 'effectiveGeometry'); return nativeGetObject(this, 'effectiveGeometry'); },
  });
  Object.defineProperty(UIWindowScene.prototype, 'statusBarManager', {
    configurable: true,
    enumerable: false,
    // The system object always stays with the scene, and the scene holds its wrapper
    get() { requireNative(this, 'statusBarManager'); return nativeGetOwned(this, 'statusBarManager'); },
  });
  // Already one of the preferred orientations: resolve right away. The system refuses (the error
  // handler is called on the spot): reject. Otherwise resolve once geometrychange turns the
  // orientation into one of the preferred ones. Modeled on the Web's screen.orientation.lock()
  define(UIWindowScene.prototype, 'requestGeometryUpdateWithPreferences',
         function requestGeometryUpdateWithPreferences(preferences) {
    requireNative(this, 'requestGeometryUpdateWithPreferences');
    if (!(preferences instanceof UIWindowSceneGeometryPreferencesIOS)) {
      throw new TypeError('requestGeometryUpdateWithPreferences needs a UIWindowSceneGeometryPreferencesIOS');
    }
    const wanted = preferences.interfaceOrientations;
    if (wanted.length === 0) {
      throw new TypeError('requestGeometryUpdateWithPreferences: the preferences have no interfaceOrientations');
    }
    const scene = this;
    if (wanted.includes(scene.effectiveGeometry.interfaceOrientation)) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const onChange = () => {
        if (!wanted.includes(scene.effectiveGeometry.interfaceOrientation)) return;
        removeEventListenerOn(scene, 'geometrychange', onChange);
        resolve();
      };
      addEventListenerOn(scene, 'geometrychange', onChange);
      const refused = nativeCall(scene, 'requestGeometryUpdateWithPreferences:', [preferences]);
      if (refused !== null) {
        removeEventListenerOn(scene, 'geometrychange', onChange);
        reject(ctx.makeError('NSError', refused.message, refused));
      }
    });
  });
  // The scene's hook only reports traitchange to native. geometrychange needs it too: native
  // dispatches it only to scenes that subscribed
  const sceneSubscribe = UIWindowScene.prototype[kSubscribe];
  define(UIWindowScene.prototype, kSubscribe, function (type, on) {
    if (type === 'geometrychange') {
      subscribeNative(this, type, on);
      return;
    }
    if (typeof sceneSubscribe === 'function') sceneSubscribe.call(this, type, on);
  });

})
