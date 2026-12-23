// Thin JS wrapper for UIViewPropertyAnimator callback blocks, CGVector struct, and
// UIViewAnimatingEvent. Native classes are registered in NacreAnimGen.mm / NacreAnimBridge.mm.
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    Event,
    callWithBlock,
    define,
    defineEventClass,
    defineStructFields,
    describeValue,
    disown,
    extendNativePrototype,
    has,
    internalEventHandlers,
    ownOne,
    registerBlock,
    releaseBlock,
    toNumber,
  } = ctx;

  const num = (v) => (v === undefined ? 0 : toNumber(v, 'a struct field'));
  define(globalThis, 'CGVector', class CGVector {
    constructor(dx, dy) {
      defineStructFields(this, [['dx', num(dx)], ['dy', num(dy)]]);
    }
    toString() { return 'CGVector(' + this.dx + ', ' + this.dy + ')'; }
  });

  const ANIMATING_POSITIONS = ['start', 'end', 'current'];
  defineEventClass('UIViewAnimatingEvent', Event, {
    position: ['string', 'end'],
  }, {
    check(init) {
      if (!has(init, 'position')) {
        throw new TypeError('UIViewAnimatingEvent: position is required');
      }
      if (!ANIMATING_POSITIONS.includes(init.position)) {
        throw new TypeError(
          'UIViewAnimatingEvent: position must be one of: ' + ANIMATING_POSITIONS.join(', '));
      }
    },
  });

  const NativeAnimator = globalThis.UIViewPropertyAnimator;
  const nativeAddAnimations = NativeAnimator.prototype.addAnimations;
  const nativeStart = NativeAnimator.prototype.startAnimation;
  const nativeStartAfterDelay = NativeAnimator.prototype.startAnimationAfterDelay;
  const nativePause = NativeAnimator.prototype.pauseAnimation;
  const nativeStop = NativeAnimator.prototype.stopAnimation;
  const nativeContinue = NativeAnimator.prototype.continueAnimationWithTimingParameters;
  const nativeFractionDesc =
    Object.getOwnPropertyDescriptor(NativeAnimator.prototype, 'fractionComplete');
  const nativeRunningFactory = NativeAnimator.runningPropertyAnimatorWithDuration;

  const animationsOf = new WeakMap();
  let nextNumber = 1;

  function fileAnimation(animator, fn) {
    let map = animationsOf.get(animator);
    if (map === undefined) { map = new Map(); animationsOf.set(animator, map); }
    const number = nextNumber++;
    map.set(number, fn);
    return number;
  }

  let pendingAnimationError = null;
  internalEventHandlers.set('@animate', (animator, payload) => {
    const map = animationsOf.get(animator);
    const number = payload !== null && typeof payload === 'object' ? payload.tag : undefined;
    const fn = map === undefined || typeof number !== 'number' ? undefined : map.get(number);
    if (fn === undefined) return;
    map.delete(number);
    try {
      fn();
    } catch (e) {
      pendingAnimationError = e;
    }
  });

  function syncActive(animator) {
    if (animator.state !== 'inactive') ownOne(ProxiedAnimator, 'active', animator);
    else disown(ProxiedAnimator, 'active', animator);
  }

  internalEventHandlers.set('@finished', (animator) => {
    syncActive(animator);
  });

  function activating(animator, call) {
    let result;
    const prevError = pendingAnimationError;
    pendingAnimationError = null;
    try {
      result = call();
      if (pendingAnimationError !== null) {
        const thrown = pendingAnimationError;
        pendingAnimationError = null;
        throw thrown;
      }
    } finally {
      if (pendingAnimationError === null) pendingAnimationError = prevError;
      syncActive(animator);
    }
    return result;
  }

  function seconds(value, what) {
    const n = toNumber(value, what);
    if (n < 0) throw new RangeError(what + ' must not be negative, got ' + n);
    return n;
  }

  extendNativePrototype(NativeAnimator, class {
    get fractionComplete() { return nativeFractionDesc.get.call(this); }
    set fractionComplete(value) {
      const fraction = toNumber(value, 'fractionComplete');
      activating(this, () => nativeFractionDesc.set.call(this, fraction));
    }
    startAnimation(options) {
      activating(this, () => (
        options === undefined ? nativeStart.call(this) : nativeStart.call(this, options)));
    }
    startAnimationAfterDelay(delay) {
      const time = seconds(delay, 'delay');
      activating(this, () => nativeStartAfterDelay.call(this, time));
    }
    pauseAnimation() {
      activating(this, () => nativePause.call(this));
    }
    stopAnimation(withoutFinishing) {
      activating(this, () => nativeStop.call(this, withoutFinishing));
    }
    addAnimations(animation, options) {
      if (typeof animation !== 'function') {
        throw new TypeError('addAnimations: animation must be a function, got ' +
                            describeValue(animation));
      }
      const o = options == null ? {} : options;
      const callOpts = { tag: fileAnimation(this, animation) };
      if (has(o, 'delayFactor')) {
        const factor = toNumber(o.delayFactor, 'delayFactor');
        if (factor < 0 || factor > 1) {
          throw new RangeError('delayFactor must be between 0 and 1, got ' + factor);
        }
        callOpts.delayFactor = factor;
      }
      activating(this, () => nativeAddAnimations.call(this, callOpts));
    }
    continueAnimationWithTimingParameters(parameters, options) {
      activating(this, () => nativeContinue.call(this, parameters, options));
    }
  });

  const ProxiedAnimator = new Proxy(NativeAnimator, {
    construct(target, args, newTarget) {
      const [duration, options] = args;
      const o = options == null ? {} : options;
      if (has(o, 'animations') && typeof o.animations !== 'function') {
        throw new TypeError('UIViewPropertyAnimator: animations must be a function');
      }
      const made = Reflect.construct(target, options === undefined ? [duration] : [duration, o], newTarget);
      if (has(o, 'animations')) {
        nativeAddAnimations.call(made, { tag: fileAnimation(made, o.animations) });
      }
      return made;
    },
    get(target, prop, receiver) {
      if (prop === 'runningPropertyAnimatorWithDuration') {
        return function runningPropertyAnimatorWithDuration(duration, options) {
          const time = seconds(duration, 'duration');
          const o = options == null ? {} : options;
          if (typeof o.animations !== 'function') {
            throw new TypeError(
              'UIViewPropertyAnimator.runningPropertyAnimatorWithDuration: animations must be a ' +
              'function');
          }
          const delay = has(o, 'delay') ? seconds(o.delay, 'delay') : 0;
          const callOpts = { animations: 0, delay };
          if (has(o, 'options')) callOpts.options = o.options;
          if (has(o, 'completion')) {
            if (typeof o.completion !== 'function') {
              throw new TypeError(
                'UIViewPropertyAnimator.runningPropertyAnimatorWithDuration: completion must ' +
                'be a function');
            }
            callOpts.completion = registerBlock(o.completion, true);
          }
          let made = null;
          let registered = false;
          try {
            callWithBlock(o.animations, (block) => {
              callOpts.animations = block;
              made = nativeRunningFactory.call(target, time, callOpts);
              if (made !== null) {
                registered = true;
                ownOne(ProxiedAnimator, 'active', made);
              }
            });
          } finally {
            if (!registered && callOpts.completion !== undefined) {
              releaseBlock(callOpts.completion);
            }
          }
          return made;
        };
      }
      return Reflect.get(target, prop, receiver);
    },
  });
  define(globalThis, 'UIViewPropertyAnimator', ProxiedAnimator);
})
