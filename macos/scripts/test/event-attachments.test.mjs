import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import vm from 'node:vm';

const PART_PATH = path.resolve('macos/Runtime/Builtin/parts/04-object-events.js');
const DRAGGING_MM = path.resolve('macos/Runtime/Bridge/NacreDraggingBridge.mm');
const DRAGGING_JS = path.resolve('macos/Runtime/Builtin/parts/29-dragging.js');
const WEB_MM = path.resolve('macos/Runtime/Bridge/NacreWebView.mm');
const WEB_JS = path.resolve('macos/Runtime/Builtin/parts/26-web.js');

function loadObjectEventsHarness() {
  let sink = null;
  const dispatched = [];
  const takenFields = [];
  const attachments = new Map();

  class FakeEvent {
    constructor(type, init = {}) {
      this.type = type;
      this.init = init;
      this.defaultPrevented = false;
    }
  }
  class FakeDraggingEvent extends FakeEvent {}
  class FakeScriptMessageEvent extends FakeEvent {}
  class FakeEventTarget {}
  class FakeNSObject extends FakeEventTarget {
    static __takeEventAttachment(field) {
      takenFields.push(field);
      return attachments.has(field) ? attachments.get(field) : null;
    }
  }

  const sandbox = {
    NSObject: FakeNSObject,
    Map,
    Set,
    WeakMap,
    Array,
    Object,
    TypeError,
    Reflect,
    console,
  };
  vm.createContext(sandbox);

  const ctx = {
    Event: FakeEvent,
    EventTarget: FakeEventTarget,
    kHandle: Symbol('handle'),
    nativeClasses: {},
    nativeClassNames: new WeakMap(),
    eventClasses: new Map([
      ['NSDraggingEvent', FakeDraggingEvent],
      ['WKScriptMessageEvent', FakeScriptMessageEvent],
    ]),
    toPoint(v) {
      return { kind: 'CGPoint', x: v.x, y: v.y };
    },
    dispatchEventOn(target, event) {
      dispatched.push({ target, event });
    },
    disown() {},
    native: {
      setObjectEventSink(fn) { sink = fn; },
      setWrapperFactory() {},
    },
  };

  const src = fs.readFileSync(PART_PATH, 'utf8');
  const init = vm.runInContext(src, sandbox, { filename: PART_PATH });
  init(ctx);

  return {
    FakeNSObject,
    FakeDraggingEvent,
    FakeScriptMessageEvent,
    attachments,
    dispatched,
    takenFields,
    emit(wrapper, type, payload, eventClass) {
      return sink(wrapper, type, payload, false, false, null, eventClass);
    },
  };
}

test('04-object-events consumes and deletes NSObject.__takeEventAttachment and resolves attachments', () => {
  const {
    FakeNSObject,
    FakeDraggingEvent,
    FakeScriptMessageEvent,
    attachments,
    dispatched,
    takenFields,
    emit,
  } = loadObjectEventsHarness();

  assert.equal('__takeEventAttachment' in FakeNSObject, false);

  const pasteboard = { nativeKind: 'NSPasteboard' };
  attachments.set('draggingPasteboard', pasteboard);
  const viewWrapper = { constructor: { name: 'NSView' } };

  emit(
    viewWrapper,
    'draggingentered',
    {
      draggingLocation: { x: 10, y: 20 },
      draggingSequenceNumber: 7,
      __nacreAttachments: ['draggingPasteboard'],
    },
    'NSDraggingEvent',
  );

  assert.deepEqual(takenFields, ['draggingPasteboard']);
  assert.equal(dispatched.length, 1);
  const dragEvent = dispatched[0].event;
  assert.ok(dragEvent instanceof FakeDraggingEvent);
  assert.equal('__nacreAttachments' in dragEvent.init, false);
  assert.equal(dragEvent.init.draggingPasteboard, pasteboard);
  assert.deepEqual(dragEvent.init.draggingLocation, { kind: 'CGPoint', x: 10, y: 20 });

  // Missing / nil attachment resolves to null without leaking metadata.
  attachments.clear();
  attachments.set('webView', null);
  const uccWrapper = { constructor: { name: 'WKUserContentController' } };
  emit(
    uccWrapper,
    'scriptmessage',
    {
      name: 'bridge',
      body: { ok: true },
      isMainFrame: true,
      __nacreAttachments: ['webView'],
    },
    'WKScriptMessageEvent',
  );
  assert.deepEqual(takenFields, ['draggingPasteboard', 'webView']);
  const msgEvent = dispatched[1].event;
  assert.ok(msgEvent instanceof FakeScriptMessageEvent);
  assert.equal('__nacreAttachments' in msgEvent.init, false);
  assert.equal(msgEvent.init.webView, null);

  // Regular events without attachments never cross the bridge.
  emit(viewWrapper, 'click', { detail: 1 }, null);
  assert.deepEqual(takenFields, ['draggingPasteboard', 'webView']);
});

test('Parcels caches and __take* token workarounds are removed from dragging and web bridges', () => {
  const dragMm = fs.readFileSync(DRAGGING_MM, 'utf8');
  const webMm = fs.readFileSync(WEB_MM, 'utf8');
  const webJs = fs.readFileSync(WEB_JS, 'utf8');

  assert.doesNotMatch(dragMm, /DraggingPasteboardParcels|__takeDraggingPasteboard/);
  assert.doesNotMatch(webMm, /ScriptWebViewParcels|__takeScriptWebView|@scriptmessage/);
  assert.doesNotMatch(webJs, /__takeScriptWebView|@scriptmessage/);
  assert.equal(fs.existsSync(DRAGGING_JS), false);
});
