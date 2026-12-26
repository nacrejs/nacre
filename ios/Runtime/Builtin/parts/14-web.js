// Native WebKit JS glue:
//   - WKWebView loadRequest / loadFileURL / loadHTMLString URL & Request adapters, evaluateJavaScript
//   - WKUserContentController @scriptmessage handler
//   - NSHTTPCookie constructor adapter (Date / URL -> native ms / string)
//   - WKWebsiteDataStore removeDataOfTypes & WKHTTPCookieStore async methods
(function (ctx) {
  'use strict';

  const {
    define,
    dispatchEventOn,
    extendNativePrototype,
    nativeCallAsync,
  } = ctx;

  function toURLString(input, what) {
    if (typeof input === 'string') return input;
    if (input instanceof globalThis.URL) return input.href;
    throw new TypeError(what + ': expected a URL string or URL object');
  }

  // ---- WKWebView ----
  const NativeWKWebView = globalThis.WKWebView;
  const wvProto = NativeWKWebView.prototype;
  const loadRequestRaw = wvProto.__loadRequestRaw;
  const loadFileURLRaw = wvProto.__loadFileURLRaw;
  const loadHTMLStringRaw = wvProto.__loadHTMLStringRaw;
  delete wvProto.__loadRequestRaw;
  delete wvProto.__loadFileURLRaw;
  delete wvProto.__loadHTMLStringRaw;

  extendNativePrototype(NativeWKWebView, class {
    loadRequest(request) {
      if (request instanceof globalThis.Request) {
        const headers = [];
        request.headers.forEach((v, k) => { headers.push([k, v]); });
        loadRequestRaw.call(this, request.url, request.method, JSON.stringify(headers));
        return;
      }
      loadRequestRaw.call(this, toURLString(request, 'loadRequest'), undefined, undefined);
    }
    loadFileURL(url, options) {
      if (options === null || typeof options !== 'object' ||
          options.allowingReadAccessToURL === undefined) {
        throw new TypeError('loadFileURL: options.allowingReadAccessToURL is required');
      }
      loadFileURLRaw.call(this, toURLString(url, 'loadFileURL'),
                          toURLString(options.allowingReadAccessToURL, 'loadFileURL'));
    }
    loadHTMLString(string, options) {
      let baseURL;
      if (options !== undefined && options !== null) {
        if (typeof options !== 'object') {
          throw new TypeError('loadHTMLString: options must be an object');
        }
        if (options.baseURL !== undefined && options.baseURL !== null) {
          baseURL = toURLString(options.baseURL, 'loadHTMLString');
        }
      }
      loadHTMLStringRaw.call(this, string, baseURL);
    }
    evaluateJavaScript(javaScriptString) {
      if (typeof javaScriptString !== 'string') {
        return Promise.reject(new TypeError('evaluateJavaScript: javaScriptString must be a string'));
      }
      return nativeCallAsync(this, 'evaluateJavaScript', [javaScriptString])
        .then((res) => (res && 'value' in res ? res.value : undefined));
    }
  });

  // ---- WKUserContentController ----
  const NativeUCC = globalThis.WKUserContentController;
  const origAddScriptMessageHandler = NativeUCC.prototype.addScriptMessageHandler;
  const takeScriptWebView = NativeUCC.prototype.__takeScriptWebView;
  delete NativeUCC.prototype.__takeScriptWebView;
  let scriptHandlerRegistered = false;

  extendNativePrototype(NativeUCC, class {
    addScriptMessageHandler(name) {
      if (!scriptHandlerRegistered) {
        scriptHandlerRegistered = true;
        ctx.internalEventHandlers.set('@scriptmessage', (ucc, payload) => {
          if (!payload || typeof payload !== 'object') return;
          const webView = takeScriptWebView.call(ucc, payload.token || 0);
          dispatchEventOn(ucc, new globalThis.WKScriptMessageEvent('scriptmessage', {
            name: payload.name,
            body: payload.body,
            webView,
            isMainFrame: payload.isMainFrame,
          }));
        });
      }
      origAddScriptMessageHandler.call(this, name);
    }
  });

  // ---- NSHTTPCookie ----
  const NativeCookie = globalThis.NSHTTPCookie;
  const ProxiedCookie = new Proxy(NativeCookie, {
    construct(_target, args, newTarget) {
      const raw = args[0];
      if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
        throw new TypeError('NSHTTPCookie: properties must be an object');
      }
      const normalized = { ...raw };
      if (raw.originURL !== undefined && raw.originURL !== null) {
        normalized.originURL = toURLString(raw.originURL, 'NSHTTPCookie');
      }
      if (raw.expiresDate !== undefined && raw.expiresDate !== null) {
        if (!(raw.expiresDate instanceof Date) || !Number.isFinite(raw.expiresDate.getTime())) {
          throw new TypeError('NSHTTPCookie: expiresDate must be a valid Date');
        }
        normalized.__expiresMs = raw.expiresDate.getTime();
      }
      return Reflect.construct(NativeCookie, [normalized], newTarget);
    },
  });
  define(globalThis, 'NSHTTPCookie', ProxiedCookie);

  // ---- WKWebsiteDataStore ----
  extendNativePrototype(globalThis.WKWebsiteDataStore, class {
    removeDataOfTypes(dataTypes, options) {
      if (!Array.isArray(dataTypes)) {
        return Promise.reject(
          new TypeError('removeDataOfTypes: dataTypes must be an array of strings'));
      }
      let ms;
      if (options !== undefined && options !== null) {
        if (typeof options !== 'object') {
          return Promise.reject(new TypeError('removeDataOfTypes: options must be an object'));
        }
        if (options.modifiedSince !== undefined && options.modifiedSince !== null) {
          if (!(options.modifiedSince instanceof Date) ||
              !Number.isFinite(options.modifiedSince.getTime())) {
            return Promise.reject(
              new TypeError('removeDataOfTypes: modifiedSince must be a valid Date'));
          }
          ms = options.modifiedSince.getTime();
        }
      }
      return nativeCallAsync(this, 'removeDataOfTypes', [dataTypes, ms]).then(() => undefined);
    }
  });

  // ---- WKHTTPCookieStore ----
  const NativeCookieStore = globalThis.WKHTTPCookieStore;
  const takeCookies = NativeCookieStore.prototype.__takeCookies;
  delete NativeCookieStore.prototype.__takeCookies;

  extendNativePrototype(NativeCookieStore, class {
    getAllCookies() {
      return nativeCallAsync(this, 'getAllCookies', [])
        .then((token) => takeCookies.call(this, token));
    }
    setCookie(cookie) {
      if (!(cookie instanceof globalThis.NSHTTPCookie)) {
        return Promise.reject(new TypeError('setCookie: cookie must be an NSHTTPCookie'));
      }
      return nativeCallAsync(this, 'setCookie', [cookie]).then(() => undefined);
    }
    deleteCookie(cookie) {
      if (!(cookie instanceof globalThis.NSHTTPCookie)) {
        return Promise.reject(new TypeError('deleteCookie: cookie must be an NSHTTPCookie'));
      }
      return nativeCallAsync(this, 'deleteCookie', [cookie]).then(() => undefined);
    }
  });
})
