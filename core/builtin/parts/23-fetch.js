// Blob / AbortController / fetch
//
// This is one part of the built-in script: the whole file is one function expression; the runtime
// compiles and runs the parts in file-name order and calls each function once with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    Event,
    EventTarget,
    URL,
    URLSearchParams,
    addEventListenerOn,
    define,
    defineNativeClass,
    dispatchEventOn,
    has,
    kHandle,
    nativeCallObject,
    nativeGet,
    nativeSet,
    removeEventListenerOn,
    requireNative,
    native,
  } = ctx;

  // ---------- Blob ----------
  //
  // The bytes live in native memory (NSData on iOS); the JS side only holds a handle, through the
  // same wrapper mechanism as native classes. Chrome has to pass a UUID across processes for the
  // same thing, while we hold the pointer directly in the same process.
  //
  // What this means for cases like video segments: fetch a segment, get a Blob, hand it to the
  // player, and the bytes never enter the V8 heap from start to finish.
  //
  // A Web-standard class that inherits from nothing: it fires no events and is not an iOS object
  // (the rule for upper-layer classes). It does not get the "native classes cannot be subclassed"
  // check from NSObject's constructor; it handles that itself
  const Blob = defineNativeClass('Blob', class Blob {
    constructor(parts, options) {
      // Can be subclassed, as on the Web: upper-layer Web classes are not covered by the "native
      // classes are always final" rule
      const list = parts === undefined || parts === null ? [] : Array.from(parts);
      const o = options === undefined || options === null ? {} : options;
      const type = has(o, 'type') ? String(o.type) : '';
      // Native only accepts bytes. String parts are encoded to UTF-8 here (that is how the Blob
      // standard defines string parts), rather than handing strings to native to parse: some system
      // parsers strip a leading U+FEFF, so new Blob(['﻿' + csv]) exported for Excel would lose its
      // BOM. Values that are not bytes are first converted to strings per Web IDL (a Symbol throws
      // TypeError), and lone surrogates are encoded as U+FFFD, same as TextEncoder. Nested Blobs
      // are not supported in the first version (their bytes would have to be fetched first)
      const prepared = list.map((item) => {
        if (item instanceof Blob) {
          throw new TypeError('Blob parts cannot be Blobs yet');
        }
        if (item instanceof ArrayBuffer || ArrayBuffer.isView(item)) return item;
        return native.utf8Encode(`${item}`);
      });
      // Hand this to native to bind, same as constructNative. Native must not create a separate
      // wrapper with only the handle's number copied here - nobody would hold that wrapper, and
      // once GC collected it the handle and the data would be gone while this Blob is still alive
      const handle = native.createBlob(prepared, type, this);
      // Throw if it cannot be created, rather than leaving an empty shell without a handle
      if (!handle) throw new TypeError('cannot construct Blob from these parts');
      Object.defineProperty(this, kHandle, { value: handle });
    }
    get size() { requireNative(this, 'size'); return nativeGet(this, 'size'); }
    get type() { requireNative(this, 'type'); return nativeGet(this, 'type'); }
    // The bytes are already in memory, but decoding is sent to the background, so it is still a
    // Promise
    arrayBuffer() { return native.readObjectAsync(this[kHandle], 'arrayBuffer'); }
    text() { return native.readObjectAsync(this[kHandle], 'text'); }
    // File API's "slice blob". All the arithmetic is here; native gets a range already inside the
    // Blob and the final type, and only copies (or shares) those bytes into a new Blob. The size is
    // the one native knows, not this.size: a subclass may override the getter, and the runtime's
    // own code does not go through members a subclass can override
    slice(start, end, contentType) {
      requireNative(this, 'slice');
      // Web IDL converts the arguments in order, before the method body runs
      const from = start === undefined ? undefined : clampInteger(start);
      const to = end === undefined ? undefined : clampInteger(end);
      const type = contentType === undefined ? '' : blobType(`${contentType}`);
      const size = nativeGet(this, 'size');
      const relativeStart = from === undefined ? 0 : relativeIndex(from, size);
      const relativeEnd = to === undefined ? size : relativeIndex(to, size);
      const span = Math.max(relativeEnd - relativeStart, 0);
      // Always a plain Blob, even on an instance of a subclass (as on the Web)
      return nativeCallObject(this, 'slice', [relativeStart, relativeStart + span, type]);
    }
    // The whole content in one chunk, the same as the body of a Response built from a Blob
    stream() {
      requireNative(this, 'stream');
      const body = makeBody(this, this, 0);
      const stream = Object.create(ReadableStream.prototype);
      Object.defineProperty(stream, kStreamBody, { value: body });
      body.stream = stream;
      return stream;
    }
  });

  // Web IDL's [Clamp] long long: ToNumber (a Symbol or a BigInt throws TypeError), NaN is 0, clamp
  // to ±(2^53 − 1), then round to the nearest integer, halves to the even one, never -0
  const kMaxSafe = Number.MAX_SAFE_INTEGER;
  function clampInteger(value) {
    const x = +value;
    if (Number.isNaN(x)) return 0;
    const clamped = Math.min(Math.max(x, -kMaxSafe), kMaxSafe);
    let rounded = Math.round(clamped);   // halves go up
    if (rounded - clamped === 0.5 && rounded % 2 !== 0) rounded -= 1;
    return rounded + 0;
  }
  // A negative index counts from the end; past either end it is clamped
  function relativeIndex(index, size) {
    return index < 0 ? Math.max(size + index, 0) : Math.min(index, size);
  }
  // A Blob's type: '' unless every character is printable ASCII (U+0020 to U+007E), lowercased
  function blobType(text) {
    return /^[\x20-\x7E]*$/.test(text) ? text.toLowerCase() : '';
  }

  // ---------- AbortController ----------
  //
  // AbortSignal is borrowed even though it pulls in a whole set of specs: NSURLSessionTask.cancel
  // is a real capability, which capability parity says must be exposed, and the timers it relies on
  // are available.

  const kAborted = Symbol('signal.aborted');
  const kReason = Symbol('signal.reason');

  const AbortSignal = define(globalThis, 'AbortSignal',
    class AbortSignal extends EventTarget {
      constructor() {
        super();
        if (!allowAbortSignalConstruct) {
          throw new TypeError('AbortSignal cannot be constructed directly, use new AbortController()');
        }
        this[kAborted] = false;
        this[kReason] = undefined;
      }
      get aborted() { return this[kAborted]; }
      get reason() { return this[kReason]; }
      throwIfAborted() { if (this[kAborted]) throw this[kReason]; }
      /** A signal that is already aborted, saving the creation of a controller. */
      static abort(reason) {
        const s = makeSignal();
        abortSignal(s, reason);
        return s;
      }
      /** Aborts automatically when the time is up. Only possible because timers exist. */
      static timeout(ms) {
        const s = makeSignal();
        setTimeout(() => {
          abortSignal(s, new ctx.DOMException('The operation timed out', 'TimeoutError'));
        }, Number(ms) || 0);
        return s;
      }
    });

  let allowAbortSignalConstruct = false;
  function makeSignal() {
    allowAbortSignalConstruct = true;
    try { return new AbortSignal(); }
    finally { allowAbortSignalConstruct = false; }
  }
  function abortSignal(signal, reason) {
    if (signal[kAborted]) return;   // abort only once
    signal[kAborted] = true;
    if (reason === undefined) {
      signal[kReason] = new ctx.DOMException('The operation was aborted', 'AbortError');
    } else {
      signal[kReason] = reason;
    }
    dispatchEventOn(signal, new Event('abort'));
  }

  define(globalThis, 'AbortController', class AbortController {
    constructor() {
      Object.defineProperty(this, 'signal', { value: makeSignal(), enumerable: true });
    }
    abort(reason) { abortSignal(this.signal, reason); }
  });

  // ---------- fetch ----------
  //
  // The body can be read in two ways.
  //
  // Read in full (four methods): resolved only once the download completes, each with a different
  // cost:
  //   arrayBuffer()  the native memory is handed straight to V8, **zero-copy**
  //   blob()         same as above, and the JS side only holds a handle; the bytes never enter the
  //                  V8 heap
  //   text()         UTF-8 decoding in the background, one copy
  //   json()         text plus one JSON.parse (C++ runtime, unaffected by jitless)
  //
  // Read while downloading: response.body is a ReadableStream, and each read() gives one chunk.
  // When nobody touches the body's reader, the four methods take the same path as without
  // streaming, unchanged.

  // The state of a Request / Response body, or null (no body).
  // The stream object (ReadableStream) is just one face of it: when nobody accesses response.body
  // the stream object is never created, but "locked or not, read or not" is still recorded here
  const kBody = Symbol('fetch.body');
  const kResponseInit = Symbol('fetch.responseInit');
  const kStreamBody = Symbol('stream.body');
  const kReaderBody = Symbol('reader.body');
  const kReaderClosed = Symbol('reader.closed');
  const kIterator = Symbol('stream.iterator');

  // After a request finishes, the native data must be released. When the JS object is collected,
  // the native layer is notified - otherwise a Response whose body was never read would pin the
  // NSData in memory forever. If the request has not finished downloading, the native layer stops
  // it as well: a stream abandoned halfway through reading ends up here
  const bodyRegistry = new FinalizationRegistry((entry) => {
    native.fetchRelease(entry.requestId);
    if (entry.detach !== null) entry.detach();
  });

  // Objects whose body is being read. The Promise returned by a read does not hold the Response, so
  // in `fetch(url).then((res) => res.text())` nobody holds res once text() returns.
  // If it were collected before the body finished downloading, the cleanup callback above would
  // delete the native request record, the record would not be found when the download finished, and
  // this Promise would never settle. So it is held here while reading, and released once settled
  // (success, failure and cancellation all count).
  //
  // A stream's read() does not need to go into this set: when asking native for the next chunk, the
  // two callbacks that receive the result themselves reference the body (and the body holds the
  // Response), the callbacks hang on that call's Promise, and the Promise is held by the engine's
  // pending call table until it settles. A stream with no call in flight (dropped halfway through
  // reading) has no such chain and is collected as usual
  const reading = new Set();

  function abortError() {
    return new ctx.DOMException('The operation was aborted', 'AbortError');
  }

  // blob: the content of a Request / Response constructed in JS (no state is created when there is
  // no content; kBody is null). requestId: a Response from the network, whose content is in the
  // native request record
  function makeBody(owner, blob, requestId) {
    return {
      // While the stream is alive the Response must stay alive: the native request record lives and
      // dies with the Response
      owner,
      blob,
      requestId,
      phase: 'readable',     // 'readable' / 'closed' / 'errored'
      error: undefined,      // the exception when phase is 'errored'
      locked: false,         // held by a reader, or read in full by one of the four methods
      disturbed: false,      // read or canceled. This is bodyUsed
      whole: false,          // read in full by one of the four methods: takes the non-stream path
      reader: null,          // the reader currently holding the lock
      stream: null,          // created only when response.body is first accessed
      requests: [],          // read() calls waiting for data, in order
      queue: [],             // chunks received but not yet given to any read() (only happens when a reader releases midway)
      pulling: false,        // a call asking the source for data is in flight
      closing: false,        // the source says there is no more; close once what remains in queue has been read
      spent: false,          // the local Blob has already been handed out
      onSettled: null,       // removes abort listener from the owning signal when the body finishes
    };
  }

  function settleAbort(body) {
    const fn = body.onSettled;
    if (fn !== null) {
      body.onSettled = null;
      fn();
    }
  }

  // ---- Internal stream operations. All change state synchronously and never throw ----

  function settleReaderClosed(body, error) {
    const reader = body.reader;
    if (reader === null) return;
    if (body.phase === 'closed') reader[kReaderClosed].resolve(undefined);
    else reader[kReaderClosed].reject(error);
  }

  function closeBody(body) {
    if (body.phase !== 'readable') return;
    body.phase = 'closed';
    body.closing = false;
    settleAbort(body);
    for (const request of body.requests.splice(0)) {
      request.resolve({ done: true, value: undefined });
    }
    settleReaderClosed(body, undefined);
  }

  function errorBody(body, error) {
    if (body.phase !== 'readable') return;
    body.phase = 'errored';
    body.error = error;
    body.queue.length = 0;   // after an error, chunks not yet read are no longer given (same as the Web)
    settleAbort(body);
    for (const request of body.requests.splice(0)) request.reject(error);
    settleReaderClosed(body, error);
  }

  // Asks the source for the next chunk. At most one in flight at a time
  function pullBody(body) {
    if (body.pulling || body.phase !== 'readable' || body.closing) return;
    body.pulling = true;
    let next;   // Promise<ArrayBuffer | null>; null means no more
    if (body.requestId !== 0) {
      // Each call gives everything accumulated at that moment; if there are no bytes at all it
      // waits until there are. From the request's first 'chunk' on, the native layer applies
      // backpressure to this request (see NacreRuntime.mm)
      next = native.fetchReadBody(body.requestId, 'chunk');
    } else if (body.spent || nativeGet(body.blob, 'size') === 0) {
      next = Promise.resolve(null);
    } else {
      // Local content is given in one chunk. Blobs are immutable, and reading gives a copy. Read
      // through the native entry, not the Blob's own methods: for blob.stream() the Blob may be an
      // instance of a subclass that overrides them
      body.spent = true;
      next = native.readObjectAsync(body.blob[kHandle], 'arrayBuffer');
    }
    next.then((buffer) => {
      body.pulling = false;
      // The stream was canceled or errored while waiting: this chunk is not wanted
      if (body.phase !== 'readable') return;
      if (buffer === null) {
        if (body.queue.length > 0) body.closing = true;
        else closeBody(body);
        return;
      }
      const chunk = new Uint8Array(buffer);
      const request = body.requests.shift();
      if (request !== undefined) request.resolve({ done: false, value: chunk });
      else body.queue.push(chunk);
      if (body.requestId === 0) {
        // Local content is just this one chunk; once given, that is the end
        if (body.queue.length > 0) body.closing = true;
        else closeBody(body);
      } else if (body.requests.length > 0) {
        pullBody(body);
      }
    }, (error) => {
      body.pulling = false;
      errorBody(body, error);
    });
  }

  function readFromBody(body) {
    body.disturbed = true;
    if (body.queue.length > 0) {
      const chunk = body.queue.shift();
      if (body.queue.length === 0 && body.closing) closeBody(body);
      return Promise.resolve({ done: false, value: chunk });
    }
    if (body.phase === 'closed') return Promise.resolve({ done: true, value: undefined });
    if (body.phase === 'errored') return Promise.reject(body.error);
    return new Promise((resolve, reject) => {
      body.requests.push({ resolve, reject });
      pullBody(body);
    });
  }

  function cancelBody(body) {
    body.disturbed = true;
    if (body.phase === 'closed') return Promise.resolve(undefined);
    if (body.phase === 'errored') return Promise.reject(body.error);
    body.queue.length = 0;
    closeBody(body);   // pending read() calls finish with done rather than being rejected
    if (body.requestId !== 0) {
      // Nobody will read the content any more: stop the request and release the native data now,
      // without waiting for the Response to be collected. The call for data in flight is settled by
      // the native layer (if it were not, the chain described above would keep holding the
      // Response); its result is no longer looked at here
      bodyRegistry.unregister(body.owner);
      native.fetchRelease(body.requestId);
    }
    body.blob = null;
    return Promise.resolve(undefined);
  }

  // The signal aborted. If the stream can still be read, make it error: pending read() calls are
  // rejected, and so are later ones. The error is AbortError, consistent with fetch() itself being
  // aborted (not signal.reason). Bodies read in full by one of the four methods are not handled
  // here; the native layer rejects those
  function abortBody(body) {
    if (body.whole) return;
    errorBody(body, abortError());
  }

  const ReadableStreamDefaultReader = define(globalThis, 'ReadableStreamDefaultReader',
    class ReadableStreamDefaultReader {
      constructor(stream) {
        const body = stream instanceof ReadableStream ? stream[kStreamBody] : undefined;
        if (body === undefined) {
          throw new TypeError('ReadableStreamDefaultReader needs a ReadableStream');
        }
        if (body.locked) {
          throw new TypeError('This ReadableStream is locked: it already has a reader, or its body has been read');
        }
        body.locked = true;
        body.reader = this;
        this[kReaderBody] = body;
        let resolve;
        let reject;
        const promise = new Promise((a, b) => { resolve = a; reject = b; });
        // An unhandled closed does not count as an unhandled rejection: it is a state, not the
        // result of a call
        promise.catch(() => {});
        this[kReaderClosed] = { promise, resolve, reject };
        if (body.phase === 'closed') resolve(undefined);
        else if (body.phase === 'errored') reject(body.error);
      }
      get closed() { return this[kReaderClosed].promise; }
      read() {
        const body = this[kReaderBody];
        if (body === null) return Promise.reject(new TypeError('This reader has been released'));
        return readFromBody(body);
      }
      cancel(reason) {
        const body = this[kReaderBody];
        if (body === null) return Promise.reject(new TypeError('This reader has been released'));
        return cancelBody(body);
      }
      releaseLock() {
        const body = this[kReaderBody];
        if (body === null) return;
        const released = new TypeError('This reader has been released');
        // Pending read() calls are rejected. The chunk already requested from the source goes into
        // queue when it arrives, left for the next reader
        for (const request of body.requests.splice(0)) request.reject(released);
        if (body.phase === 'readable') {
          this[kReaderClosed].reject(released);
        } else {
          const promise = Promise.reject(released);
          promise.catch(() => {});
          this[kReaderClosed] = { promise, resolve() {}, reject() {} };
        }
        body.reader = null;
        body.locked = false;
        this[kReaderBody] = null;
      }
    });

  // The iterator used by for await. It sits under %AsyncIteratorPrototype%, so it can itself
  // be used in for await. next and return run in a queue: the next one does not start until the
  // previous one settles
  const AsyncIteratorPrototype = Object.getPrototypeOf(
      Object.getPrototypeOf((async function* () {}).prototype));
  const StreamIteratorPrototype = Object.setPrototypeOf({
    next() {
      const state = this[kIterator];
      const step = () => {
        if (state.finished) return Promise.resolve({ done: true, value: undefined });
        return state.reader.read().then((result) => {
          if (!result.done) return result;
          state.finished = true;
          state.reader.releaseLock();
          return { done: true, value: undefined };
        }, (error) => {
          state.finished = true;
          state.reader.releaseLock();
          throw error;
        });
      };
      state.ongoing = state.ongoing === null ? step() : state.ongoing.then(step, step);
      return state.ongoing;
    },
    // An early break goes through here: cancel this stream (the request stops with it) and release
    // the lock
    return(value) {
      const state = this[kIterator];
      const step = () => {
        if (state.finished) return Promise.resolve({ done: true, value });
        state.finished = true;
        if (state.preventCancel) {
          state.reader.releaseLock();
          return Promise.resolve({ done: true, value });
        }
        const cancelled = state.reader.cancel(value);
        state.reader.releaseLock();
        return cancelled.then(() => ({ done: true, value }));
      };
      state.ongoing = state.ongoing === null ? step() : state.ongoing.then(step, step);
      return state.ongoing;
    },
  }, AsyncIteratorPrototype);

  const ReadableStream = define(globalThis, 'ReadableStream', class ReadableStream {
    constructor() {
      throw new TypeError(
          'ReadableStream cannot be constructed yet: the only streams are the ones response.body gives you');
    }
    get locked() { return this[kStreamBody].locked; }
    cancel(reason) {
      const body = this[kStreamBody];
      if (body.locked) {
        return Promise.reject(new TypeError('Cannot cancel a ReadableStream that is locked'));
      }
      return cancelBody(body);
    }
    getReader(options) {
      const o = options === undefined || options === null ? {} : options;
      if (has(o, 'mode')) {
        throw new TypeError('getReader() does not take a mode: BYOB readers are not supported');
      }
      return new ReadableStreamDefaultReader(this);
    }
    values(options) {
      const o = options === undefined || options === null ? {} : options;
      const iterator = Object.create(StreamIteratorPrototype);
      iterator[kIterator] = {
        reader: new ReadableStreamDefaultReader(this),   // locked right now; throws if already locked
        preventCancel: has(o, 'preventCancel') ? Boolean(o.preventCancel) : false,
        finished: false,
        ongoing: null,
      };
      return iterator;
    }
  });
  // Same as the Web: these two names are the same function
  define(ReadableStream.prototype, Symbol.asyncIterator, ReadableStream.prototype.values);

  // ---- Reading Content-Type as a Blob's type ----
  //
  // Follows WHATWG's "parse a MIME type" and "serialize a MIME type": type, subtype and parameter
  // names are lowercased, extra whitespace removed, parameter values unquoted when possible, only
  // the first of duplicate parameters kept; anything unrecognized gives an empty string. Finally,
  // as Blob's type requires, it is lowercased, and anything with characters outside visible ASCII
  // also gives an empty string
  const MIME_TOKEN = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/;
  const isHttpSpace = (c) => c === ' ' || c === '\t' || c === '\n' || c === '\r';
  function mimeTypeOf(headers) {
    const header = headers.get('content-type');
    if (header === null) return '';
    const input = header.replace(/^[\t\n\r ]+|[\t\n\r ]+$/g, '');
    const slash = input.indexOf('/');
    if (slash <= 0) return '';
    const type = input.slice(0, slash);
    const rest = input.slice(slash + 1);
    let pos = rest.indexOf(';');
    if (pos === -1) pos = rest.length;
    const subtype = rest.slice(0, pos).replace(/[\t\n\r ]+$/, '');
    if (!MIME_TOKEN.test(type) || subtype === '' || !MIME_TOKEN.test(subtype)) return '';
    let out = type + '/' + subtype;
    const seen = new Set();
    while (pos < rest.length) {
      pos++;   // skip ;
      while (pos < rest.length && isHttpSpace(rest[pos])) pos++;
      let end = pos;
      while (end < rest.length && rest[end] !== ';' && rest[end] !== '=') end++;
      const name = rest.slice(pos, end).toLowerCase();
      pos = end;
      if (pos >= rest.length) break;
      if (rest[pos] === ';') continue;
      pos++;   // skip =
      let value = '';
      if (rest[pos] === '"') {
        pos++;
        while (pos < rest.length && rest[pos] !== '"') {
          if (rest[pos] === '\\' && pos + 1 < rest.length) pos++;
          value += rest[pos];
          pos++;
        }
        while (pos < rest.length && rest[pos] !== ';') pos++;
      } else {
        let stop = rest.indexOf(';', pos);
        if (stop === -1) stop = rest.length;
        value = rest.slice(pos, stop).replace(/[\t\n\r ]+$/, '');
        pos = stop;
        if (value === '') continue;
      }
      if (name === '' || !MIME_TOKEN.test(name) || seen.has(name)) continue;
      seen.add(name);
      out += ';' + name + '=' +
        (value !== '' && MIME_TOKEN.test(value) ? value : '"' + value.replace(/(["\\])/g, '\\$1') + '"');
    }
    return /[^\x20-\x7e]/.test(out) ? '' : out.toLowerCase();
  }

  // Reading in full, shared by the four methods. Following the Web: reject if the stream is locked
  // or has been read; otherwise lock it, mark it as read, and take the non-stream path
  // (arrayBuffer() stays zero-copy)
  function readBody(target, kind) {
    const body = target[kBody];
    if (body === null) {
      // No body: following the Web, give empty content, and it does not count as read, so it can be
      // read again
      if (kind === 'text') return Promise.resolve('');
      if (kind === 'blob') return Promise.resolve(new Blob([], { type: mimeTypeOf(target.headers) }));
      return Promise.resolve(new ArrayBuffer(0));
    }
    if (body.disturbed) {
      // Web spec: a body can only be read once. Reading a second time must throw, not silently give
      // empty content
      return Promise.reject(new TypeError('Body has already been read'));
    }
    if (body.locked) {
      return Promise.reject(new TypeError('Body is locked: response.body has a reader'));
    }
    body.disturbed = true;
    body.locked = true;
    body.whole = true;
    if (body.requestId === 0) {
      // A Request / Response constructed in JS: the content is right there in its Blob. Blobs are
      // immutable, so when the type equals the Content-Type blob() gives the same one; otherwise,
      // following the Web, it gives a new Blob whose type is the Content-Type (copying the bytes)
      if (kind === 'blob') {
        const type = mimeTypeOf(target.headers);
        if (body.blob.type === type) return Promise.resolve(body.blob);
        return body.blob.arrayBuffer().then((bytes) => new Blob([bytes], { type }));
      }
      return kind === 'text' ? body.blob.text() : body.blob.arrayBuffer();
    }
    const result = native.fetchReadBody(body.requestId, kind);
    reading.add(target);
    const done = () => {
      reading.delete(target);
      settleAbort(body);
    };
    // Handle both branches: nobody holds this derived Promise, so a rejection left unhandled on it
    // would be reported as an unhandled rejection. The caller still gets result itself
    result.then(done, done);
    if (kind === 'blob') {
      // Native created a new Blob with an empty type; following the Web, write the Content-Type
      // into it
      const type = mimeTypeOf(target.headers);
      if (type !== '') {
        return result.then((blob) => {
          nativeSet(blob, 'type', type);
          return blob;
        });
      }
    }
    return result;
  }

  const bodyUsed = (target) => target[kBody] !== null && target[kBody].disturbed;

  // The body the constructor received -> [Blob or null, default Content-Type or null].
  // Following the Web's "extract a body": Blobs and bytes are taken as they are, everything else is
  // converted with String() to UTF-8 text. Everything is stored as a Blob, so reading and sending
  // each have only one path.
  function extractBody(value) {
    if (value === undefined || value === null) return [null, null];
    if (value instanceof Blob) return [value, value.type === '' ? null : value.type];
    if (value instanceof ArrayBuffer || ArrayBuffer.isView(value)) {
      return [new Blob([value]), null];
    }
    if (value instanceof URLSearchParams) {
      return [new Blob([String(value)]), 'application/x-www-form-urlencoded;charset=UTF-8'];
    }
    return [new Blob([String(value)]), 'text/plain;charset=UTF-8'];
  }

  class Body {
    get bodyUsed() { return bodyUsed(this); }
    arrayBuffer() { return readBody(this, 'arrayBuffer'); }
    text() { return readBody(this, 'text'); }
    async json() { return JSON.parse(await readBody(this, 'text')); }
    blob() { return readBody(this, 'blob'); }
  }

  const Response = define(globalThis, 'Response', class Response extends Body {
    constructor(body, init) {
      super();
      const o = init === undefined || init === null ? {} : init;
      const [blob, contentType] = extractBody(body);
      this[kBody] = blob === null ? null : makeBody(this, blob, 0);
      const headers = new Headers(o.headers);
      // The default is only added when no Content-Type was given
      if (contentType !== null && !headers.has('content-type')) {
        headers.set('Content-Type', contentType);
      }
      this[kResponseInit] = {
        status: has(o, 'status') ? Number(o.status) : 200,
        statusText: has(o, 'statusText') ? String(o.statusText) : '',
        url: '',
        headers,
      };
    }
    get status() { return this[kResponseInit].status; }
    get statusText() { return this[kResponseInit].statusText; }
    get url() { return this[kResponseInit].url; }
    get headers() { return this[kResponseInit].headers; }
    // Only 2xx counts as success. A 404 also arrives here - fetch only rejects when the network
    // layer fails; this is the Web's semantics and is often misunderstood, so the docs have a
    // section dedicated to it
    get ok() { return this.status >= 200 && this.status < 300; }
    get redirected() { return false; }   // redirects are handled by the system; we cannot see the intermediate steps
    get type() { return 'basic'; }       // no CORS, always basic
    // The content stream. null for responses without content. The stream object is created on first
    // access, and the same one is returned every time after that
    get body() {
      const body = this[kBody];
      if (body === null) return null;
      if (body.stream === null) {
        const stream = Object.create(ReadableStream.prototype);
        Object.defineProperty(stream, kStreamBody, { value: body });
        body.stream = stream;
      }
      return body.stream;
    }
  });

  // The abort signal the Request carries. What is stored is the very object given at construction
  // (null if none), unlike the Web, which creates a separate one that follows it: fetch attaches
  // its listener directly to this object, the same path as when signal is written in fetch's second
  // argument, so the lifetime considerations (the listener only holds the body weakly) do not need
  // to be worked out again. The only difference from the Web is that request.signal ===
  // controller.signal
  const kSignal = Symbol('request.signal');
  // When no signal was given, request.signal returns one that never aborts. Created when read
  const kIdleSignal = Symbol('request.idleSignal');

  const Request = define(globalThis, 'Request', class Request extends Body {
    constructor(input, init) {
      super();
      const o = init === undefined || init === null ? {} : init;
      const fromRequest = input instanceof Request;
      this.url = fromRequest ? input.url : new URL(String(input)).href;
      this.method = (has(o, 'method') ? String(o.method) : fromRequest ? input.method : 'GET')
                      .toUpperCase();
      this.headers = new Headers(
        has(o, 'headers') ? o.headers : fromRequest ? input.headers : undefined);
      // signal: if init has one, init wins, and null means "none"; otherwise input's is used.
      // Object arguments are not converted; anything that is not an AbortSignal throws
      if (has(o, 'signal')) {
        if (o.signal !== null && !(o.signal instanceof AbortSignal)) {
          throw new TypeError('Request: signal must be an AbortSignal or null');
        }
        this[kSignal] = o.signal;
      } else {
        this[kSignal] = fromRequest ? input[kSignal] : null;
      }
      this[kIdleSignal] = null;
      if (has(o, 'body')) {
        const [blob, contentType] = extractBody(o.body);
        this[kBody] = blob === null ? null : makeBody(this, blob, 0);
        if (contentType !== null && !this.headers.has('content-type')) {
          this.headers.set('Content-Type', contentType);
        }
      } else if (fromRequest) {
        if (bodyUsed(input)) {
          throw new TypeError('Cannot construct a Request from a Request whose body has already been read');
        }
        // Blobs are immutable, so the two Requests share the same one. The headers were already
        // copied from input above
        this[kBody] = input[kBody] === null ? null : makeBody(this, input[kBody].blob, 0);
      } else {
        this[kBody] = null;
      }
      // No Object.freeze: "read or not" is recorded when the body is read, and freezing would
      // prevent writing it. The Web's Request keeps this state in an internal slot; we use a Symbol
      // property, so it cannot be frozen.
    }
    // Following the Web, there is always a signal: when none was given it is one that never aborts
    get signal() {
      if (this[kSignal] !== null) return this[kSignal];
      if (this[kIdleSignal] === null) this[kIdleSignal] = makeSignal();
      return this[kIdleSignal];
    }
    clone() {
      if (bodyUsed(this)) {
        throw new TypeError('Cannot clone a Request whose body has already been read');
      }
      return new Request(this);   // the signal goes along
    }
  });

  // Following the Web: responses with these status codes have no content, and body is null (so do
  // responses to HEAD)
  const NULL_BODY_STATUS = new Set([101, 103, 204, 205, 304]);

  define(globalThis, 'fetch', function fetch(input, init) {
    let req;
    try { req = new Request(input, init); }
    catch (err) { return Promise.reject(err); }
    // The signal has already aborted: following the Web, reject right away without creating a
    // native request (rather than creating it and then canceling)
    if (req[kSignal] !== null && req[kSignal].aborted) return Promise.reject(req[kSignal].reason);

    const headerPairs = [];
    for (const [k, v] of req.headers) headerPairs.push([k, v]);
    const options = {
      method: req.method,
      headers: headerPairs,
    };
    // The body does not go through JSON: what is passed is the Blob's handle, so the bytes never
    // enter the V8 heap and need no transcoding
    const sent = req[kBody];
    const [promise, requestId] = native.fetchStart(
        req.url, JSON.stringify(options), sent === null ? 0 : sent.blob[kHandle]);

    // Cancellation: as soon as the signal aborts, ask the native layer to cancel; the
    // NSURLSessionTask finishes with NSURLErrorCancelled, which the native layer maps to AbortError
    // The signal is taken from the final Request: the one written in init and the one input carries
    // (when it is a Request) were already combined into one by the rules in new Request(input,
    // init) above
    const signal = req[kSignal];
    // The response body, held weakly: the listener hangs on the signal, which may live much longer
    // than this request, and must not keep the Response alive because of it (that would keep the
    // native data from ever being released)
    let bodyRef = null;
    let onAbort = null;
    let detach = null;
    if (signal !== null) {
      onAbort = () => {
        onAbort = null;
        native.fetchCancel(requestId);
        const body = bodyRef === null ? undefined : bodyRef.deref();
        if (body !== undefined) {
          body.onSettled = null;
          abortBody(body);
        }
      };
      addEventListenerOn(signal, 'abort', onAbort, { once: true });
      const signalRef = new WeakRef(signal);
      detach = () => {
        const fn = onAbort;
        if (fn === null) return;
        onAbort = null;
        const sig = signalRef.deref();
        if (sig !== undefined) removeEventListenerOn(sig, 'abort', fn);
      };
    }

    return promise.then((info) => {
      const res = new Response(null, {
        status: info.status,
        headers: info.headers,
      });
      res[kResponseInit].url = info.url;
      if (req.method !== 'HEAD' && !NULL_BODY_STATUS.has(info.status)) {
        const body = makeBody(res, null, requestId);
        body.onSettled = detach;
        res[kBody] = body;
        if (signal !== null) bodyRef = new WeakRef(body);
        bodyRegistry.register(res, { requestId, detach }, res);
      } else {
        if (detach !== null) detach();
        bodyRegistry.register(res, { requestId, detach: null }, res);
      }
      return res;
    }, (err) => {
      if (detach !== null) detach();
      throw err;
    });
  });
})
