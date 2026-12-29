import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import vm from 'node:vm';

const PART_PATH = path.resolve('macos/Runtime/Builtin/parts/22-event-monitor.js');

function loadEventMonitorHarness() {
  const internalEventHandlers = new Map();
  let nextTokenId = 1;
  const removedTokens = [];
  const syncResults = [];

  class FakeNSEvent {
    constructor(label) {
      this.label = label;
    }
    static __syncReturn(value) {
      syncResults.push(value);
    }
    static addLocalMonitorForEventsMatchingMask(_mask, id) {
      return { tokenId: nextTokenId++, monitorId: id };
    }
    static removeMonitor(token) {
      removedTokens.push(token);
    }
  }

  const sandbox = {
    NSEvent: FakeNSEvent,
    Map,
    WeakMap,
    TypeError,
    Object,
  };
  vm.createContext(sandbox);

  const ctx = {
    internalEventHandlers,
    syncReturn(value) {
      syncResults.push(value);
    },
  };

  const src = fs.readFileSync(PART_PATH, 'utf8');
  const init = vm.runInContext(src, sandbox, { filename: PART_PATH });
  init(ctx);

  return {
    FakeNSEvent,
    dispatchMonitor(eventWrapper, payload) {
      const fn = internalEventHandlers.get('@localmonitor');
      assert.ok(fn, '@localmonitor handler should be registered');
      return fn(eventWrapper, payload);
    },
    syncResults,
    removedTokens,
  };
}

test('NSEvent local monitor passes undefined, null, and replacement NSEvent through syncReturn', () => {
  const { FakeNSEvent, dispatchMonitor, syncResults, removedTokens } = loadEventMonitorHarness();
  const original = new FakeNSEvent('orig');
  const replacement = new FakeNSEvent('replacement');
  let nextReturn = undefined;

  const token = FakeNSEvent.addLocalMonitorForEventsMatchingMask(['keyDown'], {
    handler(ev) {
      assert.equal(ev, original);
      return nextReturn;
    },
  });
  const payload = { id: token.monitorId };

  nextReturn = undefined;
  dispatchMonitor(original, payload);
  assert.equal(syncResults.length, 1);
  assert.equal(syncResults[0], undefined);

  nextReturn = null;
  dispatchMonitor(original, payload);
  assert.equal(syncResults.length, 2);
  assert.equal(syncResults[1], null);

  nextReturn = replacement;
  dispatchMonitor(original, payload);
  assert.equal(syncResults.length, 3);
  assert.equal(syncResults[2], replacement);

  nextReturn = { invalid: true };
  assert.throws(() => dispatchMonitor(original, payload), TypeError);
  assert.equal(syncResults.length, 3);

  FakeNSEvent.removeMonitor(token);
  assert.deepEqual(removedTokens, [token]);
  // After removal, invoking the monitor ID is a clean no-op passthrough
  dispatchMonitor(original, payload);
  assert.equal(syncResults.length, 4);
  assert.equal(syncResults[3], undefined);
});
