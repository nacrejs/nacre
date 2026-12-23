// The runtime's foundation: internal Symbols, Event, EventTarget, and a few small helpers used
// everywhere
//
// Shared by both platforms and placed before all other built-in scripts: the platform's bridge and
// the other parts all take what this puts on ctx.
//
// This is one part of the built-in script: the whole file is one function expression; the runtime
// compiles and runs the parts in file-name order and calls each function once with the shared ctx.
(function (ctx) {
  'use strict';

  // The native entry point, put on the global object by the engine; the first part takes it and
  // puts it on ctx, and the platform's 25-globals.js then removes it from the global object
  const native = globalThis.__nacre_native;

  // Internal state is stored under Symbols scoped inside the IIFE: accessible across classes, yet
  // never showing up as public properties
  // Native classes override this to learn "the listeners for a type went from none to some / from
  // some to none". By default it does nothing - a pure JS EventTarget does not need to tell anyone.
  const kSubscribe = Symbol('subscribe');
  if (typeof native.setSubscribeSymbol === 'function') native.setSubscribeSymbol(kSubscribe);
  // The Symbol on wrapper objects that holds the native handle. The platform's bridge uses it to
  // match wrappers with native objects; 28-web-globals.js uses it to recognize wrapper objects
  // (structuredClone does not clone them).
  const kHandle = Symbol('nativeHandle');
  if (typeof native.setHandleSymbol === 'function') native.setHandleSymbol(kHandle);
  // **Adding a listener does not change an object's lifetime.** Whether an object stays alive is
  // managed by the platform's bridge (ownership), regardless of whether it has listeners. A global
  // set of strong references, holding every object with a listener until all its listeners are
  // removed, would mean buttons removed from the UI, or on a page that was popped, are never
  // collected.

  // Whether a member of an options object is "present". Following the Web IDL convention: a member
  // whose value is undefined counts as absent, so { scale: undefined } equals {}.
  //
  // 'key' in o cannot be used - that only checks whether the key exists, and undefined would be
  // passed all the way to native as a valid value. { atIndex: cond ? 0 : undefined }, written
  // casually inside a conditional, is a very common pattern and should not cause an error
  function has(o, key) {
    return o[key] !== undefined;
  }

  function define(obj, name, value) {
    // Consistent with ECMAScript built-ins: non-enumerable, writable, configurable
    Object.defineProperty(obj, name, {
      value, writable: true, enumerable: false, configurable: true,
    });
    return value;
  }

  // ---------- Event / EventTarget ----------
  //
  // Installed by the C++ engine before built-in scripts run (Engine::InstallNativeEventAndTarget).
  const Event = globalThis.Event;
  const EventTarget = globalThis.EventTarget;

  // The runtime's own dispatches and listeners go through these, not through the methods on the
  // object, the same as in browsers: an event the browser delivers never calls a dispatchEvent that
  // a custom element overrides; only a call written in JS does. A subclass can override the three
  // methods (a JS class extending a native class) and code can replace them on one object
  // (signal.dispatchEvent = …); either way the runtime's events and listeners keep working. These
  // are the methods EventTarget.prototype had when this part ran, so replacing them on the
  // prototype later doesn't reach the runtime either. Section 13 of ios/scripts/check-api.sh and
  // android/scripts/check-event-calls.mjs check that no built-in script calls them on an object
  const {
    addEventListener: addListener,
    removeEventListener: removeListener,
    dispatchEvent: dispatch,
  } = EventTarget.prototype;
  const dispatchEventOn = (target, event) => dispatch.call(target, event);
  const addEventListenerOn = (target, type, callback, options) =>
    addListener.call(target, type, callback, options);
  const removeEventListenerOn = (target, type, callback) => removeListener.call(target, type, callback);

  // Puts a read-only, enumerable field on an object. Event fields no longer use it (event class
  // fields are getters on the prototype, see core's 05-events.js), but other places still do

  function defineField(obj, name, value) {
    Object.defineProperty(obj, name, { value, enumerable: true });
  }

  // Event classes with fields (ErrorEvent, CustomEvent...) and the helper that defines event
  // classes are in 05-events.js

  // What this part provides
  Object.assign(ctx, {
    Event,
    EventTarget,
    addEventListenerOn,
    define,
    defineField,
    dispatchEventOn,
    has,
    kHandle,
    kSubscribe,
    native,
    removeEventListenerOn,
  });
})
