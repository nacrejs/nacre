// Scenes, pages, navigation, windows, tabs
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    Event,
    EventTarget,
    INSETS_FIELDS,
    WebSocketClass,
    answerInvoke,
    colorArg,
    colorString,
    constructNative,
    defineNativeClass,
    disown,
    dispatchEventOn,
    extendNativePrototype,
    handleOf,
    has,
    initWrapper,
    kHandle,
    kSubscribe,
    nativeCall,
    nativeCallAsync,
    nativeCallObject,
    nativeCallObjectArray,
    nativeCallVoid,
    nativeClassCall,
    nativeClassNames,
    nativeClasses,
    nativeGet,
    nativeGetObject,
    nativeGetObjectArray,
    nativeGetOwned,
    nativeOnly,
    nativeSet,
    nativeSetObject,
    nativeSetObjectArray,
    nativeSetOwned,
    own,
    ownAll,
    ownOne,
    parentControllerOf,
    preloadPaths,
    requireNative,
    sessionCookies,
    structArg,
    subscribeNative,
    toBoolean,
    toInsets,
    toInteger,
    toNumber,
    toPoint,
    toRect,
    toText,
    toTextOrNull,
    native,
    nearestNative,
  } = ctx;

  // UISceneSession, UIWindowScene, and UIWindow are registered natively in NacreSceneGen.mm /
  // NacreBatch1BBridge.mm. Attach remaining plist / async extensions on their prototypes.
  extendNativePrototype(globalThis.UISceneSession, class {
    get userInfo() { return nativeGet(this, 'userInfo'); }
    set userInfo(value) {
      if (value !== null && value !== undefined) {
        if (typeof value !== 'object' || Array.isArray(value)) {
          throw new TypeError('userInfo must be a plain object or null, got ' +
                              (Array.isArray(value) ? 'an array' : typeof value));
        }
        ctx.checkPlainData(value, 'userInfo', { verb: 'stored' });
      }
      nativeSet(this, 'userInfo', value === undefined ? null : value);
    }
  });

  extendNativePrototype(globalThis.UIWindowScene, class {
    openURL(url, options) { return nativeCallAsync(this, 'openURL', [String(url)]); }
  });

  // Pages. Constructible: we create them, the system doesn't hand them out.
  // Presented page -> the page presenting it. Native's presentingViewController is a weak back
  // edge, and here it is only used to find "whose ownership edge to release", hence a WeakMap
  const presenterOf = new WeakMap();
  // Rebuilds the "whom it is presenting" edge from the native truth: keep it while still
  // presenting, release it otherwise
  function syncPresented(vc) {
    if (vc != null) nativeGetOwned(vc, 'presentedViewController');
  }

  // UIViewController core properties and methods are registered natively in NacreControllerGen.mm /
  // NacreControllerBridge.mm. Attach JS async presentation and child controller edges here.
  extendNativePrototype(globalThis.UIViewController, class {
    presentViewController(viewController, options) {
      if (!(viewController instanceof UIViewController)) {
        const got = viewController === null ? 'null'
          : typeof viewController !== 'object' ? typeof viewController
          : (viewController.constructor && viewController.constructor.name) || 'object';
        throw new TypeError('presentViewController: viewController must be a UIViewController; got ' + got);
      }
      const o = options || {};
      const done = nativeCallAsync(this, 'presentViewController',
                                   [viewController, !!o.animated]);
      own(this, 'presentedViewController', viewController);
      presenterOf.set(viewController, this);
      native.subscribe(handleOf(viewController), '@dismissed', true);
      return done;
    }
    dismissViewController(options) {
      const o = options || {};
      const done = nativeCallAsync(this, 'dismissViewController', [!!o.animated]);
      const settle = () => {
        syncPresented(this);
        syncPresented(presenterOf.get(this));
      };
      done.then(settle, settle);
      return done;
    }
    get childViewControllers() {
      return ownAll(this, 'childViewControllers',
                    nativeGetObjectArray(this, 'childViewControllers'));
    }
    addChildViewController(childController) {
      const from = parentControllerOf(childController);
      nativeCall(this, 'addChildViewController:', [childController]);
      disown(from, 'childViewControllers', childController);
      ownOne(this, 'childViewControllers', childController);
    }
    removeFromParentViewController() {
      const from = parentControllerOf(this);
      nativeCall(this, 'removeFromParentViewController', []);
      disown(from, 'childViewControllers', this);
    }
  });

  // Events with a native-object payload; the field name depends on the type.
  //
  // The test for whether an event carries data is **whether that information can be read from the
  // object**: a scroll position can be read from contentOffset, so scroll carries nothing (which is
  // what lets it be merged without loss); navigation's "which page" can't be read from the nav at
  // the moment of beforeshow (topViewController hasn't switched yet), so it is carried.
  // When the payload isn't a dictionary (a native object, a boolean, a piece of text), which field
  // it goes on. Keyed by event class (native names the class when it fires an event), not by event
  // name: names like stop, error and message are too generic
  const payloadField = new Map([
    ['UINavigationControllerEvent', 'viewController'],
    ['UITabBarControllerEvent', 'viewController'],
    ['UITraitChangeEvent', 'previousTraitCollection'],
    ['CAAnimationEvent', 'finished'],
    ['CADisplayLinkEvent', 'frame'],
    ['MessageEvent', 'data'],
    ['ErrorEvent', 'message'],
  ]);

  // Native calls back here when it wants to dispatch an event to a particular object itself (scene
  // lifecycle events go this way)
  const alwaysEmitted = new Set(['UIWindow', 'WebSocket']);
  //
  // Return value: whether a listener canceled the event's default action. Only the events in the
  // table below are cancelable: native has deferred the default action until after this dispatch,
  // so preventDefault() really can stop it. For other native events the default action is long done
  // by the time they happen; they are created not cancelable, and preventDefault() silently has no
  // effect, per the standard
  const cancelableNativeEvents = new Set(['will-navigate']);
  // When an event's fields need converting to another type, register a converter here: event class
  // name -> (init, the object firing the event) => init. The text field's beforeinput uses it to
  // turn range into an NSRange. Unregistered ones are used as is; values that are exactly { x, y }
  // are first all turned into CGPoint
  const eventFieldConverters = new Map();
  ctx.eventFieldConverters = eventFieldConverters;
  // Keyboard: the two positions are CGRects
  eventFieldConverters.set('UIScreenKeyboardEvent', (init) => ({
    ...init, frame: toRect(init.frame), previousFrame: toRect(init.previousFrame),
  }));
  // WebSocket messages: origin is the origin of the connection URL, per the Web
  eventFieldConverters.set('MessageEvent', (init, socket) => {
    let origin = '';
    try { origin = new URL(socket.url).origin; } catch (err) { origin = ''; }
    return { ...init, origin };
  });
  // The preload script threw while running: provide the path and the error, per Electron
  eventFieldConverters.set('WebContentsPreloadErrorEvent', (init, contents) => ({
    preloadPath: preloadPaths.get(contents) || '',
    error: new Error(typeof init.message === 'string' ? init.message : ''),
  }));
  // A domain's own internal events: names start with @, they aren't dispatched to listeners but
  // handed straight to the registered handler (wrapper, payload). For cases where "the system asks
  // for something on the spot": native fires an @-prefixed event with NacreEmitEventSync and the
  // handler hands the thing back to native right away (that is how the list's cellProvider is
  // wired). Exceptions thrown by the handler are reported through application's error event, like
  // uncaught exceptions
  const internalEventHandlers = new Map();
  ctx.internalEventHandlers = internalEventHandlers;
  // cancelable: native says it is **waiting for the answer on the spot** for this dispatch (a
  // synchronous callback, see NacreEmitEventSync), so the event is created cancelable and
  // preventDefault() really can stop it
  //
  // eventClass: native says which class to build this event with (only events with fields have
  // one). The fields come from the payload and are passed to that class's constructor as init
  native.setObjectEventSink(function (wrapper, type, payload, rebuilt, cancelable, answerField,
                                      eventClass) {
    // The two internal events the runtime subscribes to itself: the system changed an ownership
    // relationship on its own, and the mirror has to follow.
    // Not dispatched to listeners
    if (type === '@stack') {
      // The user tapped back or swiped back: rebuild the stack edge from the native truth
      void wrapper.viewControllers;
      return false;
    }
    if (type === '@dismissed') {
      // The user swiped the modal page away: the page presenting it no longer holds it
      const presenter = presenterOf.get(wrapper);
      presenterOf.delete(wrapper);
      syncPresented(presenter);
      return false;
    }
    // The wrapper was built just for this dispatch, which means the original was collected, and the
    // listeners attached to it are gone too, so this event reaches nobody. Normally this shouldn't
    // happen: a native object that is still firing events is held by someone, yet the mirror has no
    // matching edge. Print it rather than stay silent
    //
    // Windows and WebSocket are exceptions: native always fires their events whether or not anyone
    // subscribed. JS has never touched the system's own windows (the keyboard's and the like), so
    // their wrapper is naturally new on the first event
    if (rebuilt && !alwaysEmitted.has(wrapper.constructor.name)) {
      console.warn('[Nacre] ' + wrapper.constructor.name + ' fired "' + type +
                   '" after its JS wrapper was collected; its listeners are gone ' +
                   'and this event was dropped. Keep a reference to the object, ' +
                   'or report this if it is still on screen.');
    }
    const internal = internalEventHandlers.get(type);
    if (internal !== undefined) {
      internal(wrapper, payload);
      return false;
    }
    if (type === '@cookies-changed') {
      // The system says a partition's cookies changed. The event is dispatched on that partition's
      // cookies object and carries no data: the system doesn't say which one
      const jar = sessionCookies.get(wrapper);
      if (jar !== undefined) dispatchEventOn(jar, new Event('changed'));
      return false;
    }
    if (type === '@ipc-invoke') {
      // The web page called ipcRenderer.invoke once. Not an event but a request: find the handler
      // and reply
      answerInvoke(wrapper, payload);
      return false;
    }
    let EventClass = Event;
    if (typeof eventClass === 'string') {
      const found = ctx.eventClasses.get(eventClass);
      if (found !== undefined) {
        EventClass = found;
      } else {
        console.warn('[Nacre] the native side fired "' + type + '" as ' + eventClass +
                     ', which is not a known event class; dispatching a plain Event');
      }
    }
    // Payload -> init. Each entry of a dictionary is a field ({ x, y } becomes a CGPoint); any
    // other payload goes on the field this class registered
    /** @type {Record<string, unknown>} */
    let init = {};
    if (payload !== undefined && payload !== null) {
      const field = payloadField.get(eventClass);
      if (field !== undefined) {
        init[field] = payload;
      } else if (typeof payload === 'object' && Object.getPrototypeOf(payload) === Object.prototype) {
        for (const key of Object.keys(payload)) {
          const value = payload[key];
          const isPoint = value !== null && typeof value === 'object' &&
                          Object.keys(value).length === 2 &&
                          typeof value.x === 'number' && typeof value.y === 'number';
          init[key] = isPoint ? toPoint(value) : value;
        }
      }
    }
    const convert = eventFieldConverters.get(eventClass);
    if (convert !== undefined) init = convert(init, wrapper);
    init.cancelable = cancelable === true || cancelableNativeEvents.has(type);
    const event = new EventClass(type, init);
    dispatchEventOn(wrapper, event);
    if (typeof answerField === 'string') {
      // What goes back to native is plain data: structs are encoded by their fields (CGPoint's x
      // and y are its own enumerable properties), everything else as is. Native checks whether the
      // shape is right
      const answer = event[answerField];
      return answer === undefined ? null : answer;
    }
    // The WebSocket closed: the system no longer holds it, so let go here too. Done after dispatch,
    // since listeners still use it. A failed connection also ends up here: native always follows
    // error with a close
    if (wrapper instanceof WebSocketClass && type === 'close') {
      disown(ctx.application, 'webSockets', wrapper);
    }
    return event.defaultPrevented;
  });

  // C++ calls back here when it needs to build a wrapper object. For the same native pointer C++
  // reuses the existing wrapper, so === holds.
  //
  // **It doesn't go through the constructor.** The factory only needs "a wrapper with an event
  // table and a handle", and native classes' constructors do nothing on this path anyway. Going
  // through it would require a global "construction allowed now" switch, and that switch is a
  // boolean: not reentrant, and once stuck at true every later `new` would silently return an empty
  // shell; global, permanent and silent.
  native.setWrapperFactory(function (className, handle) {
    const Cls = nativeClasses[className];
    if (Cls === undefined) return null;
    let Base = Cls;
    while (typeof Base === 'function' && nativeClassNames.has(Base)) {
      Base = Object.getPrototypeOf(Base);
    }
    const wrapper = Cls.prototype instanceof EventTarget
      ? Reflect.construct(typeof Base === 'function' ? Base : EventTarget, [], Cls)
      : initWrapper(Object.create(Cls.prototype));
    Object.defineProperty(wrapper, kHandle, { value: handle });
    return wrapper;
  });


})
