// Tests for BiometricManager.authenticate() AbortSignal handling (option getter aborts and
// pre-token aborts during synchronous native start).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const PART_PATH = path.join(ROOT, 'android', 'runtime', 'src', 'main', 'builtin', 'parts', '24-biometric.js');

function loadBiometricHarness({ onStart } = {}) {
  let nextToken = 1;
  const startCalls = [];
  const cancelCalls = [];

  class FakeBiometricManager {}
  FakeBiometricManager.prototype._startAuthentication = function (activity, optionsJson, callback) {
    const token = nextToken++;
    startCalls.push({ activity, optionsJson, callback, token });
    if (onStart) {
      const override = onStart({ activity, optionsJson, callback, token });
      if (typeof override === 'number') return override;
    }
    return token;
  };
  FakeBiometricManager.prototype.cancelAuthentication = function (token) {
    cancelCalls.push(token);
  };

  class FakeDOMException extends Error {
    constructor(message, name) {
      super(message);
      this.name = name || 'Error';
    }
  }

  class FakeEvent {
    constructor(type) {
      this.type = String(type);
    }
  }

  const sandbox = {
    DOMException: FakeDOMException,
    Event: FakeEvent,
    AbortSignal,
    AbortController,
    BiometricManager: FakeBiometricManager,
    Object,
    JSON,
    Promise,
    TypeError,
    Error,
  };
  vm.createContext(sandbox);

  const ctx = {
    DOMException: FakeDOMException,
    Event: FakeEvent,
    addEventListenerOn(target, type, cb, opts) {
      target.addEventListener(type, cb, opts);
    },
    removeEventListenerOn(target, type, cb) {
      target.removeEventListener(type, cb);
    },
    define(target, prop, value) {
      Object.defineProperty(target, prop, { value, writable: true, configurable: true, enumerable: false });
      return value;
    },
    defineEventClass(name, base, fields) {
      sandbox[name] = class extends base {
        constructor(type, init = {}) {
          super(type);
          for (const [k, [, def]] of Object.entries(fields)) {
            this[k] = k in init ? init[k] : def;
          }
        }
      };
    },
  };

  const fn = vm.runInContext(fs.readFileSync(PART_PATH, 'utf8'), sandbox, { filename: '24-biometric.js' });
  fn(ctx);

  return {
    bm: new FakeBiometricManager(),
    DOMException: FakeDOMException,
    startCalls,
    cancelCalls,
  };
}

test('aborts triggered in options.title getter reject with AbortError and never start native auth', async () => {
  const { bm, DOMException, startCalls, cancelCalls } = loadBiometricHarness();
  const controller = new AbortController();
  const options = {
    negativeButtonText: 'Cancel',
    get title() {
      controller.abort();
      return 'Verify';
    },
  };

  let caught = null;
  try {
    await bm.authenticate(options, controller.signal);
  } catch (err) {
    caught = err;
  }

  assert.ok(caught instanceof DOMException, 'rejects with DOMException');
  assert.equal(caught.name, 'AbortError');
  assert.equal(caught.code, 'canceled');
  assert.equal(startCalls.length, 0, 'native _startAuthentication must not run');
  assert.equal(cancelCalls.length, 0);
});

test('aborts triggered during JSON serialization (toJSON) reject with AbortError and never start native auth', async () => {
  const { bm, DOMException, startCalls } = loadBiometricHarness();
  const controller = new AbortController();
  const options = {
    title: 'Verify',
    negativeButtonText: 'Cancel',
    signal: controller.signal,
    allowedAuthenticators: [
      {
        toJSON() {
          controller.abort();
          return 'biometricWeak';
        },
      },
    ],
  };

  let caught = null;
  try {
    await bm.authenticate(options);
  } catch (err) {
    caught = err;
  }

  assert.ok(caught instanceof DOMException);
  assert.equal(caught.name, 'AbortError');
  assert.equal(startCalls.length, 0, 'native _startAuthentication must not run');
});

test('aborts occurring synchronously before native start returns token cancel token and settle as AbortError', async () => {
  const controller = new AbortController();
  const { bm, DOMException, startCalls, cancelCalls } = loadBiometricHarness({
    onStart({ callback, token }) {
      controller.abort();
      // Even if a synchronous race later tries to deliver a non-error result, AbortError must win.
      queueMicrotask(() => callback({ authenticationType: 'biometric' }));
      return token;
    },
  });

  let caught = null;
  try {
    await bm.authenticate({ title: 'Verify', negativeButtonText: 'Cancel' }, controller.signal);
  } catch (err) {
    caught = err;
  }

  assert.equal(startCalls.length, 1);
  assert.deepEqual(cancelCalls, [startCalls[0].token]);
  assert.ok(caught instanceof DOMException);
  assert.equal(caught.name, 'AbortError');
  assert.equal(caught.code, 'canceled');
});
