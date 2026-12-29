import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import vm from 'node:vm';

const PART_PATH = path.resolve('macos/Runtime/Builtin/parts/25-anim.js');

function loadAnimHarness({ useDisplayLink }) {
  let tickListener = null;
  let linkCreated = 0;
  let nextTimerId = 1;
  const timers = new Map();
  const clearedTimers = [];
  const microtasks = [];
  let nowValue = 100;

  const displayLink = {
    isPaused: true,
    addEventListener(type, fn) {
      if (type === 'tick') tickListener = fn;
    },
    addToRunLoop() {},
  };

  class FakeNSScreen {}
  FakeNSScreen.mainScreen = useDisplayLink
    ? {
        displayLink() {
          linkCreated++;
          return displayLink;
        },
      }
    : null;

  class FakeNSRunLoop {}
  FakeNSRunLoop.mainRunLoop = {};

  const sandbox = {
    CATransaction: undefined,
    NSAnimationContext: undefined,
    NSRunLoop: FakeNSRunLoop,
    NSScreen: FakeNSScreen,
    performance: { now: () => nowValue },
    setTimeout(fn) {
      const id = nextTimerId++;
      timers.set(id, fn);
      return id;
    },
    clearTimeout(id) {
      clearedTimers.push(id);
      timers.delete(id);
    },
    queueMicrotask(fn) {
      microtasks.push(fn);
    },
    Map,
    Array,
    TypeError,
    Object,
  };
  vm.createContext(sandbox);

  const globals = {};
  const ctx = {
    define(_target, name, value) {
      globals[name] = value;
      sandbox[name] = value;
    },
    registerBlock: () => 0,
  };

  const src = fs.readFileSync(PART_PATH, 'utf8');
  const init = vm.runInContext(src, sandbox, { filename: PART_PATH });
  init(ctx);

  function pumpOneFrame(ts = nowValue + 16) {
    nowValue = ts;
    if (useDisplayLink) {
      assert.ok(tickListener, 'displayLink tick listener should exist');
      tickListener();
    } else {
      const next = timers.entries().next();
      assert.equal(next.done, false, 'fallback timer should be scheduled');
      const [id, fn] = next.value;
      timers.delete(id);
      fn();
    }
  }

  return {
    requestAnimationFrame: globals.requestAnimationFrame,
    cancelAnimationFrame: globals.cancelAnimationFrame,
    pumpOneFrame,
    displayLink,
    timers,
    clearedTimers,
    microtasks,
    get linkCreated() { return linkCreated; },
  };
}

for (const useDisplayLink of [true, false]) {
  const mode = useDisplayLink ? 'CADisplayLink' : 'fallbackTimer';

  test(`${mode}: canceling a later callback from an earlier callback skips it in the same frame`, () => {
    const h = loadAnimHarness({ useDisplayLink });
    const order = [];
    let idB = 0;

    h.requestAnimationFrame(() => {
      order.push('A');
      h.cancelAnimationFrame(idB);
    });
    idB = h.requestAnimationFrame(() => {
      order.push('B');
    });
    h.requestAnimationFrame(() => {
      order.push('C');
    });

    h.pumpOneFrame();
    assert.deepEqual(order, ['A', 'C']);
    if (useDisplayLink) {
      assert.equal(h.displayLink.isPaused, true);
    } else {
      assert.equal(h.timers.size, 0);
    }
  });

  test(`${mode}: callback registered during a frame runs on the next frame, not the current one`, () => {
    const h = loadAnimHarness({ useDisplayLink });
    const order = [];

    h.requestAnimationFrame((ts) => {
      order.push(`A@${ts}`);
      h.requestAnimationFrame((ts2) => {
        order.push(`D@${ts2}`);
      });
    });
    h.requestAnimationFrame((ts) => {
      order.push(`B@${ts}`);
    });

    h.pumpOneFrame(200);
    assert.deepEqual(order, ['A@200', 'B@200']);
    if (useDisplayLink) {
      assert.equal(h.displayLink.isPaused, false);
    } else {
      assert.equal(h.timers.size, 1);
    }

    h.pumpOneFrame(216);
    assert.deepEqual(order, ['A@200', 'B@200', 'D@216']);
    if (useDisplayLink) {
      assert.equal(h.displayLink.isPaused, true);
    } else {
      assert.equal(h.timers.size, 0);
    }
  });

  test(`${mode}: callback exception still lets subsequent callbacks run and stops pump if empty`, () => {
    const h = loadAnimHarness({ useDisplayLink });
    const order = [];

    h.requestAnimationFrame(() => {
      order.push('A');
      throw new Error('boom');
    });
    h.requestAnimationFrame(() => {
      order.push('B');
    });

    h.pumpOneFrame(300);
    assert.deepEqual(order, ['A', 'B']);
    assert.equal(h.microtasks.length, 1);
    assert.throws(() => h.microtasks[0](), /boom/);
  });
}
