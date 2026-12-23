import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import vm from 'node:vm';

const PARTS_DIR = path.resolve('core/builtin/parts');

/** Load the minimal core builtin subset in a fresh VM context with a controllable native bridge. */
function loadBuiltins({ fetchTransport } = {}) {
  const fetchCancelCalls = [];
  const fetchReleaseCalls = [];
  let nextBlobId = 1;
  const blobs = new Map();
  const enc = new TextEncoder();

  const state = { nextReqId: 1 };
  const native = {
    setHandleSymbol() {},
    setSubscribeSymbol() {},
    setErrorFactory() {},
    parseURL(input) {
      try {
        const u = new URL(input);
        return JSON.stringify({
          href: u.href,
          protocol: u.protocol,
          username: u.username,
          password: u.password,
          host: u.host,
          hostname: u.hostname,
          port: u.port,
          pathname: u.pathname,
          search: u.search,
          hash: u.hash,
        });
      } catch {
        return undefined;
      }
    },
    utf8Encode(str) {
      return enc.encode(str);
    },
    utf8Decode(view, _stateBytes, flags) {
      const fatal = (flags & 1) !== 0;
      const ignoreBOM = (flags & 2) !== 0;
      const bytes = view === undefined ? new Uint8Array(0) : view;
      return new TextDecoder('utf-8', { fatal, ignoreBOM }).decode(bytes);
    },
    createBlob(parts) {
      const id = nextBlobId++;
      blobs.set(id, Buffer.concat(parts.map((p) => Buffer.from(p))));
      return { id, type: '' };
    },
    fetchStart(url, optionsJson, bodyHandle) {
      const reqId = state.nextReqId++;
      return fetchTransport(reqId, url, JSON.parse(optionsJson), bodyHandle);
    },
    fetchCancel(requestId) {
      fetchCancelCalls.push(requestId);
    },
    fetchReadBody(requestId, kind) {
      return fetchTransport.readBody ? fetchTransport.readBody(requestId, kind) : Promise.resolve(null);
    },
    fetchRelease(requestId) {
      fetchReleaseCalls.push(requestId);
    },
    readObjectAsync() {
      return Promise.resolve(new ArrayBuffer(0));
    },
  };

  const EventBase = class Event {
    constructor(type, init = {}) {
      this.type = String(type);
      this.bubbles = Boolean(init.bubbles);
      this.cancelable = Boolean(init.cancelable);
      this.defaultPrevented = false;
      this.target = null;
    }
    preventDefault() {
      if (this.cancelable) this.defaultPrevented = true;
    }
  };
  const kListeners = Symbol('listeners');
  const EventTargetBase = class EventTarget {
    constructor() {
      this[kListeners] = new Map();
    }
    addEventListener(type, fn, options) {
      let list = this[kListeners].get(type);
      if (!list) {
        list = [];
        this[kListeners].set(type, list);
      }
      if (!list.some((e) => e.fn === fn)) {
        list.push({ fn, once: Boolean(options && options.once) });
      }
    }
    removeEventListener(type, fn) {
      const list = this[kListeners].get(type);
      if (!list) return;
      const idx = list.findIndex((e) => e.fn === fn);
      if (idx >= 0) list.splice(idx, 1);
    }
    dispatchEvent(event) {
      event.target = this;
      const list = this[kListeners].get(event.type);
      if (!list) return true;
      for (const entry of list.slice()) {
        if (entry.once) this.removeEventListener(event.type, entry.fn);
        entry.fn.call(this, event);
      }
      return !event.defaultPrevented;
    }
  };

  const context = vm.createContext({
    Event: EventBase,
    EventTarget: EventTargetBase,
    Uint8Array,
    ArrayBuffer,
    TextEncoder,
    TextDecoder,
    WeakRef,
    FinalizationRegistry,
    Blob: undefined,
    __nacre_native: native,
  });

  const ctx = Object.create(null);
  ctx.defineNativeClass = (name, cls) => {
    context[name] = cls;
    return cls;
  };
  ctx.nativeGet = (target, prop) => target[prop];
  ctx.nativeSet = (target, prop, v) => { target[prop] = v; };
  ctx.nativeCallObject = () => null;
  ctx.requireNative = (v) => v;

  for (const part of ['00-core.js', '05-dom-exception.js', '22-url.js', '23-fetch.js']) {
    const code = fs.readFileSync(path.join(PARTS_DIR, part), 'utf8');
    const fn = vm.runInContext(code, context, { filename: part });
    fn(ctx);
  }

  return {
    context,
    fetchCancelCalls,
    fetchReleaseCalls,
    listenerCount: (signal) => (signal[kListeners].get('abort') || []).length,
  };
}

test('URLSearchParams decodes mixed valid escapes, + spaces, and malformed UTF-8 per WHATWG', () => {
  const { context } = loadBuiltins();
  const { URLSearchParams, URL } = context;

  assert.equal(new URLSearchParams('q=a+%ZZ+%41').get('q'), 'a %ZZ A');
  assert.equal(new URLSearchParams('q=%E0%A4%A').get('q'), '\uFFFD%A');
  assert.equal(new URLSearchParams('q=%EF%BB%BF%E4%B8%AD+%C3%28%41').get('q'), '\uFEFF中 \uFFFD(A');
  assert.equal(new URLSearchParams('q=%EF%BB%BF%C3').get('q'), '\uFEFF\uFFFD');

  const params = new URLSearchParams('k=a+%ZZ+%41&m=%E0%A4%A');
  assert.equal(params.get('k'), 'a %ZZ A');
  assert.equal(params.get('m'), '\uFFFD%A');
  assert.equal(params.toString(), 'k=a+%25ZZ+A&m=%EF%BF%BD%25A');

  const url = new URL('https://example.com/?q=a+%ZZ+%41');
  assert.equal(url.searchParams.get('q'), 'a %ZZ A');
});

test('fetch removes abort listeners after bodyless responses, rejections, text() reads, and streams', async () => {
  const pendingReads = new Map();
  const transport = (reqId, url) => {
    if (url.endsWith('/204')) return [Promise.resolve({ status: 204, headers: [], url }), reqId];
    if (url.endsWith('/head')) return [Promise.resolve({ status: 200, headers: [], url }), reqId];
    if (url.endsWith('/fail')) return [Promise.reject(new Error('network down')), reqId];
    return [Promise.resolve({ status: 200, headers: [['content-type', 'text/plain']], url }), reqId];
  };
  let readCalls = 0;
  transport.readBody = (reqId, kind) => {
    if (kind === 'text') return Promise.resolve('hello');
    readCalls++;
    if (reqId === 999) return new Promise(() => {}); // overridden below when testing active abort
    if (readCalls % 2 === 1) return Promise.resolve(new Uint8Array([65, 66]).buffer);
    return Promise.resolve(null);
  };

  const { context, fetchCancelCalls, listenerCount } = loadBuiltins({ fetchTransport: transport });
  const { AbortController, fetch } = context;
  const ctrl = new AbortController();

  // Bodyless 204 & HEAD responses
  for (let i = 0; i < 3; i++) {
    const r204 = await fetch('https://example.com/204', { signal: ctrl.signal });
    assert.equal(r204.status, 204);
    const rHead = await fetch('https://example.com/head', { method: 'HEAD', signal: ctrl.signal });
    assert.equal(rHead.status, 200);
  }

  // Network rejection
  for (let i = 0; i < 3; i++) {
    await assert.rejects(() => fetch('https://example.com/fail', { signal: ctrl.signal }), /network down/);
  }

  // Full body read
  for (let i = 0; i < 2; i++) {
    const text = await (await fetch('https://example.com/ok', { signal: ctrl.signal })).text();
    assert.equal(text, 'hello');
  }

  // Stream read to end & stream cancel
  {
    const res = await fetch('https://example.com/stream', { signal: ctrl.signal });
    const reader = res.body.getReader();
    assert.equal((await reader.read()).done, false);
    assert.equal((await reader.read()).done, true);

    const res2 = await fetch('https://example.com/stream2', { signal: ctrl.signal });
    await res2.body.cancel();
  }

  assert.equal(listenerCount(ctrl.signal), 0, 'settled fetches must leave 0 abort listeners on signal');
  ctrl.abort();
  assert.deepEqual(fetchCancelCalls, []);

  // Active in-flight stream must still abort and receive fetchCancel
  const ctrlActive = new AbortController();
  let rejectInFlight;
  transport.readBody = () => new Promise((_, rej) => { rejectInFlight = rej; });
  const activeRes = await fetch('https://example.com/slow', { signal: ctrlActive.signal });
  assert.equal(listenerCount(ctrlActive.signal), 1);
  const reader = activeRes.body.getReader();
  const readPromise = reader.read();
  ctrlActive.abort();
  assert.equal(fetchCancelCalls.length, 1);
  assert.equal(listenerCount(ctrlActive.signal), 0);
  await assert.rejects(() => readPromise, { name: 'AbortError' });
  void rejectInFlight;
  void pendingReads;
});
