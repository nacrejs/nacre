import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import vm from 'node:vm';

const PART_PATH = path.resolve('macos/Runtime/Builtin/parts/21-application.js');

test('application pins NSApplication.sharedApplication and NSStatusBar.systemStatusBar for GC', async () => {
  assert.equal(typeof globalThis.gc, 'function', 'test must run with --expose-gc');

  let sharedInstance = null;
  let statusBarInstance = null;
  const ownTable = new WeakMap();

  class EventTarget {}
  class Event {
    constructor(type, init = {}) {
      this.type = type;
      Object.assign(this, init);
    }
  }

  const sandbox = {
    EventTarget,
    Event,
    Object,
    Array,
    JSON,
    String,
    Boolean,
    FileSystem: {
      __default: undefined,
    },
    NSApplication: {
      get sharedApplication() {
        return sharedInstance;
      },
    },
    NSStatusBar: {
      get systemStatusBar() {
        return statusBarInstance;
      },
    },
    setTimeout,
  };
  Object.defineProperty(sandbox.FileSystem, '__default', {
    configurable: true,
    enumerable: true,
    get() {
      return { root: 'fs' };
    },
  });
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);

  let sharedRef;
  let statusBarRef;
  (() => {
    const appObj = { kind: 'NSApplication' };
    const barObj = { kind: 'NSStatusBar' };
    sharedInstance = appObj;
    statusBarInstance = barObj;
    sharedRef = new WeakRef(appObj);
    statusBarRef = new WeakRef(barObj);

    const ctx = {
      ApplicationReopenEvent: Event,
      ErrorEvent: Event,
      Event,
      EventTarget,
      OpenURLEvent: Event,
      PromiseRejectionEvent: Event,
      dispatchEventOn() {
        return false;
      },
      internalEventHandlers: new Map(),
      own(owner, slot, child) {
        let slots = ownTable.get(owner);
        if (!slots) {
          slots = new Map();
          ownTable.set(owner, slots);
        }
        slots.set(slot, child);
        return child;
      },
      native: {
        infoJSON: () => '{}',
        environmentJSON: () => '{"isActive":true,"layoutDirection":"ltr"}',
        openURL: () => false,
        setEventSink() {},
      },
    };

    const src = fs.readFileSync(PART_PATH, 'utf8');
    const init = vm.runInContext(src, sandbox, { filename: PART_PATH });
    init(ctx);
    sandbox.application = ctx.application;
  })();

  // Drop external references; only sandbox.application (root) + weak engine table would see them.
  sharedInstance = null;
  statusBarInstance = null;

  await new Promise((r) => setTimeout(r, 0));
  globalThis.gc();
  await new Promise((r) => setTimeout(r, 0));
  globalThis.gc();

  assert.ok(sharedRef.deref(), 'application must keep NSApplication.sharedApplication reachable across GC');
  assert.ok(statusBarRef.deref(), 'application must keep NSStatusBar.systemStatusBar reachable across GC');
});
