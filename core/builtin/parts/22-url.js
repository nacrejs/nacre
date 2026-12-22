// URL / URLSearchParams / Headers
//
// This is one part of the built-in script: the whole file is one function expression; the runtime
// compiles and runs the parts in file-name order and calls each function once with the shared ctx.
(function (ctx) {
  'use strict';

  const { define, native } = ctx;

  const kReparse = Symbol('url.reparse');

  // ---------- URL ----------
  //
  // Parsing is native (native.parseURL), and each platform brings its own parser. Where that parser
  // differs from the WHATWG URL standard (iOS uses NSURLComponents, which follows RFC 3986), the
  // native side makes up for it: lowercasing the host, removing default ports, normalizing dot
  // segments. What cannot be made up for (IDN to punycode on iOS) is documented.
  //
  // Having no base is not laziness: we do not load JS over HTTP and there is no location, so
  // relative URLs have nothing to resolve against, and inventing a base would only make the errors
  // harder to spot.

  // Normalization (lowercasing, default ports, dot segments) is all done in the native layer; this
  // only decodes. There are two reasons for moving it down: native standardizedURL is faster than a
  // loop written in JS, and more correct - a hand-written version easily collapses '//double' into
  // '/double'.
  function parseURLParts(input, base) {
    const json = native.parseURL(String(input), base === undefined ? '' : String(base));
    return json === undefined ? null : JSON.parse(json);
  }

  function serializeURL(p) {
    let out = p.protocol + '//';
    if (p.username) {
      out += p.username;
      if (p.password) out += ':' + p.password;
      out += '@';
    }
    return out + p.host + p.pathname + p.search + p.hash;
  }

  const kParts = Symbol('url.parts');
  const kParams = Symbol('url.searchParams');

  const URL = define(globalThis, 'URL', class URL {
    constructor(url, base) {
      const p = parseURLParts(url, base);
      if (p === null) {
        throw new TypeError(
          base === undefined
            ? 'Invalid URL: ' + JSON.stringify(String(url)) +
              '. Without a base it must be absolute: this runtime does not load over HTTP, so there is no location'
            : 'Invalid URL: ' + JSON.stringify(String(url)) +
              ' (base ' + JSON.stringify(String(base)) + ')');
      }
      this[kParts] = p;
      this[kParams] = null;   // created on first use, then bound to search in both directions
    }
    // Changing any part rebuilds and reparses the whole thing, so normalization stays consistent
    [kReparse](patch) {
      const p = Object.assign({}, this[kParts], patch);
      const reparsed = parseURLParts(serializeURL(p));
      if (reparsed !== null) this[kParts] = reparsed;
    }
    get href() { return serializeURL(this[kParts]); }
    set href(v) {
      const p = parseURLParts(v);
      if (p === null) throw new TypeError('Invalid URL: ' + JSON.stringify(String(v)));
      this[kParts] = p;
      if (this[kParams]) syncParams(this[kParams], p.search);
    }
    get origin() { return this[kParts].origin; }
    get protocol() { return this[kParts].protocol; }
    set protocol(v) {
      const t = String(v);
      this[kReparse]({ protocol: t.endsWith(':') ? t : t + ':' });
    }
    get username() { return this[kParts].username; }
    set username(v) { this[kReparse]({ username: String(v) }); }
    get password() { return this[kParts].password; }
    set password(v) { this[kReparse]({ password: String(v) }); }
    get host() { return this[kParts].host; }
    set host(v) { this[kReparse]({ host: String(v) }); }
    get hostname() { return this[kParts].hostname; }
    set hostname(v) {
      const p = this[kParts];
      this[kReparse]({ host: p.port ? String(v) + ':' + p.port : String(v) });
    }
    get port() { return this[kParts].port; }
    set port(v) {
      const t = String(v);
      this[kReparse]({ host: t ? this[kParts].hostname + ':' + t : this[kParts].hostname });
    }
    get pathname() { return this[kParts].pathname; }
    set pathname(v) {
      const t = String(v);
      this[kReparse]({ pathname: t.startsWith('/') ? t : '/' + t });
    }
    get search() { return this[kParts].search; }
    set search(v) {
      const t = String(v);
      this[kParts].search = t === '' || t === '?' ? '' : (t.startsWith('?') ? t : '?' + t);
      if (this[kParams]) syncParams(this[kParams], this[kParts].search);
    }
    get searchParams() {
      if (!this[kParams]) {
        this[kParams] = new URLSearchParams(this[kParts].search);
        this[kParams][kOwnerURL] = this;
      }
      return this[kParams];
    }
    get hash() { return this[kParts].hash; }
    set hash(v) {
      const t = String(v);
      this[kParts].hash = t === '' || t === '#' ? '' : (t.startsWith('#') ? t : '#' + t);
    }
    toString() { return this.href; }
    toJSON() { return this.href; }
    // Parsing that does not throw, saving a try/catch. A later WHATWG addition, very handy
    static canParse(url, base) { return parseURLParts(url, base) !== null; }
    static parse(url, base) {
      const p = parseURLParts(url, base);
      if (p === null) return null;
      const u = Object.create(URL.prototype);
      u[kParts] = p;
      u[kParams] = null;
      return u;
    }
  });

  // ---------- URLSearchParams ----------
  //
  // Pure JS: it is just an ordered list of key-value pairs plus the
  // application/x-www-form-urlencoded encoding rules, no native needed. Note that this encoding
  // differs from the rest of the URL - a space is '+'.

  const kPairs = Symbol('params.pairs');
  const kOwnerURL = Symbol('params.owner');

  function encodeFormComponent(text) {
    return encodeURIComponent(text)
      .replace(/%20/g, '+')
      .replace(/[!'()~]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
  }
  const utf8DecodeState = new Uint8Array(5);

  function hexDigit(code) {
    if (code >= 48 && code <= 57) return code - 48;         // 0-9
    if (code >= 65 && code <= 70) return code - 55;         // A-F
    if (code >= 97 && code <= 102) return code - 87;        // a-f
    return -1;
  }

  function decodeFormComponent(text) {
    const input = text.replace(/\+/g, ' ');
    if (!input.includes('%')) return input;
    const bytes = [];
    let start = 0;
    for (let i = 0; i < input.length; i++) {
      if (input.charCodeAt(i) !== 37 || i + 2 >= input.length) continue;
      const hi = hexDigit(input.charCodeAt(i + 1));
      const lo = hexDigit(input.charCodeAt(i + 2));
      if (hi < 0 || lo < 0) continue;
      if (i > start) {
        for (const b of native.utf8Encode(input.slice(start, i))) bytes.push(b);
      }
      bytes.push((hi << 4) | lo);
      i += 2;
      start = i + 1;
    }
    if (start < input.length) {
      for (const b of native.utf8Encode(input.slice(start))) bytes.push(b);
    }
    utf8DecodeState.fill(0);
    return native.utf8Decode(new Uint8Array(bytes), utf8DecodeState, 2);
  }
  function parsePairs(init) {
    const out = [];
    let text = String(init);
    if (text.startsWith('?')) text = text.slice(1);
    if (text === '') return out;
    for (const part of text.split('&')) {
      if (part === '') continue;
      const i = part.indexOf('=');
      if (i < 0) out.push([decodeFormComponent(part), '']);
      else out.push([decodeFormComponent(part.slice(0, i)), decodeFormComponent(part.slice(i + 1))]);
    }
    return out;
  }
  // When the params change, sync the owning URL's search (WHATWG requires two-way binding)
  function flushParams(params) {
    const url = params[kOwnerURL];
    if (!url) return;
    const text = params.toString();
    url[kParts].search = text === '' ? '' : '?' + text;
  }
  function syncParams(params, search) {
    params[kPairs] = parsePairs(search);
  }

  const URLSearchParams = define(globalThis, 'URLSearchParams',
    class URLSearchParams {
      constructor(init) {
        this[kOwnerURL] = null;
        if (init === undefined || init === null) { this[kPairs] = []; return; }
        if (typeof init === 'string') { this[kPairs] = parsePairs(init); return; }
        if (init instanceof URLSearchParams) {
          this[kPairs] = init[kPairs].map((pair) => [pair[0], pair[1]]);
          return;
        }
        if (Array.isArray(init)) {
          this[kPairs] = init.map((pair) => {
            if (!Array.isArray(pair) || pair.length !== 2) {
              throw new TypeError('URLSearchParams in array form needs every entry to be [name, value]');
            }
            return [String(pair[0]), String(pair[1])];
          });
          return;
        }
        this[kPairs] = Object.entries(init).map(([k, v]) => [String(k), String(v)]);
      }
      get size() { return this[kPairs].length; }
      append(name, value) {
        this[kPairs].push([String(name), String(value)]);
        flushParams(this);
      }
      delete(name, value) {
        const n = String(name);
        const hasValue = value !== undefined;
        const v = hasValue ? String(value) : null;
        this[kPairs] = this[kPairs].filter(
          (pair) => !(pair[0] === n && (!hasValue || pair[1] === v)));
        flushParams(this);
      }
      get(name) {
        const n = String(name);
        for (const pair of this[kPairs]) if (pair[0] === n) return pair[1];
        return null;
      }
      getAll(name) {
        const n = String(name);
        return this[kPairs].filter((pair) => pair[0] === n).map((pair) => pair[1]);
      }
      has(name, value) {
        const n = String(name);
        const hasValue = value !== undefined;
        const v = hasValue ? String(value) : null;
        return this[kPairs].some(
          (pair) => pair[0] === n && (!hasValue || pair[1] === v));
      }
      // set semantics: replace the first entry with this name, remove the other entries with this
      // name, keep the position
      set(name, value) {
        const n = String(name);
        const v = String(value);
        let placed = false;
        const out = [];
        for (const pair of this[kPairs]) {
          if (pair[0] !== n) { out.push(pair); continue; }
          if (placed) continue;
          out.push([n, v]);
          placed = true;
        }
        if (!placed) out.push([n, v]);
        this[kPairs] = out;
        flushParams(this);
      }
      sort() {
        // Sorted by name, keeping the original order between equal names (the spec requires a
        // stable sort)
        this[kPairs] = this[kPairs]
          .map((pair, i) => [pair, i])
          .sort((a, b) => (a[0][0] < b[0][0] ? -1 : a[0][0] > b[0][0] ? 1 : a[1] - b[1]))
          .map(([pair]) => pair);
        flushParams(this);
      }
      forEach(callback, thisArg) {
        for (const [k, v] of this[kPairs].slice()) callback.call(thisArg, v, k, this);
      }
      *keys() { for (const pair of this[kPairs].slice()) yield pair[0]; }
      *values() { for (const pair of this[kPairs].slice()) yield pair[1]; }
      *entries() { for (const pair of this[kPairs].slice()) yield [pair[0], pair[1]]; }
      [Symbol.iterator]() { return this.entries(); }
      toString() {
        return this[kPairs]
          .map(([k, v]) => encodeFormComponent(k) + '=' + encodeFormComponent(v))
          .join('&');
      }
    });

  // ---------- Headers ----------
  //
  // Pure JS. Names are case-insensitive (always stored in lowercase internally), and multiple
  // values for the same name are joined with ', ', except Set-Cookie - it cannot be joined, so
  // getSetCookie() returns it separately as an array.
  //
  // No forbidden header check: browsers forbid JS from setting Host / Cookie / Origin
  // to keep untrusted pages from forging requests. Our JS has the same standing as native code
  // (the browser security model is not copied), so there is nothing to guard against, and blocking
  // would only get in the way of legitimate uses.

  const kHeaderMap = Symbol('headers.map');   // lowercase name -> [value, value, ...]

  function normalizeHeaderName(name) {
    const n = String(name);
    // HTTP token rules: these characters are not allowed in header names
    if (n === '' || /[^!#$%&'*+\-.^_`|~0-9A-Za-z]/.test(n)) {
      throw new TypeError('Invalid header name: ' + JSON.stringify(n));
    }
    return n.toLowerCase();
  }
  function normalizeHeaderValue(value) {
    // Leading and trailing whitespace is removed; NUL / CR / LF in the middle would split the
    // message and must be rejected
    const v = String(value).replace(/^[\t\n\r ]+|[\t\n\r ]+$/g, '');
    if (/[\0\r\n]/.test(v)) {
      throw new TypeError('Header value cannot contain NUL, CR or LF');
    }
    return v;
  }

  define(globalThis, 'Headers', class Headers {
    constructor(init) {
      this[kHeaderMap] = new Map();
      if (init === undefined || init === null) return;
      if (init instanceof Headers) {
        for (const [k, list] of init[kHeaderMap]) this[kHeaderMap].set(k, list.slice());
        return;
      }
      const pairs = Array.isArray(init) ? init : Object.entries(init);
      for (const pair of pairs) {
        if (!Array.isArray(pair) || pair.length !== 2) {
          throw new TypeError('Headers in array form needs every entry to be [name, value]');
        }
        this.append(pair[0], pair[1]);
      }
    }
    append(name, value) {
      const k = normalizeHeaderName(name);
      const v = normalizeHeaderValue(value);
      const list = this[kHeaderMap].get(k);
      if (list) list.push(v); else this[kHeaderMap].set(k, [v]);
    }
    set(name, value) {
      this[kHeaderMap].set(normalizeHeaderName(name), [normalizeHeaderValue(value)]);
    }
    delete(name) { this[kHeaderMap].delete(normalizeHeaderName(name)); }
    has(name) { return this[kHeaderMap].has(normalizeHeaderName(name)); }
    // Multiple values are joined into one string, which is the Web's semantics; only Set-Cookie
    // gives the raw multiple values
    get(name) {
      const list = this[kHeaderMap].get(normalizeHeaderName(name));
      return list ? list.join(', ') : null;
    }
    getSetCookie() { return (this[kHeaderMap].get('set-cookie') || []).slice(); }
    // Iteration is sorted by name, and Set-Cookie is not joined - the spec specifies this
    // deliberately
    *entries() {
      for (const k of Array.from(this[kHeaderMap].keys()).sort()) {
        const list = this[kHeaderMap].get(k);
        if (k === 'set-cookie') { for (const v of list) yield [k, v]; }
        else yield [k, list.join(', ')];
      }
    }
    *keys() { for (const [k] of this.entries()) yield k; }
    *values() { for (const [, v] of this.entries()) yield v; }
    [Symbol.iterator]() { return this.entries(); }
    forEach(callback, thisArg) {
      for (const [k, v] of this.entries()) callback.call(thisArg, v, k, this);
    }
  });

  // What this part provides
  Object.assign(ctx, { URL, URLSearchParams });
})
