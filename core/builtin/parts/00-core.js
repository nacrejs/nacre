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
  const kTarget = Symbol('target');
  const kDefaultPrevented = Symbol('defaultPrevented');
  const kStopImmediate = Symbol('stopImmediate');
  const kListeners = Symbol('listeners');
  // Native classes override this to learn "the listeners for a type went from none to some / from
  // some to none". By default it does nothing - a pure JS EventTarget does not need to tell anyone.
  const kSubscribe = Symbol('subscribe');
  if (typeof native.setSubscribeSymbol === 'function') native.setSubscribeSymbol(kSubscribe);
  const hasNativeEvent = typeof globalThis.Event === 'function' &&
                         typeof globalThis.EventTarget === 'function';
  // The Symbol on wrapper objects that holds the native handle. The platform's bridge uses it to
  // match wrappers with native objects; 28-web-globals.js uses it to recognize wrapper objects
  // (structuredClone does not clone them).
  //
  // The handle is kept under a Symbol rather than in a V8 internal field: with an internal field,
  // objects would have to be created bypassing the JS constructor, and the EventTarget listener
  // table could not be initialized.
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

  // ---------- Event ----------

  class JsEvent {
    constructor(type, options) {
      if (arguments.length < 1) {
        throw new TypeError("Failed to construct 'Event': 1 argument required, but only 0 present.");
      }
      const o = options == null ? {} : options;
      Object.defineProperty(this, 'type', { value: String(type), enumerable: true });
      Object.defineProperty(this, 'cancelable', { value: Boolean(o.cancelable), enumerable: true });
      this[kTarget] = null;
      this[kDefaultPrevented] = false;
      this[kStopImmediate] = false;
    }
    get target() { return this[kTarget]; }
    get currentTarget() { return this[kTarget]; }
    get defaultPrevented() { return this[kDefaultPrevented]; }
    preventDefault() {
      // Silently ignored when cancelable is false, consistent with the standard
      if (this.cancelable) this[kDefaultPrevented] = true;
    }
    // No propagation for now; the interface is kept so that adding bubbling later does not break
    // existing code
    stopPropagation() {}
    stopImmediatePropagation() { this[kStopImmediate] = true; }
  }
  const Event = hasNativeEvent ? globalThis.Event : JsEvent;

  // ---------- EventTarget ----------

  // The "factory settings" of a wrapper object. The constructor path and the wrapper factory in the
  // platform bridge share this code so the two do not drift apart - the factory does not go through
  // the constructor when it builds wrappers.
  function initWrapper(obj) {
    if (typeof native.isPlatformObject === 'function' && native.isPlatformObject(obj)) {
      return obj;
    }
    Object.defineProperty(obj, kListeners, {
      value: new Map(), writable: false, enumerable: false, configurable: false,
    });
    return obj;
  }

  class JsEventTarget {
    constructor() {
      initWrapper(this);
    }

    addEventListener(type, callback, options) {
      if (this[kListeners] === undefined) throw new TypeError('Illegal invocation');
      if (arguments.length < 2) {
        throw new TypeError("Failed to execute 'addEventListener': 2 arguments required.");
      }
      if (callback == null) return;
      if (typeof callback !== 'function') {
        throw new TypeError("Failed to execute 'addEventListener': parameter 2 is not of type 'Function'.");
      }
      const t = String(type);
      const once = typeof options === 'object' && options !== null ? Boolean(options.once) : false;
      let list = this[kListeners].get(t);
      if (list === undefined) {
        // This type goes from none to some: tell native "I want to listen" **first**, and register
        // only if that succeeds. Native rejects event names it does not recognize (throws
        // TypeError). If we registered first, after a throw the entry would remain in the table:
        // registering the same callback again would be treated as a duplicate, and a different
        // callback would no longer ask native, both passing silently; and that key would keep the
        // listener table from ever being empty. Subscription is synchronous, and native only
        // registers inside it (adding a target, setting a delegate, adding an observer); none of
        // these make the system call back on the spot, so there is no re-entry in between.
        this[kSubscribe](t, true);
        list = [];
        this[kListeners].set(t, list);
      }
      // The same (type, callback) is registered only once, consistent with the standard
      for (const entry of list) if (entry.callback === callback) return;
      list.push({ callback, once });
    }

    removeEventListener(type, callback) {
      if (this[kListeners] === undefined) throw new TypeError('Illegal invocation');
      const t = String(type);
      const list = this[kListeners].get(t);
      if (list === undefined) return;
      for (let i = 0; i < list.length; i++) {
        if (list[i].callback !== callback) continue;
        // Mark it as "removed": a dispatch in progress holds a snapshot of the list, this entry may
        // still be waiting in the snapshot, and must be skipped when its turn comes (see
        // dispatchEvent)
        list[i].removed = true;
        list.splice(i, 1);
        // This type goes from some to none: tell native "no need to send any more"
        if (list.length === 0) {
          this[kListeners].delete(t);
          this[kSubscribe](t, false);
        }
        return;
      }
    }

    // Subscribes to nothing by default. Native classes override it.
    [kSubscribe](type, on) {}

    dispatchEvent(event) {
      if (this[kListeners] === undefined) throw new TypeError('Illegal invocation');
      if (!(event instanceof Event)) {
        throw new TypeError("Failed to execute 'dispatchEvent': parameter 1 is not of type 'Event'.");
      }
      event[kTarget] = this;
      event[kStopImmediate] = false;
      const list = this[kListeners].get(event.type);
      if (list !== undefined) {
        // Snapshot first: listeners added during dispatch are not called this round. Removal is
        // different - a listener that has not had its turn yet and was removed by an earlier one is
        // not called this round (both Chrome and the DOM standard do this: each entry has a
        // "removed" flag that is checked when its turn comes). Adding the same function back after
        // removing it is a new registration and is not in this snapshot
        for (const entry of list.slice()) {
          if (entry.removed) continue;
          // once listeners are removed before they are called, consistent with the standard
          if (entry.once) removeListener.call(this, event.type, entry.callback);
          try {
            entry.callback.call(this, event);
          } catch (e) {
            // One listener throwing must neither stop the other listeners nor propagate to the
            // dispatcher. After catching it, hand it to the runtime, which reports it the same way
            // as uncaught exceptions. This is the same as a listener's exception going to
            // window.onerror in a browser. If an error listener itself throws, the engine does not
            // dispatch it again
            native.reportError(e);
          }
          if (event[kStopImmediate]) break;
        }
      }
      return !event[kDefaultPrevented];
    }
  }
  const EventTarget = hasNativeEvent ? globalThis.EventTarget : JsEventTarget;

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

  if (!hasNativeEvent) {
    define(globalThis, 'Event', Event);
    define(globalThis, 'EventTarget', EventTarget);
  }

  // What this part provides
  Object.assign(ctx, {
    Event,
    EventTarget,
    addEventListenerOn,
    define,
    defineField,
    dispatchEventOn,
    has,
    initWrapper,
    kHandle,
    kListeners,
    kSubscribe,
    native,
    removeEventListenerOn,
  });
})
