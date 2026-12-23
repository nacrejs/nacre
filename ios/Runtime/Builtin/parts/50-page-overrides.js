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
    define,
    kSubscribe,
    nativeCall,
    removeEventListenerOn,
    requireNative,
    subscribeNative,
  } = ctx;

  // UIViewController override points and UIWindowScene.effectiveGeometry / statusBarManager are
  // registered natively in NacreControllerBridge.mm / NacreEffectsGeometryBridge.mm.

  // ---- Scenes: requesting rotation, geometrychange ----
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
