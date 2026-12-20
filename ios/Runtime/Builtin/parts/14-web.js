// WebView and Session
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    EventTarget,
    define,
    describeValue,
    extendNativePrototype,
    has,
    kSubscribe,
    native,
    nativeCallAsync,
    toBoolean,
    toNumber,
    toText,
  } = ctx;

  // These are defined in later parts, so forward to them (the original was one big IIFE relying on
  // function hoisting)
  const filePath = (...a) => ctx.filePath(...a);

  // ---------- WebView ----------
  //
  // An upper-layer standard, in the same position as fetch and WebSocket: underneath is WKWebView,
  // but that class isn't exposed. The shape follows Electron:
  //
  //   WebView        A view. Where it goes, its size, showing and hiding use the view's own API
  //   webContents    The web page inside: loading, navigation, events. Method and event names are
  //                  taken from Electron's webContents
  //
  // The only difference from Electron: events are listened to with addEventListener and their data
  // is on the event object (e.errorCode), not passed positionally as in on(name, (event, errorCode)
  // => …), consistent with the other events in this runtime.

  // Back and forward. Electron moved this group from webContents to navigationHistory (the old
  // goBack() and friends are deprecated); the new location is used directly here.
  // Not injected into the global scope: it is only reachable through webContents.navigationHistory
  // ---- Running scripts, preload scripts, messages ----

  // Whether executeJavaScript's code is "one single expression". If so, native wraps it as return
  // (…) and runs it, awaiting the result if it is a Promise; if not (several statements) it runs as
  // a program, takes the last value and doesn't await Promises. NacreWebView.mm explains why there
  // are two ways.
  //
  // The check is done in **the runtime's own engine**: try to build an async function from it, and
  // if that works it is an expression. It only parses, never runs, and the web page takes no part,
  // so a page's Content Security Policy can't block it.
  // Three kinds of beginning are read as statements, the way eval reads them: a leading { is a
  // block, and a leading function / class is a declaration (wrapping it in parentheses would make
  // it an expression, and the name would no longer become a global)
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  function asExpression(code) {
    // Strip trailing semicolons and whitespace and try again: 'fetch(u).then(f);' is the most
    // common form
    const trimmed = code.replace(/[\s;]+$/, '');
    const head = trimmed.trimStart();
    if (head === '' || head[0] === '{' || /^(async\s+function|function|class)\b/.test(head)) {
      return null;
    }
    try {
      new AsyncFunction('return (' + trimmed + '\n)');
      return trimmed;
    } catch (err) {
      return null;
    }
  }

  // Arguments to webContents.send(): first apply the single check used for arbitrary data handed to
  // native (core's 07-plain-data.js).
  // Blocking only functions and Symbols would let JSON silently turn a Date into a string, NaN into
  // null, and replace objects that have toJSON
  function checkSendArgs(args) {
    for (let i = 0; i < args.length; i++) {
      ctx.checkPlainData(args[i], 'send: argument ' + (i + 1), { verb: 'sent', nulls: true });
    }
  }

  // Values crossing the message channel are always passed as JSON. JSON.stringify **silently
  // drops** functions, so check first: whatever can't be carried throws right away, instead of the
  // other side receiving a value with parts missing
  function stringifyForIPC(value, what) {
    return JSON.stringify(value, (key, item) => {
      if (typeof item === 'function' || typeof item === 'symbol') {
        throw new TypeError(what + ': ' + (typeof item) + 's cannot be sent');
      }
      return item;
    });
  }

  // The part injected into the web page: the page's end of the message channel (ipcRenderer,
  // contextBridge), plus the preload script wrapped in a function. **This code runs in the web
  // page, not in this runtime**, so it is written as text; it is written conservatively and doesn't
  // rely on whether the page has changed any of its globals.
  //
  // The ipcRenderer / contextBridge the preload script receives are function parameters, not
  // globals: the page's own scripts can't reach them, only what the preload script exposes on
  // purpose.
  // But this **is not isolation**: the preload script and the page share one environment, so the
  // page can modify the objects it exposes, or bypass it and push messages into the channel
  // directly. Treat received messages as untrusted input
  const IPC_BOOTSTRAP_HEAD = `(function () {
  var handler = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.nacreIPC;
  if (!handler) return;
  var listeners = new Map();
  function encode(what, value) {
    return JSON.stringify(value, function (key, item) {
      if (typeof item === 'function' || typeof item === 'symbol') {
        throw new TypeError(what + ': ' + (typeof item) + 's cannot be sent');
      }
      return item;
    });
  }
  function post(kind, channel, args) {
    return handler.postMessage(encode('ipcRenderer.' + kind, { kind: kind, channel: String(channel), args: args }));
  }
  function add(channel, listener, once) {
    if (typeof listener !== 'function') throw new TypeError('The listener must be a function');
    var name = String(channel);
    if (!listeners.has(name)) listeners.set(name, []);
    listeners.get(name).push({ listener: listener, once: once });
    return ipcRenderer;
  }
  function remove(channel, listener) {
    var list = listeners.get(String(channel));
    if (!list) return ipcRenderer;
    for (var i = 0; i < list.length; i++) {
      if (list[i].listener === listener) { list.splice(i, 1); break; }
    }
    return ipcRenderer;
  }
  var ipcRenderer = {
    send: function (channel) {
      post('send', channel, Array.prototype.slice.call(arguments, 1)).catch(function () {});
    },
    invoke: function (channel) {
      return post('invoke', channel, Array.prototype.slice.call(arguments, 1)).then(function (text) {
        return typeof text === 'string' ? JSON.parse(text) : undefined;
      });
    },
    on: function (channel, listener) { return add(channel, listener, false); },
    addListener: function (channel, listener) { return add(channel, listener, false); },
    once: function (channel, listener) { return add(channel, listener, true); },
    off: remove,
    removeListener: remove,
    removeAllListeners: function (channel) {
      if (channel === undefined) listeners.clear(); else listeners.delete(String(channel));
      return ipcRenderer;
    }
  };
  var contextBridge = {
    exposeInMainWorld: function (key, api) {
      if (key in window) throw new Error('Cannot bind an API on top of an existing property on the window object');
      Object.defineProperty(window, key, { value: api, enumerable: true, writable: false, configurable: false });
    }
  };
  Object.defineProperty(window, '__nacreIPCDeliver', {
    value: function (channel, text) {
      var list = listeners.get(channel);
      if (!list) return;
      var args = JSON.parse(text);
      list.slice().forEach(function (entry) {
        if (entry.once) remove(channel, entry.listener);
        try { entry.listener.apply(null, [{ sender: ipcRenderer }].concat(args)); }
        catch (error) { console.error(error); }
      });
    }
  });
  try {
    (function (ipcRenderer, contextBridge) {
`;
  const IPC_BOOTSTRAP_TAIL = `
    })(ipcRenderer, contextBridge);
  } catch (error) {
    post('preload-error', '', [String(error)]).catch(function () {});
  }
})();`;


  // Forwards the web page's console to the app (the console-message event). Injected into every
  // page and every frame, running before the page's own scripts. Uses Electron's four levels;
  // arguments are joined into one line the way browsers do (%s %d %i %f %o %O %c %% are substituted
  // per format, objects written as JSON). Uncaught exceptions and rejections also send an error,
  // worded the way the Chromium console words them. The original console methods are still called
  // as usual
  const CONSOLE_SCRIPT = `(function () {
  var handler = window.webkit && window.webkit.messageHandlers &&
                window.webkit.messageHandlers.nacreConsole;
  if (!handler) return;
  function text(v) {
    if (typeof v === 'string') return v;
    if (v === undefined) return 'undefined';
    if (v instanceof Error) return v.name + ': ' + v.message;
    if (typeof v === 'object' && v !== null) {
      try { var s = JSON.stringify(v); if (s !== undefined) return s; } catch (e) {}
    }
    return String(v);
  }
  function format(args) {
    var out = [];
    var i = 0;
    if (typeof args[0] === 'string' && args.length > 1) {
      i = 1;
      out.push(args[0].replace(/%([sdifoOc%])/g, function (m, k) {
        if (k === '%') return '%';
        if (i >= args.length) return m;
        var v = args[i++];
        if (k === 'c') return '';
        if (k === 'd' || k === 'i') return String(parseInt(v, 10));
        if (k === 'f') return String(parseFloat(v));
        return text(v);
      }));
    }
    for (; i < args.length; i++) out.push(text(args[i]));
    return out.join(' ');
  }
  // The line that called console: frame 0 of the stack is here, frame 1 the wrapped method, frame 2 the caller
  function where() {
    var lines = String((new Error()).stack || '').split('\\n');
    var line = lines[2] || '';
    var at = line.lastIndexOf('@');
    var m = /^(.*):(\\d+):(\\d+)$/.exec(at >= 0 ? line.slice(at + 1) : line);
    return m ? { source: m[1], line: Number(m[2]) } : { source: '', line: 0 };
  }
  function send(level, message, lineNumber, sourceId) {
    try {
      handler.postMessage(JSON.stringify({
        level: level, message: message, lineNumber: lineNumber, sourceId: sourceId
      }));
    } catch (e) {}
  }
  var levels = { log: 'info', info: 'info', warn: 'warning', error: 'error', debug: 'debug' };
  Object.keys(levels).forEach(function (name) {
    var original = console[name];
    console[name] = function () {
      var w = where();
      send(levels[name], format(Array.prototype.slice.call(arguments)), w.line, w.source);
      if (typeof original === 'function') return original.apply(console, arguments);
    };
  });
  window.addEventListener('error', function (e) {
    var err = e.error;
    var message = err instanceof Error ? err.name + ': ' + err.message : String(e.message || 'Script error.');
    send('error', 'Uncaught ' + message, e.lineno || 0, e.filename || String(location.href));
  });
  window.addEventListener('unhandledrejection', function (e) {
    send('error', 'Uncaught (in promise) ' + text(e.reason), 0, String(location.href));
  });
})();`;

  // webContents -> preload script path (the preload-error event carries it)
  const preloadPaths = new WeakMap();
  // webContents -> Map(channel -> handler), registered by ipc.handle
  const ipcHandlers = new WeakMap();
  // webContents -> its ipc object
  const ipcObjects = new WeakMap();
  const ipcOwners = new WeakMap();   // ipc object -> webContents

  // webContents.ipc. In Electron it is an IpcMain scoped to this page; here there is only the
  // request-response half (handle). One-way messages go through the ipc-message event
  const NativeWebContents = globalThis.WebContents;
  const wcProto = NativeWebContents.prototype;
  const wcGetPartition = wcProto.__getPartition;
  const wcIpcReply = wcProto.__ipcReply;
  const wcCanGoBack = wcProto.__canGoBack;
  const wcCanGoForward = wcProto.__canGoForward;
  const wcGoBack = wcProto.__goBack;
  const wcGoForward = wcProto.__goForward;
  const wcSend = wcProto.__send;
  for (const k of [
    '__getPartition', '__ipcReply', '__canGoBack', '__canGoForward', '__goBack', '__goForward',
    '__send',
  ]) {
    delete wcProto[k];
  }

  class WebContentsIPC {
    constructor(contents) {
      if (contents === undefined || native.handleOf(contents) === undefined) {
        throw new TypeError('Illegal constructor: this object is created by the runtime, not by new');
      }
      ipcOwners.set(this, contents);
    }
    /**
     * Registers a handler for a channel. Its return value is the result of ipcRenderer.invoke in
     * the page
     */
    handle(channel, listener) {
      if (typeof listener !== 'function') {
        throw new TypeError('handle: the listener must be a function, got ' + describeValue(listener));
      }
      const contents = ipcOwners.get(this);
      let table = ipcHandlers.get(contents);
      if (table === undefined) { table = new Map(); ipcHandlers.set(contents, table); }
      const name = toText(channel);
      if (table.has(name)) {
        throw new Error("Attempted to register a second handler for '" + name + "'");
      }
      table.set(name, listener);
    }
    /** Removes a channel's handler. No error if none was registered */
    removeHandler(channel) {
      const table = ipcHandlers.get(ipcOwners.get(this));
      if (table !== undefined) table.delete(toText(channel));
    }
  }

  // The page called invoke once. Find the handler, wait for its result, send the reply.
  // **Reply no matter which path is taken**: otherwise the Promise in the page hangs forever
  function answerInvoke(contents, payload) {
    const { id, channel, args } = payload;
    const reply = (ok, value) => {
      // The page may have been destroyed while waiting for the result; then the reply has nowhere
      // to go, ignore it
      try { wcIpcReply.call(contents, id, ok, value); } catch (err) { /* destroyed */ }
    };
    const fail = (err) => reply(false, "Error invoking remote method '" + channel + "': " + err);
    const table = ipcHandlers.get(contents);
    const listener = table === undefined ? undefined : table.get(channel);
    if (listener === undefined) {
      fail(new Error("No handler registered for '" + channel + "'"));
      return;
    }
    Promise.resolve()
      .then(() => listener({ sender: contents }, ...args))
      .then((result) => {
        reply(true, result === undefined ? null : stringifyForIPC(result, 'ipc.handle'));
      })
      .catch(fail);
  }

  const historyContents = new WeakMap();   // NavigationHistory -> WebContents
  class NavigationHistory {
    constructor(contents) {
      if (contents === undefined || native.handleOf(contents) === undefined) {
        throw new TypeError('Illegal constructor: NavigationHistory is created ' +
                            'by the runtime, not by new');
      }
      historyContents.set(this, contents);
    }
    canGoBack() { return wcCanGoBack.call(historyContents.get(this)); }
    canGoForward() { return wcCanGoForward.call(historyContents.get(this)); }
    /** A no-op when it can't go back */
    goBack() { wcGoBack.call(historyContents.get(this)); }
    goForward() { wcGoForward.call(historyContents.get(this)); }
  }
  const contentsHistory = new WeakMap();   // WebContents -> NavigationHistory

  const WebContentsClass = NativeWebContents;
  extendNativePrototype(NativeWebContents, class {
    loadURL(url, options) {
      const o = options == null ? {} : options;
      const base = has(o, 'baseURLForDataURL') ? toText(o.baseURLForDataURL) : null;
      const loading = nativeCallAsync(this, 'loadURL', [toText(url), base]).then(() => undefined);
      loading.catch(() => {});
      return loading;
    }
    loadFile(filePath, options) {
      const o = options == null ? {} : options;
      let search = '';
      if (has(o, 'search')) {
        search = toText(o.search);
      } else if (has(o, 'query')) {
        search = new globalThis.URLSearchParams(o.query).toString();
      }
      if (search !== '' && search[0] !== '?') search = '?' + search;
      let hash = has(o, 'hash') ? toText(o.hash) : '';
      if (hash !== '' && hash[0] !== '#') hash = '#' + hash;
      const loading = nativeCallAsync(this, 'loadFile', [toText(filePath), search + hash])
        .then(() => undefined);
      loading.catch(() => {});
      return loading;
    }
    executeJavaScript(code) {
      const text = toText(code);
      const expression = asExpression(text);
      return nativeCallAsync(this, 'executeJavaScript',
                             expression === null ? [text, false] : [expression, true])
        .then((result) => (typeof result.json === 'string' ? JSON.parse(result.json) : result.value));
    }
    send(channel, ...args) {
      checkSendArgs(args);
      wcSend.call(this, toText(channel), JSON.stringify(args));
    }
    get session() { return sessionFor(wcGetPartition.call(this)); }
    get ipc() {
      let ipc = ipcObjects.get(this);
      if (ipc === undefined) {
        ipc = new WebContentsIPC(this);
        ipcObjects.set(this, ipc);
      }
      return ipc;
    }
    get navigationHistory() {
      let history = contentsHistory.get(this);
      if (history === undefined) {
        history = new NavigationHistory(this);
        contentsHistory.set(this, history);
      }
      return history;
    }
  });

  const NativeWebView = globalThis.WebView;
  const nativeReadPreload = NativeWebView.__readPreload;
  delete NativeWebView.__readPreload;

  const ProxiedWebView = new Proxy(NativeWebView, {
    construct(target, args, newTarget) {
      const options = args[0];
      const prefs = (options == null || options.webPreferences == null)
        ? {} : options.webPreferences;
      const checked = {};
      if (has(prefs, 'partition')) checked.partition = toText(prefs.partition);
      if (has(prefs, 'javascript')) checked.javascript = toBoolean(prefs.javascript);
      checked.consoleScript = CONSOLE_SCRIPT;
      let preloadPath = null;
      if (has(prefs, 'preload')) {
        preloadPath = toText(prefs.preload);
        const source = nativeReadPreload.call(NativeWebView, preloadPath);
        try {
          new Function('ipcRenderer', 'contextBridge', source);
        } catch (err) {
          throw new SyntaxError('preload ' + preloadPath + ': ' + (err && err.message));
        }
        checked.preloadScript = IPC_BOOTSTRAP_HEAD + source + IPC_BOOTSTRAP_TAIL;
      }
      const view = Reflect.construct(target, [checked], newTarget);
      if (preloadPath !== null) preloadPaths.set(view.webContents, preloadPath);
      return view;
    },
  });
  define(globalThis, 'WebView', ProxiedWebView);

  // ---------- Session: cookies and clearing data ----------
  //
  // A web page's data (cookies, localStorage, caches) is stored by partition. One partition is one
  // Session, shaped after Electron:
  //
  //   session.defaultSession / session.fromPartition(name)   no web page needed first
  //   webContents.session                                    the one this page uses
  //   ses.cookies.get / set / remove, the 'changed' event
  //   ses.clearStorageData({ storages, origin })
  //
  // The same partition is always the same Session object (in Electron too), so comparing them with
  // === works. The objects live until the process ends.
  const NativeSession = globalThis.Session;
  const sessionFromPartition = NativeSession.__fromPartition;
  const sessionObserveCookies = NativeSession.prototype.__observeCookies;
  delete NativeSession.__fromPartition;
  delete NativeSession.prototype.__observeCookies;

  const sessionCache = new Map();          // partition name -> Session
  const sessionCookies = new WeakMap();    // Session -> its Cookies
  const cookiesOwner = new WeakMap();      // Cookies -> Session
  function sessionFor(partition) {
    let key = toText(partition);
    if (key === 'persist:') key = '';
    let found = sessionCache.get(key);
    if (found === undefined) {
      found = sessionFromPartition.call(NativeSession, key);
      sessionCache.set(key, found);
    }
    return found;
  }

  // Splits an http / https address into the three parts used to filter cookies. Other protocols
  // aren't accepted
  function cookieURL(text, what) {
    let url;
    try {
      url = new globalThis.URL(text);
    } catch (err) {
      throw new TypeError(what + ': the url is invalid');
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      throw new TypeError(what + ': the url must be http or https');
    }
    return { host: url.hostname, path: url.pathname || '/', secure: url.protocol === 'https:' };
  }
  const withoutDot = (domain) => (domain[0] === '.' ? domain.slice(1) : domain);
  // Whether this cookie is sent to this host. hostOnly cookies only match the exact same host
  function cookieGoesToHost(cookie, host) {
    const domain = withoutDot(cookie.domain);
    return host === domain || (!cookie.hostOnly && host.endsWith('.' + domain));
  }
  // Path matching per RFC 6265: identical, or underneath it
  function cookieCoversPath(cookiePath, urlPath) {
    if (cookiePath === urlPath) return true;
    if (!urlPath.startsWith(cookiePath)) return false;
    return cookiePath.endsWith('/') || urlPath[cookiePath.length] === '/';
  }
  // The one native gives is a dictionary with no fixed member order. Rebuild it in a fixed order so
  // it prints the same every time
  function tidyCookie(raw) {
    const cookie = {
      name: raw.name, value: raw.value, domain: raw.domain, hostOnly: raw.hostOnly,
      path: raw.path, secure: raw.secure, httpOnly: raw.httpOnly, session: raw.session,
    };
    if (raw.expirationDate !== undefined) cookie.expirationDate = raw.expirationDate;
    cookie.sameSite = raw.sameSite;
    return cookie;
  }
  const SAME_SITE_VALUES = ['unspecified', 'no_restriction', 'lax', 'strict'];

  // ses.cookies. It is an EventTarget: the 'changed' event. Not injected into the global scope,
  // only reachable from a session. The methods are all async, so bad arguments give "a rejected
  // Promise" rather than throwing right away; all Promise-returning APIs behave like that
  class Cookies extends EventTarget {
    constructor(owner) {
      super();
      if (owner === undefined || native.handleOf(owner) === undefined) {
        throw new TypeError('Illegal constructor: Cookies is created by the runtime, not by new');
      }
      cookiesOwner.set(this, owner);
    }
    [kSubscribe](type, on) {
      if (type !== 'changed') return;
      sessionObserveCookies.call(cookiesOwner.get(this), on);
    }
    /**
     * Reads. The system only offers "read everything", so the conditions in filter are applied
     * here.
     * Conditions follow Electron: url, name, domain, path, secure, session, httpOnly
     */
    async get(filter) {
      const f = filter == null ? {} : filter;
      // url given as an empty string is the same as not given (in Electron's words, empty means
      // every address)
      const target = has(f, 'url') && toText(f.url) !== ''
        ? cookieURL(toText(f.url), 'cookies.get') : null;
      const raw = await nativeCallAsync(cookiesOwner.get(this), 'cookiesGet', []);
      return raw.map(tidyCookie).filter((cookie) => {
        if (target !== null) {
          // The ones a request to this address would carry: right host, right path, secure ones
          // only for https
          if (!cookieGoesToHost(cookie, target.host)) return false;
          if (!cookieCoversPath(cookie.path, target.path)) return false;
          if (cookie.secure && !target.secure) return false;
        }
        if (has(f, 'name') && cookie.name !== toText(f.name)) return false;
        if (has(f, 'domain')) {
          // For this domain or its subdomains
          const want = withoutDot(toText(f.domain));
          const have = withoutDot(cookie.domain);
          if (have !== want && !have.endsWith('.' + want)) return false;
        }
        if (has(f, 'path') && cookie.path !== toText(f.path)) return false;
        if (has(f, 'secure') && cookie.secure !== toBoolean(f.secure)) return false;
        if (has(f, 'session') && cookie.session !== toBoolean(f.session)) return false;
        if (has(f, 'httpOnly') && cookie.httpOnly !== toBoolean(f.httpOnly)) return false;
        return true;
      });
    }
    /**
     * Writes one. url is required and decides whom the cookie belongs to; one with the same name,
     * domain and path is overwritten.
     * Without expirationDate it is a session cookie, gone when the app restarts
     */
    async set(details) {
      if (details == null || typeof details !== 'object') {
        throw new TypeError('cookies.set needs a details object, got ' + describeValue(details));
      }
      cookieURL(toText(details.url), 'cookies.set');
      const out = {
        name: toText(details.name),
        value: toText(details.value),
        url: toText(details.url),
        path: has(details, 'path') && toText(details.path) !== '' ? toText(details.path) : '/',
        secure: toBoolean(details.secure),
        httpOnly: toBoolean(details.httpOnly),
      };
      if (has(details, 'domain') && toText(details.domain) !== '') {
        // If domain is given, add the leading dot: it then applies to subdomains too. Without it,
        // it belongs only to url's host
        const domain = toText(details.domain);
        out.domain = domain[0] === '.' ? domain : '.' + domain;
      }
      if (has(details, 'expirationDate')) {
        out.expirationDate = toNumber(details.expirationDate, 'expirationDate');
      }
      if (has(details, 'sameSite')) {
        const sameSite = toText(details.sameSite);
        if (!SAME_SITE_VALUES.includes(sameSite)) {
          throw new TypeError('sameSite has no value "' + sameSite + '"; expected one of: ' +
                              SAME_SITE_VALUES.join(' / '));
        }
        // On the system side the other two both mean "don't set this attribute"
        if (sameSite === 'lax' || sameSite === 'strict') out.sameSite = sameSite;
      }
      await nativeCallAsync(cookiesOwner.get(this), 'cookiesSet', [out]);
    }
    /** Removes the cookie with this name under this address. Nothing happens if there is none */
    async remove(url, name) {
      const target = cookieURL(toText(url), 'cookies.remove');
      const wanted = toText(name);
      const raw = await nativeCallAsync(cookiesOwner.get(this), 'cookiesGet', []);
      // One difference from get's url condition: secure isn't checked here. The target is the
      // cookie under this address, whether or not it was originally https-only
      const doomed = raw.filter((cookie) => cookie.name === wanted &&
                                            cookieGoesToHost(cookie, target.host) &&
                                            cookieCoversPath(cookie.path, target.path));
      if (doomed.length === 0) return;
      await nativeCallAsync(cookiesOwner.get(this), 'cookiesDelete',
                            [doomed.map((c) => ({ name: c.name, domain: c.domain, path: c.path }))]);
    }
  }

  extendNativePrototype(NativeSession, class {
    /** This partition's cookies. Every read returns the same object */
    get cookies() {
      let jar = sessionCookies.get(this);
      if (jar === undefined) {
        jar = new Cookies(this);
        sessionCookies.set(this, jar);
      }
      return jar;
    }
    /**
     * Clears data. With nothing given, the whole partition is cleared (caches included).
     *   storages   only clear these kinds: cookies, localstorage, indexdb…
     *   origin     only clear this site's data. The system keys it by domain, regardless of
     *              protocol and port
     */
    async clearStorageData(options) {
      const o = options == null ? {} : options;
      let storages = null;
      if (has(o, 'storages')) {
        if (o.storages === null || typeof o.storages[Symbol.iterator] !== 'function' ||
            typeof o.storages === 'string') {
          throw new TypeError('clearStorageData: storages must be an array, got ' +
                              describeValue(o.storages));
        }
        storages = Array.from(o.storages, (item) => toText(item));
      }
      let host = null;
      if (has(o, 'origin')) {
        try {
          host = new globalThis.URL(toText(o.origin)).hostname;
        } catch (err) {
          host = '';
        }
        if (host === '') throw new TypeError('clearStorageData: the origin is invalid');
      }
      await nativeCallAsync(this, 'clearData', [storages, host]);
    }
  });

  // The global session. In Electron it is a module (require('electron').session); here it is a
  // global object like application and performance
  define(globalThis, 'session', Object.freeze({
    /** The default one: used by every web page that doesn't specify partition */
    get defaultSession() { return sessionFor(''); },
    /** The one for a given partition. Written the same way as webPreferences.partition */
    fromPartition(partition) { return sessionFor(partition); },
  }));


  // What this part provides to the others
  Object.assign(ctx, { WebContentsClass, answerInvoke, preloadPaths, sessionCookies });
})
