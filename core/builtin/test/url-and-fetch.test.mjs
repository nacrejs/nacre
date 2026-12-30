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
    parseURL(input, base) {
      try {
        const u = base ? new URL(input, base) : new URL(input);
        return JSON.stringify({
          href: u.href,
          origin: u.origin,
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
    setURLPart(href, part, value) {
      try {
        const u = new URL(href);
        if (part === 'protocol') u.protocol = value;
        else if (part === 'username') u.username = value;
        else if (part === 'password') u.password = value;
        else if (part === 'host') u.host = value;
        else if (part === 'hostname') u.hostname = value;
        else if (part === 'port') u.port = value;
        else if (part === 'pathname') u.pathname = value;
        else if (part === 'search') u.search = value;
        else if (part === 'hash') u.hash = value;
        else return undefined;
        return JSON.stringify({
          href: u.href,
          origin: u.origin,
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

test('URL.pathname encodes ? and # without corrupting search or hash', () => {
  const { context } = loadBuiltins();
  const { URL } = context;

  const u = new URL('https://example.com/initial?page=2#sec');
  u.pathname = '/orders?draft#part';
  assert.equal(u.pathname, '/orders%3Fdraft%23part');
  assert.equal(u.search, '?page=2');
  assert.equal(u.searchParams.get('page'), '2');
  assert.equal(u.hash, '#sec');
  assert.equal(u.href, 'https://example.com/orders%3Fdraft%23part?page=2#sec');

  const u2 = new URL('https://example.com/a?x=1');
  u2.pathname = 'items?foo=1&bar=2#frag';
  assert.equal(u2.pathname, '/items%3Ffoo=1&bar=2%23frag');
  assert.equal(u2.search, '?x=1');
  assert.equal(u2.searchParams.get('x'), '1');

  const u3 = new URL('https://example.com/base');
  u3.username = 'user:pass@host/x?y#z';
  u3.password = 'p@s?/#';
  assert.equal(u3.hostname, 'example.com');
  assert.equal(u3.pathname, '/base');
  assert.equal(u3.search, '');
  assert.equal(u3.hash, '');
});

test('Headers.prototype.forEach and entries tolerate deletion during iteration', () => {
  const { context } = loadBuiltins();
  const { Headers } = context;

  const h = new Headers({ a: '1', b: '2', c: '3' });
  const visited = [];
  h.forEach((value, name, self) => {
    visited.push([name, value]);
    if (name === 'a') self.delete('b');
  });
  assert.deepEqual(visited, [
    ['a', '1'],
    ['c', '3'],
  ]);

  const h2 = new Headers([
    ['a', '1'],
    ['set-cookie', 'x=1'],
    ['z', '9'],
  ]);
  const entries = [];
  for (const [name, value] of h2.entries()) {
    entries.push([name, value]);
    if (name === 'a') h2.delete('set-cookie');
  }
  assert.deepEqual(entries, [
    ['a', '1'],
    ['z', '9'],
  ]);
});

test('URL delegates WHATWG parsing and component setters directly without JS serialization drift', () => {
  const { context } = loadBuiltins();
  const { URL } = context;

  // Non-special / opaque-path URLs must not gain a bogus //
  const mail = new URL('mailto:user@example.com');
  assert.equal(mail.href, 'mailto:user@example.com');
  assert.equal(mail.pathname, 'user@example.com');

  const data = new URL('data:text/plain,hello');
  assert.equal(data.href, 'data:text/plain,hello');

  // IDN hostnames normalize to punycode via Ada
  const idn = new URL('https://bücher.example/a');
  assert.equal(idn.hostname, 'xn--bcher-kva.example');
  assert.equal(idn.href, 'https://xn--bcher-kva.example/a');

  // Invalid component mutations leave the URL unchanged instead of corrupting parts
  const u = new URL('https://example.com:8443/path?k=1#h');
  u.port = '99999';
  assert.equal(u.port, '8443');
  u.protocol = '123';
  assert.equal(u.protocol, 'https:');
  u.host = '';
  assert.equal(u.host, 'example.com:8443');

  // Password without username & bidirectional searchParams sync
  const auth = new URL('https://example.com/a');
  auth.password = 'secret';
  assert.equal(auth.href, 'https://:secret@example.com/a');
  auth.searchParams.append('q', 'one two');
  assert.equal(auth.search, '?q=one+two');
  assert.equal(auth.href, 'https://:secret@example.com/a?q=one+two');
  auth.search = '?x=9';
  assert.equal(auth.searchParams.get('x'), '9');
  assert.equal(auth.searchParams.get('q'), null);
});
