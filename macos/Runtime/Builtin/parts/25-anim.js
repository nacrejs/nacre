// Wraps callback-taking CATransaction / NSAnimationContext APIs and provides requestAnimationFrame (macOS).
(function (ctx) {
  'use strict';

  const { define, registerBlock } = ctx;
  const CATransaction = globalThis.CATransaction;
  const NSAnimationContext = globalThis.NSAnimationContext;
  const NSRunLoop = globalThis.NSRunLoop;
  const NSScreen = globalThis.NSScreen;

  if (typeof CATransaction === 'function') {
    const nativeSetCompletion = CATransaction.setCompletionBlock;
    CATransaction.setCompletionBlock = function setCompletionBlock(block) {
      if (block == null) {
        nativeSetCompletion.call(CATransaction, 0);
        return;
      }
      if (typeof block !== 'function') {
        throw new TypeError('CATransaction.setCompletionBlock requires a function or null');
      }
      const id = registerBlock(block, true);
      nativeSetCompletion.call(CATransaction, id);
    };
  }

  if (typeof NSAnimationContext === 'function') {
    const nativeRunGroup = NSAnimationContext.runAnimationGroup;
    NSAnimationContext.runAnimationGroup = function runAnimationGroup(changes) {
      if (typeof changes !== 'function') {
        throw new TypeError('NSAnimationContext.runAnimationGroup requires a function');
      }
      return new Promise((resolve, reject) => {
        let hasErr = false;
        let thrown;
        const changesId = registerBlock(() => {
          try {
            changes(NSAnimationContext.currentContext);
          } catch (err) {
            hasErr = true;
            thrown = err;
          }
        }, true);
        const doneId = registerBlock(() => {
          if (hasErr) reject(thrown);
          else resolve(undefined);
        }, true);
        nativeRunGroup.call(NSAnimationContext, changesId, doneId);
      });
    };
  }

  // ---- Web standard requestAnimationFrame / cancelAnimationFrame driven by CADisplayLink ----
  let nextRafId = 1;
  const rafQueue = new Map();
  let displayLink = null;
  let fallbackTimer = null;

  function stopPump() {
    if (displayLink !== null) displayLink.isPaused = true;
    if (fallbackTimer !== null) {
      clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
  }

  function flushAnimationFrame() {
    if (rafQueue.size === 0) {
      stopPump();
      return;
    }
    // Snapshot only the IDs queued before this frame starts; entries deleted via
    // cancelAnimationFrame mid-frame are skipped, and callbacks queued during
    // execution remain in rafQueue for the next frame.
    const frameIds = Array.from(rafQueue.keys());
    const now = performance.now();
    for (const id of frameIds) {
      const fn = rafQueue.get(id);
      if (fn === undefined) continue;
      rafQueue.delete(id);
      try { fn(now); } catch (err) { queueMicrotask(() => { throw err; }); }
    }
    if (rafQueue.size === 0) {
      stopPump();
    } else {
      ensurePump();
    }
  }

  function ensurePump() {
    if (rafQueue.size === 0) return;
    if (displayLink === null && typeof NSScreen === 'function' && NSScreen.mainScreen) {
      try {
        const link = NSScreen.mainScreen.displayLink();
        link.addEventListener('tick', flushAnimationFrame);
        link.addToRunLoop(NSRunLoop.mainRunLoop, { forMode: 'common' });
        displayLink = link;
      } catch {
        displayLink = null;
      }
    }
    if (displayLink !== null) {
      displayLink.isPaused = false;
      return;
    }
    if (fallbackTimer === null) {
      fallbackTimer = setTimeout(() => {
        fallbackTimer = null;
        flushAnimationFrame();
      }, 16);
    }
  }

  function requestAnimationFrame(callback) {
    if (typeof callback !== 'function') {
      throw new TypeError('requestAnimationFrame requires a callback function');
    }
    const id = nextRafId++;
    rafQueue.set(id, callback);
    ensurePump();
    return id;
  }

  function cancelAnimationFrame(handle) {
    rafQueue.delete(handle);
    if (rafQueue.size === 0) stopPump();
  }

  define(globalThis, 'requestAnimationFrame', requestAnimationFrame);
  define(globalThis, 'cancelAnimationFrame', cancelAnimationFrame);
});
