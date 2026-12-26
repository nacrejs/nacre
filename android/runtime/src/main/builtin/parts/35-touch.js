// Touch and gestures: View's touchstart / touchmove / touchend / touchcancel (event class
// MotionEvent) and longclick; the states clickable, long-clickable, enabled, pressed, haptic
// feedback, click sound and keeping the parent from intercepting; performClick, performLongClick,
// performHapticFeedback; GestureDetector, ScaleGestureDetector, VelocityTracker, ViewConfiguration
// (activity.viewConfiguration). The native side is TouchDomain.kt.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx.
//
// Following the general rules for binding classes:
// - Members on views are all states (authoritative in JS, writable even while free); isPressed is a
//   state the system also changes (read native while attached); the three perform methods are
//   actions (throw InvalidStateError while free); touches are events (listeners can be added even
//   while free).
// - Lengths are dp, velocities are dp/s, angles are degrees, and timestamps use the same clock as
//   performance.now(). Native converts them before handing them over.
//
// Further rules:
// - Recognizers are not fed events by JS: write detector.view, and when the view is attached a
//   native recognizer is created with that activity (thresholds at that activity's density) and
//   native feeds it the touches; it is released when the view is detached or the activity
//   destroyed, and recreated when the density changes.
// - When a view has touch* listeners, or an attached recognizer with listeners, native claims the
//   whole gesture for it on touch down (events reach JS on the next turn, too late to wait for an
//   answer from JS).
// - Keeping the parent from intercepting is a state on the child, disallowsParentIntercept: native
//   declares it to the parent on touch down.
// - isClickable reads back the value written; what native actually uses is "the written value, or
//   listening to click, or (for TextView) isTextSelectable", regardless of order. Same for
//   isLongClickable and longclick.
(function (ctx) {
  'use strict';

  const {
    Activity,
    Event,
    EventTarget,
    addEventListenerOn,
    constructNative,
    define,
    defineEventClass,
    defineNativeClass,
    defineViewState,
    describeValue,
    dispatchEventOn,
    enumArgument,
    enumProperty,
    eventClasses,
    kHandle,
    kOwner,
    kSubscribe,
    kView,
    native,
    nativeCall,
    nativeClassCallValue,
    nativeClassNames,
    nativeGet,
    nativeSet,
    nearestNative,
    onActivityRelease,
    removeEventListenerOn,
    requireAttached,
    subscribeNative,
    toInteger,
  } = ctx;
  const { View, ViewGroup, TextView } = globalThis;

  // ---- Argument conversion ----

  function requireArgs(args, count, what) {
    if (args.length < count) {
      throw new TypeError("Failed to execute '" + what + "': " + count + ' argument' +
                          (count > 1 ? 's' : '') + ' required, but only ' + args.length + ' present.');
    }
  }
  function toDouble(v, what) {
    const n = Number(v);
    if (!Number.isFinite(n)) throw new TypeError(what + ': expected a finite number, got ' + describeValue(v));
    return n;
  }
  // options object: null and undefined are treated as an empty object; anything else that is not an
  // object throws TypeError (Web IDL's dictionary)
  function optionsOf(v, what) {
    if (v == null) return {};
    if (typeof v !== 'object' && typeof v !== 'function') {
      throw new TypeError(what + ': parameter is not of type \'object\', got ' + describeValue(v));
    }
    return v;
  }
  // Sequence (Web IDL's sequence): must be an iterable object; strings do not count
  function toSequence(v, what) {
    if (v === null || typeof v !== 'object' || typeof v[Symbol.iterator] !== 'function') {
      throw new TypeError(what + ': expected an array, got ' + describeValue(v));
    }
    return Array.from(v);
  }

  // ---- Clock ----
  //
  // Native timestamps are SystemClock.uptimeMillis (milliseconds of CLOCK_MONOTONIC), and
  // performance.now() uses the same clock (libc++'s steady_clock), only with a different zero
  // point. The difference is measured once at startup and told to native: native subtracts it when
  // dispatching events, and adds it back for events JS hands to VelocityTracker
  const before = native.now();
  const nativeNow = nativeClassCallValue('@touch', 'now', []);
  nativeClassCallValue('@touch', 'clockOffset', [nativeNow - (before + native.now()) / 2]);

  // ---- Event classes ----

  const touchTypes = new Set(['touchstart', 'touchmove', 'touchend', 'touchcancel']);

  // One touch: all fingers (pointers), which finger went down or up (actionIndex, null for
  // touchmove / touchcancel), and the samples accumulated between two frames (history). Each finger
  // is { id, x, y, screenX, screenY, pressure, size, touchMajor, touchMinor, toolMajor, toolMinor,
  // orientation, toolType }: x / y are relative to the view, screenX / screenY relative to the
  // screen, lengths are dp, orientation is degrees
  function normalizePointers(v, what) {
    const list = toSequence(v, what);
    const ids = new Set();
    return Object.freeze(list.map((p, i) => {
      const at = what + '[' + i + ']';
      if (p === null || typeof p !== 'object') {
        throw new TypeError(at + ': expected an object, got ' + describeValue(p));
      }
      const id = p.id === undefined ? i : toInteger(p.id, at + '.id');
      if (id < 0 || id > 31) throw new RangeError(at + '.id must be between 0 and 31, got ' + id);
      if (ids.has(id)) throw new RangeError(at + '.id ' + id + ' is used by another pointer');
      ids.add(id);
      const toolType = p.toolType === undefined ? 'finger' : enumArgument('toolType', p.toolType, at + '.toolType');
      const opt = (key, fallback) => (p[key] === undefined ? fallback : toDouble(p[key], at + '.' + key));
      return Object.freeze({
        id,
        ...coordsOf(p, at),
        screenX: opt('screenX', 0),
        screenY: opt('screenY', 0),
        toolType,
      });
    }));
  }
  function normalizeHistory(v, what, store) {
    const count = store.pointers.length;
    const list = toSequence(v, what);
    return Object.freeze(list.map((h, k) => {
      const at = what + '[' + k + ']';
      if (h === null || typeof h !== 'object') {
        throw new TypeError(at + ': expected an object, got ' + describeValue(h));
      }
      const samples = toSequence(h.pointers, at + '.pointers');
      if (samples.length !== count) {
        throw new RangeError(at + ' has ' + samples.length + ' pointer(s), but the event has ' + count);
      }
      return Object.freeze({
        eventTime: toDouble(h.eventTime, at + '.eventTime'),
        pointers: Object.freeze(samples.map((p, i) => {
          const pat = at + '.pointers[' + i + ']';
          if (p === null || typeof p !== 'object') {
            throw new TypeError(pat + ': expected an object, got ' + describeValue(p));
          }
          return Object.freeze(coordsOf(p, pat));
        })),
      });
    }));
  }

  const MotionEvent = defineEventClass('MotionEvent', Event, {
    pointers: [normalizePointers, () => Object.freeze([])],
    actionIndex: ['integer?', null],
    downTime: ['number', 0],
    eventTime: ['number', 0],
    history: [normalizeHistory, () => Object.freeze([])],
  });

  // Sync cancelable interception query on ViewGroup: carries the underlying MotionEvent
  const TouchInterceptEvent = defineEventClass('TouchInterceptEvent', Event, {
    motionEvent: ['MotionEvent?', null],
  });

  // A gesture GestureDetector recognized: carries the MotionEvent at that moment
  const GestureDetectorEvent = defineEventClass('GestureDetectorEvent', Event, {
    motionEvent: ['MotionEvent?', null],
  });
  // pan: also carries the event at touch down, and how far it moved since the last one (dp, in the
  // direction of the finger)
  defineEventClass('GestureDetectorPanEvent', GestureDetectorEvent, {
    downEvent: ['MotionEvent?', null],
    deltaX: ['number', 0],
    deltaY: ['number', 0],
  });
  // fling: also carries the event at touch down, and the velocity at release (dp/s)
  defineEventClass('GestureDetectorFlingEvent', GestureDetectorEvent, {
    downEvent: ['MotionEvent?', null],
    velocityX: ['number', 0],
    velocityY: ['number', 0],
  });
  // Scale: the recognizer's numbers at that moment (the recognizer moves on, so they are recorded
  // in the event). The focus is relative to the view; lengths are dp
  defineEventClass('ScaleGestureEvent', Event, {
    focusX: ['number', 0],
    focusY: ['number', 0],
    scaleFactor: ['number', 1],
    currentSpan: ['number', 0],
    currentSpanX: ['number', 0],
    currentSpanY: ['number', 0],
    previousSpan: ['number', 0],
    previousSpanX: ['number', 0],
    previousSpanY: ['number', 0],
    timeDelta: ['number', 0],
    eventTime: ['number', 0],
  });

  // ---- MotionEvent to native (VelocityTracker.addMovement): Web IDL conversion, then check ----

  // The coordinate fields of one finger. Missing ones take the values of a freshly created Java
  // PointerCoords, except pressure, which takes 1
  function coordsOf(p, where) {
    const o = p == null ? {} : p;
    const opt = (key, fallback) => (o[key] === undefined ? fallback : toDouble(o[key], where + '.' + key));
    return {
      x: toDouble(o.x, where + '.x'),
      y: toDouble(o.y, where + '.y'),
      pressure: opt('pressure', 1),
      size: opt('size', 0),
      touchMajor: opt('touchMajor', 0),
      touchMinor: opt('touchMinor', 0),
      toolMajor: opt('toolMajor', 0),
      toolMinor: opt('toolMinor', 0),
      orientation: opt('orientation', 0),
    };
  }
  function packMotionEvent(e, where) {
    if (!(e instanceof MotionEvent)) {
      throw new TypeError(where + ': expected a MotionEvent, got ' + describeValue(e));
    }
    if (!touchTypes.has(e.type)) {
      throw new TypeError(where + ': the event type must be touchstart, touchmove, touchend or touchcancel, got ' +
                          JSON.stringify(e.type));
    }
    const count = e.pointers.length;
    if (count === 0) throw new TypeError(where + ': the MotionEvent has no pointers');
    // Down and up need to know which finger; with one finger it is that one
    let actionIndex = 0;
    if (e.type === 'touchstart' || e.type === 'touchend') {
      if (e.actionIndex === null) {
        if (count > 1) {
          throw new TypeError(where + ': a ' + e.type + ' with ' + count + ' pointers needs an actionIndex');
        }
      } else {
        actionIndex = e.actionIndex;
        if (actionIndex < 0 || actionIndex >= count) {
          throw new RangeError(where + ': actionIndex ' + actionIndex + ' is out of range for ' + count + ' pointer(s)');
        }
      }
    }
    const ids = new Set();
    const pointers = e.pointers.map((p, i) => {
      const at = where + ': pointers[' + i + ']';
      const o = p == null ? {} : p;
      // Without an id, use its position in the array
      const id = o.id === undefined ? i : toInteger(o.id, at + '.id');
      if (id < 0 || id > 31) throw new RangeError(at + '.id must be between 0 and 31, got ' + id);
      if (ids.has(id)) throw new RangeError(at + '.id ' + id + ' is used by another pointer');
      ids.add(id);
      const toolType = o.toolType === undefined ? 'finger' : enumArgument('toolType', o.toolType, at + '.toolType');
      return { id, toolType, ...coordsOf(o, at) };
    });
    const history = e.history.map((h, k) => {
      const at = where + ': history[' + k + ']';
      const o = h == null ? {} : h;
      const samples = toSequence(o.pointers, at + '.pointers');
      if (samples.length !== count) {
        throw new RangeError(at + ' has ' + samples.length + ' pointer(s), but the event has ' + count);
      }
      return {
        eventTime: toDouble(o.eventTime, at + '.eventTime'),
        pointers: samples.map((p, i) => coordsOf(p, at + '.pointers[' + i + ']')),
      };
    });
    return { type: e.type, actionIndex, downTime: e.downTime, eventTime: e.eventTime, pointers, history };
  }

  // ---- States on View ----

  // What native actually uses for "clickable": the written value, or listening to click /
  // longclick, or a selectable TextView (Java's setTextIsSelectable changes both along the way).
  // Reads always give the written value
  const clickables = { isClickable: 'click', isLongClickable: 'longclick' };
  function clickableOut(view, name, listening) {
    return Boolean(view[name]) || listening ||
      (view instanceof TextView &&
        (view.isTextSelectable === true ||
          (name === 'isClickable' && ctx.hasClickableSpans !== undefined && ctx.hasClickableSpans(view))));
  }
  ctx.syncTextViewClickable = (view) => {
    const standIn = view[kView].standIn;
    if (standIn !== null) nativeSet(standIn, 'isClickable', clickableOut(view, 'isClickable', listens(view, 'click')));
  };
  // Listeners or selectability changed: if there is a stand-in, reset native to match (a detached
  // stand-in also has listeners installed, so it needs setting too)
  function refreshClickable(view, name, listening) {
    const standIn = view[kView].standIn;
    if (standIn === null) return;
    nativeSet(standIn, name, clickableOut(view, name, listening));
  }
  const listens = (view, type) => native.hasEventListener(view, type);

  // Order on attach: after the text group's isTextSelectable (580)
  const plainState = (name, initial, order) => defineViewState(View, name, {
    order,
    initial,
    convert: (v) => Boolean(v),
    apply: (standIn, value) => nativeSet(standIn, name, value),
  });
  plainState('isEnabled', true, 800);
  for (const [name, type] of Object.entries(clickables)) {
    defineViewState(View, name, {
      order: 810,
      initial: false,
      convert: (v) => Boolean(v),
      apply: (standIn, value, page, view) => nativeSet(standIn, name, clickableOut(view, name, listens(view, type))),
    });
  }
  plainState('isHapticFeedbackEnabled', true, 820);
  plainState('isSoundEffectsEnabled', true, 820);
  // On touch down, declare to the parent (and further up) that this gesture must not be taken away
  plainState('disallowsParentIntercept', false, 830);
  // On ViewGroup (and scrolling containers added later via ctx.enableTouchIntercept): declarative
  // rule for stealing touches from descendants ('none' | 'always' | 'vertical' | 'horizontal' |
  // 'drag')
  // Pressed: the system also changes it (finger down, finger up); read native while attached, read
  // back into JS when detached
  defineViewState(View, 'isPressed', {
    order: 840,
    initial: false,
    convert: (v) => Boolean(v),
    apply: (standIn, value) => nativeSet(standIn, 'isPressed', value),
    read: (standIn) => nativeGet(standIn, 'isPressed'),
  });

  // After the text group's isTextSelectable is written, reset clickable and long-clickable to match
  // (Java changes them along the way)
  const selectable = Object.getOwnPropertyDescriptor(TextView.prototype, 'isTextSelectable');
  Object.defineProperty(TextView.prototype, 'isTextSelectable', {
    get: selectable.get,
    set(v) {
      selectable.set.call(this, v);
      if (this[kView].activity === null) return;
      for (const [name, type] of Object.entries(clickables)) refreshClickable(this, name, listens(this, type));
    },
    enumerable: false,
    configurable: true,
  });

  // ---- Events on View ----

  // Chained after the existing subscription: touches and longclick are reported to native,
  // everything else goes to the original one. When click or longclick listeners go from none to
  // some or from some to none, native's actual clickable changes with them (Java sets clickable
  // when a listener is installed)
  const baseSubscribe = View.prototype[kSubscribe];
  define(View.prototype, kSubscribe, function (type, on) {
    if (touchTypes.has(type) || type === 'longclick') {
      subscribeNative(this, type, on);
    } else {
      baseSubscribe.call(this, type, on);
    }
    if (type === 'click') refreshClickable(this, 'isClickable', on);
    else if (type === 'longclick') refreshClickable(this, 'isLongClickable', on);
  });

  // Sync interception queries on containers: @touchintercept arrives from native jsonNow with the
  // raw MotionEvent JSON in detail, wrapped here into a cancelable TouchInterceptEvent
  function relayTouchIntercept(e) {
    const ev = new TouchInterceptEvent('touchintercept', {
      cancelable: true,
      motionEvent: motionEventOf(e.detail),
    });
    dispatchEventOn(this, ev);
    if (ev.defaultPrevented) e.preventDefault();
  }
  function enableTouchIntercept(Cls) {
    defineViewState(Cls, 'touchIntercept', {
      order: 835,
      initial: 'none',
      convert: (v, what) => enumProperty('touchIntercept', v, what),
      apply: (standIn, value) => nativeSet(standIn, 'touchIntercept', value),
    });
    const prev = Object.prototype.hasOwnProperty.call(Cls.prototype, kSubscribe) ? Cls.prototype[kSubscribe] : null;
    define(Cls.prototype, kSubscribe, function (type, on) {
      if (type === 'touchintercept') {
        if (on) {
          addEventListenerOn(this, '@touchintercept', relayTouchIntercept);
          subscribeNative(this, type, true);
        } else {
          subscribeNative(this, type, false);
          if (!native.hasEventListener(this, 'touchintercept')) {
            removeEventListenerOn(this, '@touchintercept', relayTouchIntercept);
          }
        }
      } else if (prev !== null) {
        prev.call(this, type, on);
      } else {
        // Looked up at call time so hooks registered on View.prototype by later parts take effect
        View.prototype[kSubscribe].call(this, type, on);
      }
    });
  }
  enableTouchIntercept(ViewGroup);

  // ---- Actions on View: check arguments first, then whether it is attached ----

  // Tell the parent (and ancestors) dynamically whether to stop intercepting this gesture
  define(View.prototype, 'requestDisallowInterceptTouchEvent', function requestDisallowInterceptTouchEvent(disallow) {
    requireArgs(arguments, 1, 'requestDisallowInterceptTouchEvent');
    nativeCall(requireAttached(this, 'requestDisallowInterceptTouchEvent'),
               'requestDisallowInterceptTouchEvent', [Boolean(disallow)]);
  });

  // Acts as if it was tapped: true when there is a click listener (the click event arrives on the
  // next turn)
  define(View.prototype, 'performClick', function performClick() {
    return nativeCall(requireAttached(this, 'performClick'), 'performClick', []);
  });
  // Acts as if it was long-pressed: true when there is a longclick listener
  define(View.prototype, 'performLongClick', function performLongClick() {
    return nativeCall(requireAttached(this, 'performLongClick'), 'performLongClick', []);
  });
  // Vibrate once. feedbackConstant is a string ('longPress', 'confirm'…). true if it actually
  // vibrated; false when isHapticFeedbackEnabled is off (and ignoreViewSetting was not given)
  define(View.prototype, 'performHapticFeedback', function performHapticFeedback(feedbackConstant, options) {
    requireArgs(arguments, 1, 'performHapticFeedback');
    const constant = enumArgument('hapticFeedback', feedbackConstant, 'performHapticFeedback');
    const o = optionsOf(options, 'performHapticFeedback');
    const flags = [Boolean(o.ignoreViewSetting), Boolean(o.ignoreGlobalSetting)];
    return nativeCall(requireAttached(this, 'performHapticFeedback'), 'performHapticFeedback', [constant, ...flags]);
  });

  // ---- Recognizers ----
  //
  // Like views, two objects: the recognizer JS holds is not bound to native; when the view it is
  // attached to gets attached, a stand-in bound to a native recognizer is created on that activity
  // and handed to the native view to feed. The recognizers on a view are recorded in a private
  // state (the view holds them): created on attach, recreated when the density changes (units:
  // 'dp'), released when the view leaves the activity (release)

  const kDetector = Symbol('detector');
  const kDetectors = Symbol('detectors');
  const noDetectors = Object.freeze([]);

  function detectorOf(obj, what) {
    const rec = obj == null ? undefined : obj[kDetector];
    if (rec === undefined) throw new TypeError(what + ': Illegal invocation');
    return rec;
  }

  // Create the native recognizer for the view's activity (keep it if it is already for this
  // activity and density), and install the written states and listeners
  function buildDetector(detector, activity, page) {
    const rec = detector[kDetector];
    const old = rec.standIn;
    if (old !== null && old.activity === activity && old.density === page.density) return;
    rec.standIn = null;
    const standIn = Object.create(null);
    standIn[kOwner] = detector;
    standIn.activity = activity;
    standIn.density = page.density;
    const handle = native.construct(rec.nativeClass, [null], [activity[kHandle]], standIn);
    if (!handle) throw new TypeError('cannot construct ' + rec.nativeClass);
    Object.defineProperty(standIn, kHandle, { value: handle });
    rec.standIn = standIn;
    for (const [name, value] of rec.values) nativeSet(standIn, name, value);
    for (const type of native.eventListenerTypes(detector)) {
      if (rec.types.has(type)) native.subscribe(handle, type, true);
    }
  }

  // The state name is a Symbol, so the warning in 10-view.js cannot spell its name; catch it here
  function applyDetectors(viewStandIn, list, page) {
    try {
      for (const detector of list) buildDetector(detector, viewStandIn.activity, page);
      nativeCall(viewStandIn, '@touchDetectors', list.map((d) => d[kDetector].standIn));
    } catch (err) {
      console.warn('[Nacre] could not attach the gesture detectors of a view (' + String(err) + '), skipped');
    }
  }
  function releaseDetectors(view, list) {
    const viewStandIn = view[kView].standIn;
    try {
      if (viewStandIn !== null) nativeCall(viewStandIn, '@touchDetectors', []);
    } catch (err) {
      console.warn('[Nacre] could not detach the gesture detectors of a view (' + String(err) + '), skipped');
    }
    for (const detector of list) detector[kDetector].standIn = null;
  }

  defineViewState(View, kDetectors, {
    order: 850,
    initial: noDetectors,
    units: 'dp',
    convert: (list) => list,
    apply: applyDetectors,
    release: releaseDetectors,
  });
  const detectorsState = Object.getOwnPropertyDescriptor(View.prototype, kDetectors);

  function newDetectorRecord(newTarget, types) {
    return {
      nativeClass: nativeClassNames.get(nearestNative(newTarget)),
      types,                // events native actually dispatches
      view: null,           // which view it is attached to
      values: new Map(),    // states that have been written
      standIn: null,        // stand-in: present while the view is attached
    };
  }

  // detector.view: one view per recognizer, and a view can have several; attaching it to another
  // view moves it
  function setDetectorView(detector, view, what) {
    const rec = detectorOf(detector, what);
    const next = view == null ? null : view;
    if (next !== null && (!(next instanceof View) || next[kView] === undefined)) {
      throw new TypeError("Failed to set the 'view' property on '" + what + "': the value is not of type 'View'.");
    }
    if (next === rec.view) return;
    const old = rec.view;
    rec.view = next;
    // First take it off the previous view (so native stops feeding it), then release its
    // native recognizer
    if (old !== null) detectorsState.set.call(old, Object.freeze(detectorsState.get.call(old).filter((d) => d !== detector)));
    rec.standIn = null;
    if (next !== null) detectorsState.set.call(next, Object.freeze([...detectorsState.get.call(next), detector]));
  }

  // Boolean states on recognizers: authoritative in JS, also set on the native recognizer when
  // there is one
  function detectorState(Cls, name, initial) {
    Object.defineProperty(Cls.prototype, name, {
      get() {
        const rec = detectorOf(this, name);
        return rec.values.has(name) ? rec.values.get(name) : initial;
      },
      set(v) {
        const rec = detectorOf(this, name);
        const value = Boolean(v);
        rec.values.set(name, value);
        if (rec.standIn !== null) nativeSet(rec.standIn, name, value);
      },
      enumerable: false,
      configurable: true,
    });
  }

  function subscribeDetector(detector, type, on) {
    const rec = detector[kDetector];
    if (rec !== undefined && rec.types.has(type) && rec.standIn !== null) native.subscribe(rec.standIn[kHandle], type, on);
  }

  // ---- GestureDetector ----

  const gestureTypes = new Set(['down', 'showpress', 'singletapup', 'pan', 'fling', 'longpress',
                                'singletapconfirmed', 'doubletap', 'doubletapevent']);

  // Data recorded by native → MotionEvent
  const motionEventOf = (raw) => (raw == null ? null : new MotionEvent(raw.type, raw));

  // Gestures need a MotionEvent embedded, so native dispatches the internal event @gesture (detail
  // holds the recorded data and the event class name), and the public event is built and dispatched
  // here. Attached in the constructor
  function relayGesture(e) {
    const d = e.detail;
    const Cls = eventClasses.get(d.eventClass) || GestureDetectorEvent;
    const init = { cancelable: true, motionEvent: motionEventOf(d.motionEvent) };
    if (d.downEvent !== undefined) init.downEvent = motionEventOf(d.downEvent);
    for (const key of ['deltaX', 'deltaY', 'velocityX', 'velocityY']) {
      if (d[key] !== undefined) init[key] = d[key];
    }
    const ev = new Cls(d.type, init);
    dispatchEventOn(this, ev);
    if (ev.defaultPrevented) e.preventDefault();
  }

  class GestureDetector extends EventTarget {
    // Takes no arguments (extra ones are ignored)
    constructor() {
      super();
      Object.defineProperty(this, kDetector, { value: newDetectorRecord(new.target, gestureTypes) });
      addEventListenerOn(this, '@gesture', relayGesture);
    }

    get view() { return detectorOf(this, 'view').view; }
    set view(v) { setDetectorView(this, v, 'GestureDetector'); }

    [kSubscribe](type, on) { subscribeDetector(this, type, on); }
  }
  defineNativeClass('GestureDetector', GestureDetector);
  // Whether holding still counts as a long press
  detectorState(GestureDetector, 'isLongpressEnabled', true);

  // ---- ScaleGestureDetector ----

  const scaleTypes = new Set(['scalebegin', 'scale', 'scaleend']);

  class ScaleGestureDetector extends EventTarget {
    constructor() {
      super();
      Object.defineProperty(this, kDetector, { value: newDetectorRecord(new.target, scaleTypes) });
    }

    get view() { return detectorOf(this, 'view').view; }
    set view(v) { setDetectorView(this, v, 'ScaleGestureDetector'); }

    // Currently scaling. Only available while the view is attached (there is a native recognizer);
    // otherwise null
    get isInProgress() {
      const rec = detectorOf(this, 'isInProgress');
      return rec.standIn === null ? null : nativeGet(rec.standIn, 'isInProgress');
    }

    [kSubscribe](type, on) { subscribeDetector(this, type, on); }
  }
  defineNativeClass('ScaleGestureDetector', ScaleGestureDetector);
  // Double-tap, holding the second tap and dragging up or down, to scale
  detectorState(ScaleGestureDetector, 'isQuickScaleEnabled', true);
  // Drag with the stylus button held to scale
  detectorState(ScaleGestureDetector, 'isStylusScaleEnabled', true);

  // ---- VelocityTracker ----

  // new it directly. No recycle needed: native lets go when the wrapper is collected
  class VelocityTracker {
    constructor() {
      constructNative(this, new.target, 'VelocityTracker', []);
    }

    // Records one touch event (received in a touch listener, or new'ed by JS itself). touchstart
    // clears the earlier ones
    addMovement(event) {
      requireArgs(arguments, 1, 'addMovement');
      nativeCall(this, 'addMovement', [packMotionEvent(event, 'addMovement')]);
    }

    // A finger's current velocity, dp/s. Omitting pointerId means the current one; maxVelocity is a
    // cap (same unit). null when this finger has no data (nothing recorded yet, or after clear())
    getVelocity(options) {
      const o = optionsOf(options, 'getVelocity');
      let pointerId = null;
      if (o.pointerId !== undefined) {
        pointerId = toInteger(o.pointerId, 'getVelocity: pointerId');
        if (pointerId < 0 || pointerId > 31) {
          throw new RangeError('getVelocity: pointerId must be between 0 and 31, got ' + pointerId);
        }
      }
      let maxVelocity = null;
      if (o.maxVelocity !== undefined) {
        maxVelocity = toDouble(o.maxVelocity, 'getVelocity: maxVelocity');
        if (maxVelocity < 0) throw new RangeError('getVelocity: maxVelocity must not be negative, got ' + maxVelocity);
      }
      const v = nativeCall(this, 'getVelocity', [pointerId, maxVelocity]);
      return v === null ? null : Object.freeze({ x: v.x, y: v.y });
    }

    clear() {
      nativeCall(this, 'clear', []);
    }
  }
  defineNativeClass('VelocityTracker', VelocityTracker);

  // ---- ViewConfiguration: an activity's gesture thresholds; each read is a snapshot ----

  const kToken = Symbol('viewConfiguration');
  const configurationFields = ['touchSlop', 'doubleTapSlop', 'pagingTouchSlop', 'windowTouchSlop', 'hoverSlop',
                               'minimumScalingSpan', 'minimumFlingVelocity', 'maximumFlingVelocity',
                               'ambiguousGestureMultiplier'];
  const timeoutFields = { tapTimeout: 'getTapTimeout', doubleTapTimeout: 'getDoubleTapTimeout',
                          longPressTimeout: 'getLongPressTimeout', jumpTapTimeout: 'getJumpTapTimeout',
                          pressedStateDuration: 'getPressedStateDuration' };

  class ViewConfiguration {
    #values;
    constructor(token, values) {
      if (token !== kToken) throw new TypeError('Illegal constructor: use activity.viewConfiguration');
      this.#values = values;
    }
    // One read-only getter per field (distances in dp, velocities in dp/s); the time limits are
    // read-only properties on the class (milliseconds), and each read asks the system (the user can
    // change the long press timeout in accessibility settings)
    static {
      for (const name of configurationFields) {
        Object.defineProperty(this.prototype, name, {
          get() { return this.#values[name]; },
          enumerable: true,
          configurable: true,
        });
      }
      for (const [name, method] of Object.entries(timeoutFields)) {
        Object.defineProperty(this, name, {
          get() { return nativeClassCallValue('ViewConfiguration', method, []); },
          enumerable: false,
          configurable: true,
        });
      }
    }
  }

  // Values kept when the activity is destroyed (before native lets go of it); later reads give the
  // ones at the moment of destruction
  const lastViewConfiguration = new WeakMap();  // Activity -> the one native provided
  onActivityRelease((activity) => {
    lastViewConfiguration.set(activity, nativeGet(activity, 'viewConfiguration'));
  });

  Object.defineProperty(Activity.prototype, 'viewConfiguration', {
    get() {
      const raw = lastViewConfiguration.get(this) ?? nativeGet(this, 'viewConfiguration');
      const values = Object.create(null);
      for (const name of configurationFields) values[name] = raw[name];
      return Object.freeze(new ViewConfiguration(kToken, values));
    },
    enumerable: true,
    configurable: true,
  });

  define(globalThis, 'ViewConfiguration', ViewConfiguration);
  Object.assign(ctx, { enableTouchIntercept });
})
