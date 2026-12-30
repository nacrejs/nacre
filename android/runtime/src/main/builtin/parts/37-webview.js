// Pure-native android.webkit bindings: WebView, WebSettings, CookieManager, WebStorage,
// WebBackForwardList, WebHistoryItem, WebMessage, WebMessagePort, and WebView/WebChrome events.
(function (ctx) {
  'use strict';

  const {
    Event,
    define,
    defineEventClass,
    describeValue,
    dispatchEventOn,
    toText,
    toTextOrNull,
  } = ctx;

  const {
    CookieManager,
    WebMessagePort,
    WebStorage,
    WebView,
  } = globalThis;

  function requireArgCount(count, needed, method, cls) {
    if (count < needed) {
      throw new TypeError("Failed to execute '" + method + "' on '" + cls + "': " +
                          needed + ' argument' + (needed > 1 ? 's' : '') +
                          ' required, but only ' + count + ' present.');
    }
  }

  function optionalCallback(fn, what) {
    if (fn === undefined || fn === null) return null;
    if (typeof fn !== 'function') {
      throw new TypeError(what + ': expected a function, got ' + describeValue(fn));
    }
    return fn;
  }

  function requireCallback(fn, what) {
    if (typeof fn !== 'function') {
      throw new TypeError(what + ': expected a function, got ' + describeValue(fn));
    }
    return fn;
  }

  function normalizeRequest(raw, what) {
    if (raw === null || typeof raw !== 'object') {
      throw new TypeError(what + ': request must be an object, got ' + describeValue(raw));
    }
    const headers = Object.create(null);
    if (raw.requestHeaders != null && typeof raw.requestHeaders === 'object') {
      for (const [k, v] of Object.entries(raw.requestHeaders)) {
        headers[k] = String(v);
      }
    }
    Object.freeze(headers);
    return Object.freeze({
      url: raw.url == null ? '' : toText(raw.url),
      method: raw.method == null ? 'GET' : toText(raw.method),
      isForMainFrame: Boolean(raw.isForMainFrame),
      isRedirect: Boolean(raw.isRedirect),
      hasGesture: Boolean(raw.hasGesture),
      requestHeaders: headers,
    });
  }

  // ---- WebMessage ----

  class WebMessage {
    constructor(data, ports = null) {
      if (arguments.length < 1) {
        throw new TypeError("Failed to construct 'WebMessage': 1 argument required, but only 0 present.");
      }
      const text = data == null ? null : toText(data);
      let outPorts = null;
      if (ports != null) {
        if (!Array.isArray(ports)) {
          throw new TypeError("Failed to construct 'WebMessage': ports must be an array of WebMessagePort");
        }
        const copy = [];
        for (let i = 0; i < ports.length; i++) {
          const p = ports[i];
          if (!(p instanceof WebMessagePort)) {
            throw new TypeError("Failed to construct 'WebMessage': ports[" + i + '] is not a WebMessagePort');
          }
          copy.push(p);
        }
        outPorts = Object.freeze(copy);
      }
      Object.defineProperty(this, 'data', { value: text, enumerable: true, configurable: true });
      Object.defineProperty(this, 'ports', { value: outPorts, enumerable: true, configurable: true });
    }
  }
  define(globalThis, 'WebMessage', WebMessage);

  // ---- Event Classes ----

  const WebResourceRequestEvent = defineEventClass('WebResourceRequestEvent', Event, {
    url: ['string', ''],
    method: ['string', 'GET'],
    isForMainFrame: ['boolean', false],
    isRedirect: ['boolean', false],
    hasGesture: ['boolean', false],
    requestHeaders: [(v) => {
      const h = Object.create(null);
      if (v != null && typeof v === 'object') {
        for (const [k, val] of Object.entries(v)) h[k] = String(val);
      }
      return Object.freeze(h);
    }, () => Object.freeze(Object.create(null))],
  });

  const WebViewPageEvent = defineEventClass('WebViewPageEvent', Event, {
    url: ['string', ''],
  });

  const WebViewErrorEvent = defineEventClass('WebViewErrorEvent', Event, {
    request: [(v, what) => normalizeRequest(v, what), () => normalizeRequest({}, 'WebViewErrorEvent')],
    errorCode: ['integer', 0],
    description: ['string', ''],
  });

  const WebViewHttpErrorEvent = defineEventClass('WebViewHttpErrorEvent', Event, {
    request: [(v, what) => normalizeRequest(v, what), () => normalizeRequest({}, 'WebViewHttpErrorEvent')],
    statusCode: ['integer', 0],
    reasonPhrase: ['string', ''],
  });

  const WebViewRenderProcessGoneEvent = defineEventClass('WebViewRenderProcessGoneEvent', Event, {
    didCrash: ['boolean', false],
    rendererPriorityAtExit: ['string', 'important'],
  });

  const WebViewTitleEvent = defineEventClass('WebViewTitleEvent', Event, {
    title: ['string', ''],
  });

  const WebViewProgressEvent = defineEventClass('WebViewProgressEvent', Event, {
    progress: ['integer', 0],
  });

  const WebViewConsoleMessageEvent = defineEventClass('WebViewConsoleMessageEvent', Event, {
    message: ['string', ''],
    sourceId: ['string', ''],
    lineNumber: ['integer', 0],
    messageLevel: ['string', 'log'],
  });

  const WebViewCreateWindowEvent = defineEventClass('WebViewCreateWindowEvent', Event, {
    isDialog: ['boolean', false],
    isUserGesture: ['boolean', false],
  });

  const WebMessageEvent = defineEventClass('WebMessageEvent', Event, {
    data: ['string?', null],
    ports: ['frozenArray', () => Object.freeze([])],
  });

  // ---- WebView wrappers ----

  if (typeof WebView === 'function') {
    const proto = WebView.prototype;
    const rawLoadUrl = proto._loadUrl;
    const rawPostUrl = proto._postUrl;
    const rawLoadData = proto._loadData;
    const rawLoadDataWithBaseURL = proto._loadDataWithBaseURL;
    const rawEval = proto._evaluateJavascript;
    const rawPostWebMessage = proto._postWebMessage;
    const rawCurrentPkg = WebView._currentPackageJson;
    const rawClearClientCert = WebView._clearClientCertPreferences;

    delete proto._loadUrl;
    delete proto._postUrl;
    delete proto._loadData;
    delete proto._loadDataWithBaseURL;
    delete proto._evaluateJavascript;
    delete proto._postWebMessage;
    delete WebView._currentPackageJson;
    delete WebView._clearClientCertPreferences;

    define(WebView, 'getCurrentWebViewPackage', function getCurrentWebViewPackage() {
      const json = rawCurrentPkg.call(this);
      return JSON.parse(json);
    });

    define(WebView, 'clearClientCertPreferences', function clearClientCertPreferences(onCleared) {
      const cb = optionalCallback(onCleared, "Failed to execute 'clearClientCertPreferences' on 'WebView'");
      rawClearClientCert.call(this, cb);
    });

    define(proto, 'loadUrl', function loadUrl(url, additionalHttpHeaders) {
      requireArgCount(arguments.length, 1, 'loadUrl', 'WebView');
      const u = toText(url);
      if (additionalHttpHeaders === undefined || additionalHttpHeaders === null) {
        rawLoadUrl.call(this, u, null);
        return;
      }
      if (typeof additionalHttpHeaders !== 'object' || Array.isArray(additionalHttpHeaders)) {
        throw new TypeError("Failed to execute 'loadUrl' on 'WebView': additionalHttpHeaders must be a plain object");
      }
      const normalized = {};
      for (const [k, v] of Object.entries(additionalHttpHeaders)) {
        if (typeof v !== 'string') {
          throw new TypeError("Failed to execute 'loadUrl' on 'WebView': header '" + k + "' value must be a string");
        }
        normalized[k] = v;
      }
      rawLoadUrl.call(this, u, JSON.stringify(normalized));
    });

    define(proto, 'postUrl', function postUrl(url, postData) {
      requireArgCount(arguments.length, 2, 'postUrl', 'WebView');
      const u = toText(url);
      const BlobCtor = globalThis.Blob;
      let blob;
      if (typeof BlobCtor === 'function' && postData instanceof BlobCtor) {
        blob = postData;
      } else if (postData instanceof ArrayBuffer || ArrayBuffer.isView(postData)) {
        blob = new BlobCtor([postData]);
      } else {
        throw new TypeError("Failed to execute 'postUrl' on 'WebView': postData must be a Blob, ArrayBuffer, or ArrayBufferView");
      }
      rawPostUrl.call(this, u, blob);
    });

    define(proto, 'loadData', function loadData(data, mimeType = null, encoding = null) {
      requireArgCount(arguments.length, 1, 'loadData', 'WebView');
      rawLoadData.call(this, toText(data), toTextOrNull(mimeType), toTextOrNull(encoding));
    });

    define(proto, 'loadDataWithBaseURL', function loadDataWithBaseURL(baseUrl, data, mimeType = null, encoding = null, historyUrl = null) {
      requireArgCount(arguments.length, 2, 'loadDataWithBaseURL', 'WebView');
      rawLoadDataWithBaseURL.call(
        this,
        toTextOrNull(baseUrl),
        toText(data),
        toTextOrNull(mimeType),
        toTextOrNull(encoding),
        toTextOrNull(historyUrl),
      );
    });

    define(proto, 'evaluateJavascript', function evaluateJavascript(script, resultCallback) {
      requireArgCount(arguments.length, 1, 'evaluateJavascript', 'WebView');
      const cb = optionalCallback(resultCallback, "Failed to execute 'evaluateJavascript' on 'WebView'");
      rawEval.call(this, toText(script), cb);
    });

    define(proto, 'postWebMessage', function postWebMessage(message, targetOrigin) {
      requireArgCount(arguments.length, 2, 'postWebMessage', 'WebView');
      if (!(message instanceof WebMessage)) {
        throw new TypeError("Failed to execute 'postWebMessage' on 'WebView': message must be a WebMessage");
      }
      rawPostWebMessage.call(this, message.data, message.ports || [], toText(targetOrigin));
    });
  }

  // ---- CookieManager wrappers ----

  if (typeof CookieManager === 'function') {
    const proto = CookieManager.prototype;
    const rawSetCookie = proto._setCookie;
    const rawRemoveSession = proto._removeSessionCookies;
    const rawRemoveAll = proto._removeAllCookies;

    delete proto._setCookie;
    delete proto._removeSessionCookies;
    delete proto._removeAllCookies;

    define(proto, 'setCookie', function setCookie(url, value, callback) {
      requireArgCount(arguments.length, 2, 'setCookie', 'CookieManager');
      const cb = optionalCallback(callback, "Failed to execute 'setCookie' on 'CookieManager'");
      rawSetCookie.call(this, toText(url), toText(value), cb);
    });

    define(proto, 'removeSessionCookies', function removeSessionCookies(callback) {
      const cb = optionalCallback(callback, "Failed to execute 'removeSessionCookies' on 'CookieManager'");
      rawRemoveSession.call(this, cb);
    });

    define(proto, 'removeAllCookies', function removeAllCookies(callback) {
      const cb = optionalCallback(callback, "Failed to execute 'removeAllCookies' on 'CookieManager'");
      rawRemoveAll.call(this, cb);
    });
  }

  // ---- WebStorage wrappers ----

  if (typeof WebStorage === 'function') {
    const proto = WebStorage.prototype;
    const rawGetOrigins = proto._getOrigins;
    const rawGetQuota = proto._getQuotaForOrigin;
    const rawGetUsage = proto._getUsageForOrigin;

    delete proto._getOrigins;
    delete proto._getQuotaForOrigin;
    delete proto._getUsageForOrigin;

    define(proto, 'getOrigins', function getOrigins(callback) {
      requireArgCount(arguments.length, 1, 'getOrigins', 'WebStorage');
      const cb = requireCallback(callback, "Failed to execute 'getOrigins' on 'WebStorage'");
      rawGetOrigins.call(this, cb);
    });

    define(proto, 'getQuotaForOrigin', function getQuotaForOrigin(origin, callback) {
      requireArgCount(arguments.length, 2, 'getQuotaForOrigin', 'WebStorage');
      const cb = requireCallback(callback, "Failed to execute 'getQuotaForOrigin' on 'WebStorage'");
      rawGetQuota.call(this, toText(origin), cb);
    });

    define(proto, 'getUsageForOrigin', function getUsageForOrigin(origin, callback) {
      requireArgCount(arguments.length, 2, 'getUsageForOrigin', 'WebStorage');
      const cb = requireCallback(callback, "Failed to execute 'getUsageForOrigin' on 'WebStorage'");
      rawGetUsage.call(this, toText(origin), cb);
    });
  }

  // ---- WebMessagePort wrappers & event relay ----

  if (typeof WebMessagePort === 'function') {
    const proto = WebMessagePort.prototype;
    const rawPost = proto._postMessage;
    const rawTakePorts = WebMessagePort._takePorts;

    delete proto._postMessage;
    delete WebMessagePort._takePorts;

    define(proto, 'postMessage', function postMessage(message) {
      requireArgCount(arguments.length, 1, 'postMessage', 'WebMessagePort');
      if (!(message instanceof WebMessage)) {
        throw new TypeError("Failed to execute 'postMessage' on 'WebMessagePort': message must be a WebMessage");
      }
      rawPost.call(this, message.data, message.ports || []);
    });

    ctx.onWebMessage = function onWebMessage(port, payload) {
      if (!(port instanceof WebMessagePort)) return;
      const token = payload && typeof payload._portsToken === 'number' ? payload._portsToken : 0;
      const ports = token > 0 ? rawTakePorts(token) : [];
      const event = new WebMessageEvent('message', {
        data: payload && payload.data !== undefined ? payload.data : null,
        ports,
      });
      dispatchEventOn(port, event);
    };
  }

  // ---- WebViewCompat / WebViewFeature wrappers ----

  if (typeof WebViewFeature === 'function') {
    const rawSupported = WebViewFeature.isFeatureSupported;
    define(WebViewFeature, 'isFeatureSupported', function isFeatureSupported(feature) {
      requireArgCount(arguments.length, 1, 'isFeatureSupported', 'WebViewFeature');
      return rawSupported.call(this, toText(feature));
    });
  }

  if (typeof WebViewCompat === 'function') {
    const rawAddScript = WebViewCompat._addDocumentStartJavaScript;
    delete WebViewCompat._addDocumentStartJavaScript;
    define(WebViewCompat, 'addDocumentStartJavaScript', function addDocumentStartJavaScript(webView, script, allowedOriginRules) {
      requireArgCount(arguments.length, 3, 'addDocumentStartJavaScript', 'WebViewCompat');
      if (typeof WebView !== 'function' || !(webView instanceof WebView)) {
        throw new TypeError("Failed to execute 'addDocumentStartJavaScript' on 'WebViewCompat': parameter 1 is not of type 'WebView'");
      }
      if (!allowedOriginRules || typeof allowedOriginRules[Symbol.iterator] !== 'function' || typeof allowedOriginRules === 'string') {
        throw new TypeError("Failed to execute 'addDocumentStartJavaScript' on 'WebViewCompat': allowedOriginRules must be an array of strings");
      }
      const list = Array.from(allowedOriginRules).map((r) => {
        if (typeof r !== 'string' || r.length === 0) {
          throw new TypeError("Failed to execute 'addDocumentStartJavaScript' on 'WebViewCompat': each allowedOriginRule must be a non-empty string");
        }
        return r;
      });
      if (list.length === 0) {
        throw new TypeError("Failed to execute 'addDocumentStartJavaScript' on 'WebViewCompat': allowedOriginRules must not be empty");
      }
      return rawAddScript.call(this, webView, toText(script), JSON.stringify(list));
    });
  }
})
