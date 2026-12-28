// Interpolators, Animator/ValueAnimator/ObjectAnimator, View.animate(),
// requestAnimationFrame/cancelAnimationFrame, animatorDurationScale, WindowInsetsAnimation, and softInputAdjust.
(function (ctx) {
  'use strict';

  const {
    Activity,
    Application,
    DOMException,
    Event,
    addEventListenerOn,
    application,
    define,
    defineEventClass,
    describeValue,
    dispatchEventOn,
    isActivityDestroyed,
    native,
    removeEventListenerOn,
  } = ctx;

  const {
    Animator,
    BaseInterpolator,
    Choreographer,
    Insets,
    View,
    WindowInsets,
  } = globalThis;

  const isObject = (v) => v !== null && (typeof v === 'object' || typeof v === 'function');

  // ---------- 1. CSS Color Parser ----------

  const NAMED_COLORS = new Map([
    ['transparent', 0x00000000],
    ['black', 0xff000000 | 0],
    ['white', 0xffffffff | 0],
    ['red', 0xffff0000 | 0],
    ['green', 0xff008000 | 0],
    ['blue', 0xff0000ff | 0],
  ]);

  function parseCssColor(raw) {
    if (typeof raw !== 'string') return null;
    const s = raw.trim().toLowerCase();
    if (NAMED_COLORS.has(s)) return NAMED_COLORS.get(s);
    if (s.startsWith('#')) {
      const hex = s.slice(1);
      if (!/^[0-9a-f]+$/.test(hex)) return null;
      if (hex.length === 3) {
        const r = parseInt(hex[0] + hex[0], 16);
        const g = parseInt(hex[1] + hex[1], 16);
        const b = parseInt(hex[2] + hex[2], 16);
        return ((0xff << 24) | (r << 16) | (g << 8) | b) | 0;
      }
      if (hex.length === 6) {
        return ((0xff << 24) | parseInt(hex, 16)) | 0;
      }
      if (hex.length === 8) {
        const r = parseInt(hex.slice(0, 2), 16);
        const g = parseInt(hex.slice(2, 4), 16);
        const b = parseInt(hex.slice(4, 6), 16);
        const a = parseInt(hex.slice(6, 8), 16);
        return ((a << 24) | (r << 16) | (g << 8) | b) | 0;
      }
      return null;
    }
    const m = /^rgba?\(\s*([^)]+)\s*\)$/.exec(s);
    if (!m) return null;
    const parts = m[1].split(',').map((x) => x.trim());
    if (parts.length !== 3 && parts.length !== 4) return null;
    const r = Number(parts[0]);
    const g = Number(parts[1]);
    const b = Number(parts[2]);
    if (![r, g, b].every((n) => Number.isFinite(n))) return null;
    let a = 255;
    if (parts.length === 4) {
      const af = Number(parts[3]);
      if (!Number.isFinite(af)) return null;
      a = Math.round(Math.min(1, Math.max(0, af)) * 255);
    }
    const ri = Math.min(255, Math.max(0, Math.round(r)));
    const gi = Math.min(255, Math.max(0, Math.round(g)));
    const bi = Math.min(255, Math.max(0, Math.round(b)));
    return ((a << 24) | (ri << 16) | (gi << 8) | bi) | 0;
  }

  // ---------- 2. ValueAnimator & ObjectAnimator ----------

  const NativeVA = globalThis.ValueAnimator;
  const NativeOA = globalThis.ObjectAnimator;

  const vaSetDuration = NativeVA.prototype._setDuration;
  const vaSetStartDelay = NativeVA.prototype._setStartDelay;
  const vaSetRepeatCount = NativeVA.prototype._setRepeatCount;
  const vaSetRepeatMode = NativeVA.prototype._setRepeatMode;
  const vaSetInterpolator = NativeVA.prototype._setInterpolator;
  const vaSetFloatValues = NativeVA.prototype._setFloatValues;
  const vaSetArgbValues = NativeVA.prototype._setArgbValues;
  const animStart = Animator.prototype.start;
  const animEnd = Animator.prototype.end;
  const vaReverse = NativeVA.prototype.reverse;

  const oaConfigure = NativeOA.prototype._configure;
  const oaSetAutoCancel = NativeOA.prototype._setAutoCancel;
  const oaRelease = NativeOA.prototype._release;

  for (const k of [
    '_setDuration', '_setStartDelay', '_setRepeatCount', '_setRepeatMode',
    '_setInterpolator', '_setFloatValues', '_setArgbValues',
  ]) {
    delete NativeVA.prototype[k];
  }
  for (const k of ['_configure', '_setAutoCancel', '_release']) {
    delete NativeOA.prototype[k];
  }

  const kAnimState = Symbol('animatorState');
  const heldAnimators = new Set();

  function animStateOf(self, what) {
    const st = isObject(self) ? self[kAnimState] : undefined;
    if (st === undefined) throw new TypeError(what + ': Illegal invocation');
    return st;
  }

  const ANIMATABLE_PROPS = new Set([
    'alpha', 'translationX', 'translationY', 'translationZ',
    'scaleX', 'scaleY', 'rotation', 'rotationX', 'rotationY',
    'elevation', 'scrollX', 'scrollY',
  ]);
  const ANIMATABLE_LIST = Array.from(ANIMATABLE_PROPS).join(' / ');

  function checkDurationValue(v, what) {
    const n = Number(v);
    if (!Number.isFinite(n)) throw new TypeError(what + ': expected a finite number, got ' + describeValue(v));
    if (n < 0) throw new RangeError(what + ': expected a non-negative number, got ' + n);
    return Math.round(n);
  }

  function checkRepeatCount(v) {
    if (v === Infinity) return Infinity;
    const n = Number(v);
    if (!Number.isFinite(n)) throw new TypeError('repeatCount: expected a non-negative integer or Infinity');
    const i = Math.trunc(n);
    if (i < 0) throw new RangeError('repeatCount: expected a non-negative integer or Infinity');
    return i;
  }

  function checkInterpolator(v) {
    if (v == null) return null;
    if (!(v instanceof BaseInterpolator)) {
      throw new TypeError('interpolator: expected a BaseInterpolator or null, got ' + describeValue(v));
    }
    return v;
  }

  function parseNumericArray(raw, propName, what) {
    if (!isObject(raw) || typeof raw[Symbol.iterator] !== 'function') {
      throw new TypeError(what + ': values must be an array');
    }
    const list = Array.from(raw);
    if (list.length === 0) throw new RangeError(what + ': values must not be empty');
    const out = [];
    for (let i = 0; i < list.length; i++) {
      const n = Number(list[i]);
      if (typeof list[i] === 'string' && parseCssColor(list[i]) !== null) {
        throw new TypeError(what + ': color strings are not accepted');
      }
      if (!Number.isFinite(n)) throw new TypeError(what + ': values[' + i + '] must be a finite number');
      if (propName === 'alpha' && (n < 0 || n > 1)) {
        throw new RangeError(what + ': alpha must be between 0 and 1');
      }
      out.push(n);
    }
    return out;
  }

  function parseValueAnimatorValues(raw, what, warnOnColorError) {
    if (!isObject(raw) || typeof raw[Symbol.iterator] !== 'function') {
      throw new TypeError(what + ': values must be an array');
    }
    const list = Array.from(raw);
    if (list.length === 0) throw new RangeError(what + ': values must not be empty');
    const allStrings = list.every((x) => typeof x === 'string');
    if (allStrings) {
      const ints = [];
      for (const item of list) {
        const argb = parseCssColor(item);
        if (argb === null) {
          const msg = 'values: invalid CSS color ' + JSON.stringify(item);
          if (warnOnColorError) {
            console.warn('[Nacre] ' + msg);
            return null;
          }
          throw new TypeError(what + ': ' + msg);
        }
        ints.push(argb);
      }
      return { kind: 'argb', native: ints, rawCopy: Object.freeze(list.slice()) };
    }
    const nums = [];
    for (let i = 0; i < list.length; i++) {
      const n = Number(list[i]);
      if (!Number.isFinite(n)) {
        throw new TypeError(what + ': values[' + i + '] must be a finite number');
      }
      nums.push(n);
    }
    return { kind: 'float', native: nums, rawCopy: Object.freeze(nums.slice()) };
  }

  function applyValueAnimatorValues(va, st, parsed) {
    st.values = parsed.rawCopy;
    if (parsed.kind === 'argb') vaSetArgbValues.call(va, parsed.native);
    else vaSetFloatValues.call(va, parsed.native);
  }

  function applyObjectAnimatorConfig(oa, st) {
    oaConfigure.call(oa, st.target, st.propertyName, st.values);
  }

  function installAnimatorEndHook(inst) {
    addEventListenerOn(inst, 'end', () => {
      if (!inst.isRunning && !inst.isStarted) {
        heldAnimators.delete(inst);
        if (inst[kAnimState] && inst[kAnimState].isObject && !isViewAttached(inst.target)) {
          oaRelease.call(inst);
          inst[kAnimState].released = true;
        }
      }
    });
  }

  function initCommonOptions(inst, st, o, where) {
    st.duration = o.duration === undefined ? 300 : checkDurationValue(o.duration, where + ': duration');
    st.startDelay = o.startDelay === undefined ? 0 : checkDurationValue(o.startDelay, where + ': startDelay');
    st.repeatCount = o.repeatCount === undefined ? 0 : checkRepeatCount(o.repeatCount);
    const rm = o.repeatMode === undefined ? 'restart' : String(o.repeatMode);
    if (rm !== 'restart' && rm !== 'reverse') {
      throw new TypeError(where + ': repeatMode has no value ' + JSON.stringify(rm) + '; expected one of: restart / reverse');
    }
    st.repeatMode = rm;
    st.interpolator = o.interpolator === undefined ? null : checkInterpolator(o.interpolator);

    vaSetDuration.call(inst, st.duration);
    vaSetStartDelay.call(inst, st.startDelay);
    vaSetRepeatCount.call(inst, st.repeatCount === Infinity ? -1 : st.repeatCount);
    vaSetRepeatMode.call(inst, st.repeatMode === 'reverse' ? 2 : 1);
    if (st.interpolator !== null) vaSetInterpolator.call(inst, st.interpolator);
  }

  function ValueAnimator(options) {
    if (!new.target) throw new TypeError("Failed to construct 'ValueAnimator': Please use the 'new' operator");
    const where = "Failed to construct 'ValueAnimator'";
    if (arguments.length < 1) throw new TypeError(where + ': 1 argument required, but only 0 present.');
    if (!isObject(options) || Array.isArray(options)) {
      throw new TypeError(where + ": parameter 1 is not of type 'object'.");
    }
    const parsed = parseValueAnimatorValues(options.values, where, false);
    const inst = Reflect.construct(NativeVA, [], new.target);
    const st = { isObject: false };
    Object.defineProperty(inst, kAnimState, { value: st });
    initCommonOptions(inst, st, options, where);
    applyValueAnimatorValues(inst, st, parsed);
    installAnimatorEndHook(inst);
    return inst;
  }
  ValueAnimator.prototype = NativeVA.prototype;
  Object.defineProperty(NativeVA.prototype, 'constructor', { value: ValueAnimator, configurable: true, writable: true });
  Object.setPrototypeOf(ValueAnimator, Animator);

  function ObjectAnimator(options) {
    if (!new.target) throw new TypeError("Failed to construct 'ObjectAnimator': Please use the 'new' operator");
    const where = "Failed to construct 'ObjectAnimator'";
    if (arguments.length < 1) throw new TypeError(where + ': 1 argument required, but only 0 present.');
    if (!isObject(options) || Array.isArray(options)) {
      throw new TypeError(where + ": parameter 1 is not of type 'object'.");
    }
    if (!(options.target instanceof View)) {
      throw new TypeError(where + ': target must be a View, got ' + describeValue(options.target));
    }
    if (typeof options.propertyName !== 'string' || !ANIMATABLE_PROPS.has(options.propertyName)) {
      throw new TypeError(where + ': propertyName must be one of: ' + ANIMATABLE_LIST);
    }
    const nums = parseNumericArray(options.values, options.propertyName, where);
    const autoCancel = Boolean(options.autoCancel);
    const inst = Reflect.construct(NativeOA, [], new.target);
    const st = {
      isObject: true,
      released: false,
      target: options.target,
      propertyName: options.propertyName,
      values: Object.freeze(nums),
      autoCancel,
    };
    Object.defineProperty(inst, kAnimState, { value: st });
    initCommonOptions(inst, st, options, where);
    oaSetAutoCancel.call(inst, autoCancel);
    applyObjectAnimatorConfig(inst, st);
    installAnimatorEndHook(inst);
    return inst;
  }
  ObjectAnimator.prototype = NativeOA.prototype;
  Object.defineProperty(NativeOA.prototype, 'constructor', { value: ObjectAnimator, configurable: true, writable: true });
  Object.setPrototypeOf(ObjectAnimator, ValueAnimator);

  Object.defineProperties(NativeVA.prototype, {
    duration: {
      get() { return animStateOf(this, 'duration').duration; },
      set(v) {
        const st = animStateOf(this, 'duration');
        st.duration = checkDurationValue(v, 'duration');
        vaSetDuration.call(this, st.duration);
      },
      enumerable: true,
      configurable: true,
    },
    startDelay: {
      get() { return animStateOf(this, 'startDelay').startDelay; },
      set(v) {
        const st = animStateOf(this, 'startDelay');
        st.startDelay = checkDurationValue(v, 'startDelay');
        vaSetStartDelay.call(this, st.startDelay);
      },
      enumerable: true,
      configurable: true,
    },
    repeatCount: {
      get() { return animStateOf(this, 'repeatCount').repeatCount; },
      set(v) {
        const st = animStateOf(this, 'repeatCount');
        st.repeatCount = checkRepeatCount(v);
        vaSetRepeatCount.call(this, st.repeatCount === Infinity ? -1 : st.repeatCount);
      },
      enumerable: true,
      configurable: true,
    },
    repeatMode: {
      get() { return animStateOf(this, 'repeatMode').repeatMode; },
      set(v) {
        const st = animStateOf(this, 'repeatMode');
        const name = String(v);
        if (name !== 'restart' && name !== 'reverse') {
          console.warn('[Nacre] repeatMode has no value ' + JSON.stringify(name) + '; expected one of: restart / reverse, ignored');
          return;
        }
        st.repeatMode = name;
        vaSetRepeatMode.call(this, name === 'reverse' ? 2 : 1);
      },
      enumerable: true,
      configurable: true,
    },
    interpolator: {
      get() { return animStateOf(this, 'interpolator').interpolator; },
      set(v) {
        const st = animStateOf(this, 'interpolator');
        st.interpolator = checkInterpolator(v);
        vaSetInterpolator.call(this, st.interpolator);
      },
      enumerable: true,
      configurable: true,
    },
    values: {
      get() { return animStateOf(this, 'values').values; },
      set(v) {
        const st = animStateOf(this, 'values');
        if (st.isObject) {
          const nums = parseNumericArray(v, st.propertyName, 'values');
          st.values = Object.freeze(nums);
          applyObjectAnimatorConfig(this, st);
        } else {
          const parsed = parseValueAnimatorValues(v, 'values', true);
          if (parsed !== null) applyValueAnimatorValues(this, st, parsed);
        }
      },
      enumerable: true,
      configurable: true,
    },
  });

  define(Animator.prototype, 'start', function start() {
    const st = animStateOf(this, 'start');
    if (st.isObject && !isViewAttached(st.target)) {
      throw new DOMException("Failed to execute 'start' on 'ObjectAnimator': target View is not attached to a window",
                             'InvalidStateError');
    }
    if (st.isObject && st.released) {
      applyObjectAnimatorConfig(this, st);
      st.released = false;
    }
    heldAnimators.add(this);
    animStart.call(this);
  });

  define(Animator.prototype, 'end', function end() {
    const st = animStateOf(this, 'end');
    if (st.isObject && !isViewAttached(st.target)) {
      throw new DOMException("Failed to execute 'end' on 'ObjectAnimator': target View is not attached to a window",
                             'InvalidStateError');
    }
    if (st.isObject && st.released) {
      applyObjectAnimatorConfig(this, st);
      st.released = false;
    }
    animEnd.call(this);
  });

  define(NativeVA.prototype, 'reverse', function reverse() {
    const st = animStateOf(this, 'reverse');
    if (st.isObject && !isViewAttached(st.target)) {
      throw new DOMException("Failed to execute 'reverse' on 'ObjectAnimator': target View is not attached to a window",
                             'InvalidStateError');
    }
    if (st.isObject && st.released) {
      applyObjectAnimatorConfig(this, st);
      st.released = false;
    }
    heldAnimators.add(this);
    vaReverse.call(this);
  });

  Object.defineProperties(NativeOA.prototype, {
    target: {
      get() { return animStateOf(this, 'target').target; },
      set(v) {
        const st = animStateOf(this, 'target');
        if (!(v instanceof View)) throw new TypeError('target: expected a View, got ' + describeValue(v));
        st.target = v;
        applyObjectAnimatorConfig(this, st);
      },
      enumerable: true,
      configurable: true,
    },
    propertyName: {
      get() { return animStateOf(this, 'propertyName').propertyName; },
      set(v) {
        const st = animStateOf(this, 'propertyName');
        const name = String(v);
        if (!ANIMATABLE_PROPS.has(name)) {
          console.warn('[Nacre] propertyName has no value ' + JSON.stringify(name) + '; expected one of: ' + ANIMATABLE_LIST + ', ignored');
          return;
        }
        for (const n of st.values) {
          if (name === 'alpha' && (n < 0 || n > 1)) {
            throw new RangeError('alpha must be between 0 and 1');
          }
        }
        st.propertyName = name;
        applyObjectAnimatorConfig(this, st);
      },
      enumerable: true,
      configurable: true,
    },
    autoCancel: {
      get() { return animStateOf(this, 'autoCancel').autoCancel; },
      set(v) {
        const st = animStateOf(this, 'autoCancel');
        st.autoCancel = Boolean(v);
        oaSetAutoCancel.call(this, st.autoCancel);
      },
      enumerable: true,
      configurable: true,
    },
  });

  define(globalThis, 'ValueAnimator', ValueAnimator);
  define(globalThis, 'ObjectAnimator', ObjectAnimator);

  // ---------- 3. View.prototype.animate() ----------

  const rawViewStartAnimate = View.prototype._startAnimate;
  const rawViewCancelAnimate = View.prototype._cancelAnimate;
  const attachedDesc = Object.getOwnPropertyDescriptor(View.prototype, '_isAttachedToWindow');
  const isViewAttached = attachedDesc && attachedDesc.get ? (v) => attachedDesc.get.call(v) : () => false;
  delete View.prototype._startAnimate;
  delete View.prototype._cancelAnimate;
  delete View.prototype._isAttachedToWindow;

  const VIEW_ANIMATE_PROPS = new Set([
    'alpha', 'translationX', 'translationY', 'translationZ',
    'scaleX', 'scaleY', 'rotation', 'rotationX', 'rotationY', 'elevation',
  ]);
  let nextViewAnimId = 1;

  define(View.prototype, 'animate', function animate(to, options) {
    try {
      if (!(this instanceof View)) throw new TypeError("Failed to execute 'animate' on 'View': Illegal invocation");
      if (arguments.length < 1) {
        throw new TypeError("Failed to execute 'animate' on 'View': 1 argument required, but only 0 present.");
      }
      if (!isObject(to) || Array.isArray(to)) {
        throw new TypeError("Failed to execute 'animate' on 'View': parameter 1 is not of type 'object'.");
      }
      const opts = options == null ? {} : options;
      if (!isObject(opts) || Array.isArray(opts)) {
        throw new TypeError("Failed to execute 'animate' on 'View': parameter 2 is not of type 'object'.");
      }
      const duration = opts.duration === undefined ? 300 : checkDurationValue(opts.duration, 'animate: duration');
      const delay = opts.delay === undefined ? 0 : checkDurationValue(opts.delay, 'animate: delay');
      const interpolator = opts.interpolator === undefined ? null : checkInterpolator(opts.interpolator);
      const signal = opts.signal;
      if (signal !== undefined && !(signal instanceof globalThis.AbortSignal)) {
        throw new TypeError("Failed to execute 'animate' on 'View': options.signal is not an AbortSignal");
      }

      const propNames = [];
      const propValues = [];
      for (const key of Object.keys(to)) {
        if (!VIEW_ANIMATE_PROPS.has(key)) continue;
        const val = to[key];
        if (val === undefined) continue;
        const n = Number(val);
        if (!Number.isFinite(n)) throw new TypeError('animate: ' + key + ' must be a finite number');
        if (key === 'alpha' && (n < 0 || n > 1)) throw new RangeError('animate: alpha must be between 0 and 1');
        propNames.push(key);
        propValues.push(n);
      }

      if (!isViewAttached(this)) {
        throw new DOMException("Failed to execute 'animate' on 'View': View is not attached to a window", 'InvalidStateError');
      }
      if (signal && signal.aborted) return Promise.resolve(false);
      if (propNames.length === 0) return Promise.resolve(true);

      const id = nextViewAnimId++;
      const cancel = () => rawViewCancelAnimate.call(this, id);
      if (signal) addEventListenerOn(signal, 'abort', cancel, { once: true });

      return new Promise((resolve) => {
        rawViewStartAnimate.call(this, id, propNames, propValues, duration, delay, interpolator, (finished) => {
          if (signal) removeEventListenerOn(signal, 'abort', cancel);
          resolve(Boolean(finished));
        });
      });
    } catch (err) {
      return Promise.reject(err);
    }
  });

  // ---------- 4. requestAnimationFrame / cancelAnimationFrame ----------

  const choreographer = Choreographer.getInstance();
  const monoBefore = performance.now();
  const monoNow = Animator._monotonicNowMs();
  const monoAfter = performance.now();
  const monoOffset = monoNow - (monoBefore + monoAfter) / 2;
  delete Animator._monotonicNowMs;

  let rafCallbacks = new Map();
  let rafCurrent = null;
  let rafNextHandle = 1;
  let rafToken = 0;

  function onChoreographerFrame(nanos) {
    rafToken = 0;
    const stamp = nanos / 1e6 - monoOffset;
    rafCurrent = rafCallbacks;
    rafCallbacks = new Map();
    for (const [handle, cb] of rafCurrent) {
      if (!rafCurrent.has(handle)) continue;
      try {
        cb(stamp);
      } catch (err) {
        native.reportError(err);
      }
    }
    rafCurrent = null;
    if (rafCallbacks.size > 0 && rafToken === 0) {
      rafToken = choreographer.postFrameCallback(onChoreographerFrame);
    }
  }

  define(globalThis, 'requestAnimationFrame', function requestAnimationFrame(callback) {
    if (arguments.length < 1) {
      throw new TypeError("Failed to execute 'requestAnimationFrame': 1 argument required, but only 0 present.");
    }
    if (typeof callback !== 'function') {
      throw new TypeError("Failed to execute 'requestAnimationFrame': parameter 1 is not of type 'Function'.");
    }
    const handle = rafNextHandle++;
    rafCallbacks.set(handle, callback);
    if (rafToken === 0 && rafCurrent === null) {
      rafToken = choreographer.postFrameCallback(onChoreographerFrame);
    }
    return handle;
  });

  define(globalThis, 'cancelAnimationFrame', function cancelAnimationFrame(handle) {
    const h = Number(handle);
    rafCallbacks.delete(h);
    if (rafCurrent !== null) rafCurrent.delete(h);
    if (rafCallbacks.size === 0 && rafToken !== 0) {
      choreographer.removeFrameCallback(rafToken);
      rafToken = 0;
    }
  });

  // ---------- 5. application.animatorDurationScale ----------

  const durationScaleDesc = Object.getOwnPropertyDescriptor(Animator, '_durationScale');
  delete Animator._durationScale;
  Object.defineProperty(Application.prototype, 'animatorDurationScale', {
    get: () => (durationScaleDesc && durationScaleDesc.get ? durationScaleDesc.get.call(Animator) : 1),
    enumerable: true,
    configurable: true,
  });

  // ---------- 6. WindowInsetsAnimation & Activity.softInputAdjust ----------

  const kInsetsToken = Symbol('windowInsetsAnimation');
  let updateInsetsAnim = null;
  let setInsetsAnimBounds = null;

  class WindowInsetsAnimation {
    #typeMask; #durationMillis; #lowerBound = null; #upperBound = null;
    #fraction = 0; #interpolatedFraction = 0; #alpha = 1;
    constructor(token, raw) {
      if (token !== kInsetsToken) {
        throw new TypeError('Illegal constructor: WindowInsetsAnimation is created by the system, not by new');
      }
      this.#typeMask = raw.typeMask;
      this.#durationMillis = raw.durationMillis;
      updateInsetsAnim(this, raw);
    }
    get typeMask() { return this.#typeMask; }
    get durationMillis() { return this.#durationMillis; }
    get lowerBound() { return this.#lowerBound; }
    get upperBound() { return this.#upperBound; }
    get fraction() { return this.#fraction; }
    get interpolatedFraction() { return this.#interpolatedFraction; }
    get alpha() { return this.#alpha; }
    static {
      setInsetsAnimBounds = (anim, raw) => {
        if (anim.#lowerBound !== null) return;
        anim.#lowerBound = Insets.of(raw.lowerBound[0], raw.lowerBound[1], raw.lowerBound[2], raw.lowerBound[3]);
        anim.#upperBound = Insets.of(raw.upperBound[0], raw.upperBound[1], raw.upperBound[2], raw.upperBound[3]);
      };
      updateInsetsAnim = (anim, raw) => {
        anim.#fraction = raw.fraction;
        anim.#interpolatedFraction = raw.interpolatedFraction;
        anim.#alpha = raw.alpha;
      };
    }
  }
  define(globalThis, 'WindowInsetsAnimation', WindowInsetsAnimation);

  const WindowInsetsAnimationEvent = defineEventClass('WindowInsetsAnimationEvent', Event, {
    animation: ['WindowInsetsAnimation?', null],
  });
  const WindowInsetsAnimationProgressEvent = defineEventClass('WindowInsetsAnimationProgressEvent', Event, {
    windowInsets: ['WindowInsets?', null],
    animations: [(v, what) => {
      if (v === null || typeof v !== 'object' || typeof v[Symbol.iterator] !== 'function') {
        throw new TypeError(what + ' must be an array, got ' + describeValue(v));
      }
      const list = Array.from(v);
      for (let i = 0; i < list.length; i++) {
        if (!(list[i] instanceof WindowInsetsAnimation)) {
          throw new TypeError(what + '[' + i + '] must be a WindowInsetsAnimation, got ' + describeValue(list[i]));
        }
      }
      return Object.freeze(list);
    }, () => Object.freeze([])],
  });

  const ap = Activity.prototype;
  const rawSoftAdjust = ap._softInputAdjust;
  const rawSetSoftAdjust = ap._setSoftInputAdjust;
  const rawConsumeProgressInsets = ap._consumeProgressInsets;
  const rawSetInsetsAnimCallback = ap._setInsetsAnimCallback;
  delete ap._softInputAdjust;
  delete ap._setSoftInputAdjust;
  delete ap._consumeProgressInsets;
  delete ap._setInsetsAnimCallback;

  const INSET_ANIM_PREPARE = 'windowinsetsanimationprepare';
  const INSET_ANIM_START = 'windowinsetsanimationstart';
  const INSET_ANIM_PROGRESS = 'windowinsetsanimationprogress';
  const INSET_ANIM_END = 'windowinsetsanimationend';
  const INSET_ANIM_TYPES = new Set([INSET_ANIM_PREPARE, INSET_ANIM_START, INSET_ANIM_PROGRESS, INSET_ANIM_END]);

  const insetRecords = new WeakMap();

  function relayInsetsAnimation(d) {
    const rec = insetRecords.get(this);
    if (rec === undefined || !d) return;
    if (d.phase === 'prepare') {
      const animation = new WindowInsetsAnimation(kInsetsToken, d.animation);
      rec.running.set(d.animation.id, animation);
      dispatchEventOn(this, new WindowInsetsAnimationEvent(INSET_ANIM_PREPARE, { animation }));
    } else if (d.phase === 'start') {
      let animation = rec.running.get(d.animation.id);
      if (animation === undefined) {
        animation = new WindowInsetsAnimation(kInsetsToken, d.animation);
        rec.running.set(d.animation.id, animation);
      }
      setInsetsAnimBounds(animation, d.animation);
      updateInsetsAnim(animation, d.animation);
      dispatchEventOn(this, new WindowInsetsAnimationEvent(INSET_ANIM_START, { animation }));
    } else if (d.phase === 'progress') {
      const windowInsets = rawConsumeProgressInsets.call(this);
      const animations = [];
      for (const raw of d.animations) {
        const animation = rec.running.get(raw.id);
        if (animation === undefined) continue;
        updateInsetsAnim(animation, raw);
        animations.push(animation);
      }
      dispatchEventOn(this, new WindowInsetsAnimationProgressEvent(INSET_ANIM_PROGRESS, {
        windowInsets,
        animations,
      }));
    } else if (d.phase === 'end') {
      const animation = rec.running.get(d.animation.id);
      if (animation === undefined) return;
      rec.running.delete(d.animation.id);
      updateInsetsAnim(animation, d.animation);
      dispatchEventOn(this, new WindowInsetsAnimationEvent(INSET_ANIM_END, { animation }));
    }
  }

  const addListenerDesc = Object.getOwnPropertyDescriptor(ap, 'addEventListener');
  const removeListenerDesc = Object.getOwnPropertyDescriptor(ap, 'removeEventListener');
  const origAddListener = addListenerDesc && addListenerDesc.value;
  const origRemoveListener = removeListenerDesc && removeListenerDesc.value;

  define(ap, 'addEventListener', function addEventListener(type, cb, opts) {
    const res = origAddListener ? origAddListener.call(this, type, cb, opts) : addEventListenerOn(this, type, cb, opts);
    if (INSET_ANIM_TYPES.has(type) && !isActivityDestroyed(this)) {
      let rec = insetRecords.get(this);
      if (rec === undefined) {
        rec = { counts: new Map(), running: new Map(), active: false };
        insetRecords.set(this, rec);
      }
      if (!rec.active) {
        rec.active = true;
        const self = this;
        rawSetInsetsAnimCallback.call(self, (d) => relayInsetsAnimation.call(self, d));
      }
      rec.counts.set(type, (rec.counts.get(type) || 0) + 1);
    }
    return res;
  });

  define(ap, 'removeEventListener', function removeEventListener(type, cb) {
    const res = origRemoveListener ? origRemoveListener.call(this, type, cb) : removeEventListenerOn(this, type, cb);
    if (INSET_ANIM_TYPES.has(type)) {
      const rec = insetRecords.get(this);
      if (rec !== undefined) {
        const next = Math.max(0, (rec.counts.get(type) || 0) - 1);
        if (next === 0) rec.counts.delete(type);
        else rec.counts.set(type, next);
        if (rec.counts.size === 0 && rec.active) {
          rec.active = false;
          rec.running.clear();
          if (!isActivityDestroyed(this)) {
            rawSetInsetsAnimCallback.call(this, null);
          }
        }
      }
    }
    return res;
  });

  const lastAdjust = new WeakMap();
  addEventListenerOn(application, 'activitydestroy', (e) => {
    try { lastAdjust.set(e.activity, rawSoftAdjust.call(e.activity)); } catch {}
  });

  const ADJUST_MODES = new Set(['unspecified', 'resize', 'pan', 'nothing']);
  const ADJUST_LIST = Array.from(ADJUST_MODES).join(' / ');

  Object.defineProperty(ap, 'softInputAdjust', {
    get() {
      const kept = lastAdjust.get(this);
      return kept !== undefined ? kept : rawSoftAdjust.call(this);
    },
    set(v) {
      const name = String(v);
      if (!ADJUST_MODES.has(name)) {
        console.warn('[Nacre] softInputAdjust has no value ' + JSON.stringify(name) +
                     '; expected one of: ' + ADJUST_LIST + ', ignored');
        return;
      }
      if (lastAdjust.has(this)) lastAdjust.set(this, name);
      else rawSetSoftAdjust.call(this, name);
    },
    enumerable: true,
    configurable: true,
  });
})
