// The five Web-standard globals: TextEncoder, TextDecoder, atob, btoa, structuredClone
//
// This is one part of the built-in script: the whole file is one function expression; the runtime
// compiles and runs the parts in file-name order and calls each function once with the shared ctx.
//
// Upper-layer API, as on the Web: browsers, Node and Deno all have these five globals, and many npm
// packages call them as soon as they are imported. They are not part of ECMAScript and V8 does not
// include them, so the runtime has to add them.
//
// The computation is all in the engine's C++ (core/engine/WebGlobals.cpp): UTF-8 encoding and
// object serialization come with V8, and the decoding state machine and Base64 are C++ written
// from the standard. This side does only three things: converts arguments following Web IDL,
// defines the shape of the classes, and builds named Errors.
//
// Argument conversion follows Web IDL and **does not apply the runtime's usual rule that a
// non-nullable string gets an empty string for null**: the point of these five is to match the
// Web exactly, and btoa(null) is 'bnVsbA==' everywhere. URL and fetch do the same.
(function (ctx) {
  'use strict';

  const { define, kHandle, kListeners, native } = ctx;

  function namedError(name, message) {
    return new ctx.DOMException(message, name);
  }

  // A Web IDL dictionary argument: undefined and null count as empty; any other non-object value
  // throws a TypeError
  function dictionary(value, who) {
    if (value === undefined || value === null) return {};
    if (typeof value !== 'object' && typeof value !== 'function') {
      throw new TypeError(who + ': the options must be an object');
    }
    return value;
  }

  function tag(cls, name) {
    Object.defineProperty(cls.prototype, Symbol.toStringTag, {
      value: name, writable: false, enumerable: false, configurable: true,
    });
  }

  // ---------- TextEncoder ----------
  //
  // Strings are converted with Web IDL's ToString (a template string is exactly that conversion:
  // objects go through toString, a Symbol throws a TypeError). String(v) will not do: it turns a
  // Symbol into 'Symbol(…)' without throwing.
  //
  // #brand has no other use than recognizing "is this a TextEncoder": calling these methods on
  // another object throws a TypeError, as on the Web
  class TextEncoder {
    #brand = true;
    static #check(self) {
      if (typeof self !== 'object' || self === null || !(#brand in self)) {
        throw new TypeError('Illegal invocation');
      }
    }

    get encoding() {
      TextEncoder.#check(this);
      return 'utf-8';
    }

    // No argument (or undefined) is the empty string; null is 'null'
    encode(input = '') {
      TextEncoder.#check(this);
      return native.utf8Encode(`${input}`);
    }

    // When the destination is not a Uint8Array, native throws a TypeError
    encodeInto(source, destination) {
      TextEncoder.#check(this);
      if (arguments.length < 2) {
        throw new TypeError('TextEncoder.encodeInto: 2 arguments required, but only ' +
                            arguments.length + ' present');
      }
      const result = native.utf8EncodeInto(`${source}`, destination);
      return { read: result[0], written: result[1] };
    }
  }
  tag(TextEncoder, 'TextEncoder');

  // ---------- TextDecoder ----------
  //
  // UTF-8 only. The labels recognized are the six spellings WHATWG lists for UTF-8; any other
  // encoding throws a RangeError at construction.
  const UTF8_LABELS = new Set([
    'unicode-1-1-utf-8', 'unicode11utf8', 'unicode20utf8', 'utf-8', 'utf8', 'x-unicode20utf8',
  ]);
  // Bits agreed with WebGlobals.cpp; changing one side requires changing the other
  const FLAG_FATAL = 1;
  const FLAG_IGNORE_BOM = 2;
  const FLAG_STREAM = 4;

  // Comparing labels: strip leading and trailing ASCII whitespace (tab, line feed, form feed,
  // carriage return, space), and ignore ASCII case. trim and toLowerCase are not used: they cover
  // more than ASCII
  function normalizeLabel(label) {
    return label
      .replace(/^[\t\n\f\r ]+|[\t\n\f\r ]+$/g, '')
      .replace(/[A-Z]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 32));
  }

  class TextDecoder {
    #flags = 0;
    // The state between two decode calls (the bytes not yet complete, whether the BOM has been
    // seen), read and written by native
    #state = new Uint8Array(5);
    static #check(self) {
      if (typeof self !== 'object' || self === null || !(#flags in self)) {
        throw new TypeError('Illegal invocation');
      }
    }

    constructor(label = 'utf-8', options = undefined) {
      // The order follows Web IDL: all arguments are converted first (label to a string, options
      // read as a dictionary: fatal, ignoreBOM), then the label is checked. So when options is not
      // an object, the error is a TypeError even if the label is also wrong
      const name = `${label}`;
      const o = dictionary(options, 'TextDecoder');
      const fatal = Boolean(o.fatal);
      const ignoreBOM = Boolean(o.ignoreBOM);
      if (!UTF8_LABELS.has(normalizeLabel(name))) {
        throw new RangeError(
          'TextDecoder: the encoding ' + JSON.stringify(name) + ' is not supported. ' +
          'This runtime only decodes UTF-8; expected one of: utf-8, utf8, unicode-1-1-utf-8, ' +
          'unicode11utf8, unicode20utf8, x-unicode20utf8');
      }
      this.#flags = (fatal ? FLAG_FATAL : 0) | (ignoreBOM ? FLAG_IGNORE_BOM : 0);
    }

    get encoding() {
      TextDecoder.#check(this);
      return 'utf-8';
    }
    get fatal() {
      TextDecoder.#check(this);
      return (this.#flags & FLAG_FATAL) !== 0;
    }
    get ignoreBOM() {
      TextDecoder.#check(this);
      return (this.#flags & FLAG_IGNORE_BOM) !== 0;
    }

    // The type of input is checked on the native side: neither a buffer nor a view throws a
    // TypeError
    decode(input = undefined, options = undefined) {
      TextDecoder.#check(this);
      const flags = this.#flags;
      const o = dictionary(options, 'TextDecoder.decode');
      const stream = Boolean(o.stream);
      return native.utf8Decode(input, this.#state, flags | (stream ? FLAG_STREAM : 0));
    }
  }
  tag(TextDecoder, 'TextDecoder');

  define(globalThis, 'TextEncoder', TextEncoder);
  define(globalThis, 'TextDecoder', TextDecoder);

  // ---------- btoa / atob ----------
  //
  // Native returns undefined when the input is invalid, and this side throws based on that. The two
  // kinds of invalid input are: btoa's string has a character above 0xFF; atob's input is not valid
  // Base64
  define(globalThis, 'btoa', function btoa(data) {
    if (arguments.length < 1) {
      throw new TypeError('btoa: 1 argument required, but only 0 present');
    }
    const encoded = native.base64Encode(`${data}`);
    if (encoded === undefined) {
      throw namedError('InvalidCharacterError',
        'btoa: the string contains characters outside of the Latin1 range (code points above 0xFF). ' +
        'To encode arbitrary text, convert it to UTF-8 bytes with TextEncoder first');
    }
    return encoded;
  });
  define(globalThis, 'atob', function atob(data) {
    if (arguments.length < 1) {
      throw new TypeError('atob: 1 argument required, but only 0 present');
    }
    const decoded = native.base64Decode(`${data}`);
    if (decoded === undefined) {
      throw namedError('InvalidCharacterError', 'atob: the string is not correctly encoded Base64');
    }
    return decoded;
  });

  // ---------- structuredClone ----------
  //
  // The cloning itself is done by V8's serializer. What it does not recognize is our own objects:
  // wrappers of native objects, structs, events, URL and so on are all plain JS objects to V8, and
  // without intercepting them they would be cloned into an empty shell that has lost its prototype
  // and internal state, with no error. So for every plain object whose prototype is not
  // Object.prototype, V8 asks the function below; the ones it says "yes" to throw a DataCloneError
  // (except the few the Web lets you clone, registered in ctx.serializable further down).
  // This matches web pages: these classes' counterparts on the web (DOM nodes, URL, Headers, Event)
  // cannot be cloned either.
  //
  // Classes the user writes are not included: their instances are cloned into plain objects
  // following the standard.
  //
  // Two ways of recognizing them:
  //   1. Having a handle means a wrapper of a native object; having a listener table means an
  //      EventTarget. This covers all native classes and event sources, including ones bound later
  //      and ones in capability packages
  //   2. The remaining plain-JS classes are listed by name. The Web-standard ones are here; the
  //      platform's own ones (like iOS's structs) are put into ctx.platformCloneClasses by the
  //      platform's parts. **A new plain-JS class needs a line added to the matching list**, or it
  //      will be cloned into a plain object
  const PLATFORM_CLASSES = [
    'EventTarget', 'Event',
    'URL', 'URLSearchParams', 'Headers', 'Request', 'Response', 'AbortController',
    'TextEncoder', 'TextDecoder', 'Crypto', 'SubtleCrypto', 'CryptoKey', 'Performance',
    'ReadableStream', 'ReadableStreamDefaultReader',
  ];
  // Looked up by name only on first use: a few classes in the list are defined by later parts and
  // by capability packages, and do not exist yet when this part runs
  let platformPrototypes = null;
  function collectPlatformPrototypes() {
    const found = new Set();
    const add = (cls) => {
      if (typeof cls === 'function' && cls.prototype !== null && typeof cls.prototype === 'object') {
        found.add(cls.prototype);
      }
    };
    for (const name of PLATFORM_CLASSES) add(globalThis[name]);
    for (const name of ctx.platformCloneClasses || []) add(globalThis[name]);
    if (typeof Intl === 'object' && Intl !== null) {
      add(Intl.NumberFormat);
      add(Intl.PluralRules);
      add(Intl.DateTimeFormat);
    }
    return found;
  }
  function isPlatformObject(object) {
    if ((typeof native.isPlatformObject === 'function' && native.isPlatformObject(object)) ||
        object[kHandle] !== undefined || object[kListeners] !== undefined) {
      return true;
    }
    if (platformPrototypes === null) platformPrototypes = collectPlatformPrototypes();
    for (let p = object; p !== null; p = Object.getPrototypeOf(p)) {
      if (platformPrototypes.has(p)) return true;
    }
    return false;
  }

  // The platform objects that can be cloned (the Web's [Serializable] classes, such as CryptoKey).
  // The part that defines such a class registers it here: its prototype, and a function that
  // returns a copy of an instance, or undefined for an object that only looks like one
  const serializable = new Map();
  ctx.serializable = serializable;
  function clonePlatformObject(object, seen) {
    const existing = seen.get(object);
    if (existing !== undefined) return existing;
    for (let p = Object.getPrototypeOf(object); p !== null; p = Object.getPrototypeOf(p)) {
      const copy = serializable.get(p);
      if (copy !== undefined) {
        const result = copy(object);
        // Preserve object identity when the same platform object appears more than once in one clone
        if (result !== undefined) seen.set(object, result);
        return result;
      }
    }
    return undefined;
  }

  define(globalThis, 'structuredClone', function structuredClone(value, options = undefined) {
    if (arguments.length < 1) {
      throw new TypeError('structuredClone: 1 argument required, but only 0 present');
    }
    // transfer is a Web IDL sequence: missing means empty; if given it must be an iterable object
    // (a string is iterable but is not an object, so it is still rejected)
    const transfer = dictionary(options, 'structuredClone').transfer;
    if (transfer !== undefined) {
      if (transfer === null || (typeof transfer !== 'object' && typeof transfer !== 'function') ||
          typeof transfer[Symbol.iterator] !== 'function') {
        throw new TypeError('structuredClone: options.transfer must be an array');
      }
      if (Array.from(transfer).length > 0) {
        throw namedError('DataCloneError',
          'structuredClone: options.transfer is not supported yet; ' +
          'leave it out and the ArrayBuffer is copied instead');
      }
    }
    const seen = new Map();
    return native.structuredClone(value, isPlatformObject,
                                  (message) => namedError('DataCloneError', message),
                                  (object) => clonePlatformObject(object, seen));
  });
})
