// Acceptance tests for pure-native android.webkit WebView, WebSettings, CookieManager,
// WebStorage, WebBackForwardList, WebHistoryItem, WebMessage, and WebMessagePort.

import { TEST_SERVER_ORIGIN } from '../../../acceptance/src/test-server-config.js';

/** @param {() => unknown} fn */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name : typeof err;
  }
}

/** @param {() => unknown} fn */
function warnings(fn) {
  const original = console.warn;
  /** @type {string[]} */
  const seen = [];
  console.warn = (/** @type {unknown} */ first) => { seen.push(String(first)); };
  try {
    fn();
  } finally {
    console.warn = original;
  }
  return seen.join(' | ');
}

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** @param {() => boolean} fn @param {number} ms */
async function waitFor(fn, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (fn()) return true;
    await sleep(50);
  }
  return fn();
}

/**
 * @param {WebView} wv
 * @param {string} script
 * @returns {Promise<string>}
 */
function evalJs(wv, script) {
  return new Promise((resolve) => {
    wv.evaluateJavascript(script, (res) => resolve(res));
  });
}

/**
 * @param {WebView} wv
 * @param {() => void} trigger
 * @param {number} [timeoutMs]
 * @returns {Promise<string | null>}
 */
function waitPageFinished(wv, trigger, timeoutMs = 8000) {
  return new Promise((resolve) => {
    let done = false;
    const timer = setTimeout(() => {
      if (done) return;
      done = true;
      wv.removeEventListener('pagefinished', onFinish);
      resolve(null);
    }, timeoutMs);
    /** @param {WebViewPageEvent} e */
    function onFinish(e) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      wv.removeEventListener('pagefinished', onFinish);
      resolve(e.url);
    }
    wv.addEventListener('pagefinished', onFinish);
    trigger();
  });
}

/** @param {import('../main.js').StepContext} ctx */
export async function stepWebView(ctx) {
  const { assert, activity } = ctx;
  console.log('--- WebView (android.webkit) ---');
  if (!activity) {
    assert('有页面', false, true);
    return;
  }

  // ===== Constructor & Static guards =====
  assert('WebView 无参报错', thrown(() => new /** @type {any} */ (WebView)()), 'TypeError');
  assert('WebView 错误参数报错', thrown(() => new /** @type {any} */ (WebView)('nope')), 'TypeError');
  assert('WebSettings 不能直接 new', thrown(() => new /** @type {any} */ (WebSettings)()), 'TypeError');
  assert('CookieManager 不能直接 new', thrown(() => new /** @type {any} */ (CookieManager)()), 'TypeError');
  assert('WebStorage 不能直接 new', thrown(() => new /** @type {any} */ (WebStorage)()), 'TypeError');
  assert('WebBackForwardList 不能直接 new', thrown(() => new /** @type {any} */ (WebBackForwardList)()), 'TypeError');
  assert('WebHistoryItem 不能直接 new', thrown(() => new /** @type {any} */ (WebHistoryItem)()), 'TypeError');
  assert('WebMessagePort 不能直接 new', thrown(() => new /** @type {any} */ (WebMessagePort)()), 'TypeError');

  assert('WebMessage 无参报错', thrown(() => new /** @type {any} */ (WebMessage)()), 'TypeError');
  assert('WebMessage 非数组 ports 报错', thrown(() => new /** @type {any} */ (WebMessage)('x', 'bad')), 'TypeError');
  assert('WebMessage 非 port 元素报错', thrown(() => new /** @type {any} */ (WebMessage)('x', [123])), 'TypeError');
  const wmDataOnly = new WebMessage('hello', null);
  assert('WebMessage.data 保留', wmDataOnly.data, 'hello');
  assert('WebMessage.ports 默认 null', wmDataOnly.ports, null);

  const reqEv = new WebResourceRequestEvent('overrideurlloading', {
    url: 'https://example.com/a',
    method: 'POST',
    isForMainFrame: true,
    isRedirect: false,
    hasGesture: true,
    requestHeaders: { 'X-One': '1' },
  });
  assert('WebResourceRequestEvent.url', reqEv.url, 'https://example.com/a');
  assert('WebResourceRequestEvent.method', reqEv.method, 'POST');
  assert('WebResourceRequestEvent.requestHeaders', reqEv.requestHeaders['X-One'], '1');

  const defaultUa = WebSettings.getDefaultUserAgent();
  assert('WebSettings.getDefaultUserAgent 非空', typeof defaultUa === 'string' && defaultUa.length > 0, true);
  const pkg = WebView.getCurrentWebViewPackage();
  assert('WebView.getCurrentWebViewPackage 返回对象或 null', pkg === null || typeof pkg.packageName === 'string', true);
  WebView.setWebContentsDebuggingEnabled(true);
  WebView.setWebContentsDebuggingEnabled(false);

  let certCleared = false;
  WebView.clearClientCertPreferences(() => { certCleared = true; });
  assert('clearClientCertPreferences 回调触发', await waitFor(() => certCleared, 3000), true);

  // ===== Mount WebView + WebSettings =====
  const container = new FrameLayout(activity);
  const wv = new WebView(activity);
  assert('WebView 继承 ViewGroup', wv instanceof ViewGroup, true);
  assert('WebView 继承 View', wv instanceof View, true);

  wv.layoutParams = new LayoutParams(-1, 600);
  wv.setBackgroundColor(0);
  wv.settings.javaScriptEnabled = true;
  container.addView(wv);
  activity.setContentView(container);

  if (WebViewFeature.isFeatureSupported('DOCUMENT_START_SCRIPT')) {
    const scriptHandle = WebViewCompat.addDocumentStartJavaScript(
      wv,
      'window.__nacreDocStart = "ok";',
      ['*'],
    );
    await waitPageFinished(wv, () => {
      wv.loadDataWithBaseURL('https://example.nacre.local/', '<html><body>docstart</body></html>', 'text/html', 'utf-8', null);
    });
    let docStartVal = '';
    let docStartDone = false;
    wv.evaluateJavascript('window.__nacreDocStart', (res) => {
      docStartVal = res;
      docStartDone = true;
    });
    assert('webview: DOCUMENT_START_SCRIPT 在文档起点生效', await waitFor(() => docStartDone, 3000) && docStartVal === '"ok"', true);
    scriptHandle.remove();
  }

  // Native WRAP_CONTENT WebView requires explicit requestLayout() after page load
  const wrapBox = new LinearLayout(activity);
  wrapBox.orientation = 'vertical';
  const wrapWv = new WebView(activity);
  wrapWv.settings.javaScriptEnabled = true;
  wrapWv.layoutParams = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
  wrapBox.addView(wrapWv);
  activity.setContentView(wrapBox);
  await waitPageFinished(wrapWv, () => {
    wrapWv.loadData('<html><body style="margin:0"><div style="height:220px">wrap</div></body></html>', 'text/html', 'utf-8');
  });
  wrapWv.requestLayout();
  await waitFor(() => wrapWv.height > 0, 3000);
  assert('webview: WRAP_CONTENT 容器内 WebView 显式 requestLayout() 后高度大于 0', wrapWv.height > 0, true);
  wrapWv.destroy();
  activity.setContentView(container);

  const settings = wv.settings;
  assert('wv.settings 是 WebSettings', settings instanceof WebSettings, true);
  assert('wv.settings 多次读取同实例', wv.settings === settings, true);

  settings.javaScriptEnabled = true;
  settings.domStorageEnabled = true;
  settings.databaseEnabled = true;
  settings.allowFileAccess = false;
  settings.allowContentAccess = true;
  settings.allowFileAccessFromFileURLs = false;
  settings.allowUniversalAccessFromFileURLs = false;
  settings.javaScriptCanOpenWindowsAutomatically = false;
  settings.supportMultipleWindows = false;
  settings.supportZoom = true;
  settings.loadsImagesAutomatically = true;
  settings.blockNetworkImage = false;
  settings.blockNetworkLoads = false;
  settings.mediaPlaybackRequiresUserGesture = false;
  settings.useWideViewPort = true;
  settings.loadWithOverviewMode = true;
  settings.builtInZoomControls = true;
  settings.displayZoomControls = false;
  settings.safeBrowsingEnabled = true;
  settings.offscreenPreRaster = true;

  assert('javaScriptEnabled', settings.javaScriptEnabled, true);
  assert('domStorageEnabled', settings.domStorageEnabled, true);
  assert('databaseEnabled 是布尔', typeof settings.databaseEnabled, 'boolean');
  assert('allowFileAccess', settings.allowFileAccess, false);
  assert('allowContentAccess', settings.allowContentAccess, true);
  assert('builtInZoomControls', settings.builtInZoomControls, true);
  assert('displayZoomControls', settings.displayZoomControls, false);

  if (Build.VERSION.SDK_INT >= 33) {
    const prevDark = settings.algorithmicDarkeningAllowed;
    settings.algorithmicDarkeningAllowed = !prevDark;
    assert('algorithmicDarkeningAllowed 可写', settings.algorithmicDarkeningAllowed, !prevDark);
    settings.algorithmicDarkeningAllowed = prevDark;
  }

  settings.defaultFontSize = 18;
  settings.defaultFixedFontSize = 15;
  settings.minimumFontSize = 10;
  settings.minimumLogicalFontSize = 10;
  settings.textZoom = 110;
  settings.defaultTextEncodingName = 'utf-8';
  settings.userAgentString = defaultUa + ' NacreTest/1';
  assert('defaultFontSize', settings.defaultFontSize, 18);
  assert('defaultFixedFontSize', settings.defaultFixedFontSize, 15);
  assert('minimumFontSize', settings.minimumFontSize, 10);
  assert('minimumLogicalFontSize', settings.minimumLogicalFontSize, 10);
  assert('textZoom', settings.textZoom, 110);
  assert('userAgentString 包含 NacreTest/1', settings.userAgentString.includes('NacreTest/1'), true);

  settings.cacheMode = 'noCache';
  assert('cacheMode 设置生效', settings.cacheMode, 'noCache');
  const cacheWarn = warnings(() => { /** @type {any} */ (settings).cacheMode = 'bogusCache'; });
  assert('cacheMode 非法值告警', cacheWarn.includes('[Nacre]'), true);
  assert('cacheMode 非法值被忽略', settings.cacheMode, 'noCache');

  settings.mixedContentMode = 'compatibilityMode';
  assert('mixedContentMode 设置生效', settings.mixedContentMode, 'compatibilityMode');
  const mixedWarn = warnings(() => { /** @type {any} */ (settings).mixedContentMode = 'bogusMixed'; });
  assert('mixedContentMode 非法值告警', mixedWarn.includes('[Nacre]'), true);
  assert('mixedContentMode 非法值被忽略', settings.mixedContentMode, 'compatibilityMode');

  // ===== loadDataWithBaseURL, Events, evaluateJavascript =====
  /** @type {WebViewPageEvent[]} */
  const startedEvents = [];
  /** @type {WebViewPageEvent[]} */
  const commitEvents = [];
  /** @type {WebViewTitleEvent[]} */
  const titleEvents = [];
  /** @type {WebViewProgressEvent[]} */
  const progressEvents = [];
  /** @type {WebViewConsoleMessageEvent[]} */
  const consoleEvents = [];

  const onStarted = (/** @type {WebViewPageEvent} */ e) => startedEvents.push(e);
  const onCommit = (/** @type {WebViewPageEvent} */ e) => commitEvents.push(e);
  const onTitle = (/** @type {WebViewTitleEvent} */ e) => titleEvents.push(e);
  const onProgress = (/** @type {WebViewProgressEvent} */ e) => progressEvents.push(e);
  const onConsole = (/** @type {WebViewConsoleMessageEvent} */ e) => consoleEvents.push(e);

  wv.addEventListener('pagestarted', onStarted);
  wv.addEventListener('pagecommitvisible', onCommit);
  wv.addEventListener('receivedtitle', onTitle);
  wv.addEventListener('progresschanged', onProgress);
  wv.addEventListener('consolemessage', onConsole);

  const page1Html = [
    '<!doctype html><html><head><meta charset="utf-8"><title>测试标题 One</title></head>',
    '<body><h1 id="h">你好 WebView</h1>',
    '<a id="navLink" href="' + TEST_SERVER_ORIGIN + '/ping">go</a>',
    '<script>',
    'console.log("hello wv console");',
    'localStorage.setItem("wv_key", "wv_val");',
    'window.__sum = function(a, b) { return a + b; };',
    'window.addEventListener("message", function(ev) {',
    '  var port = ev.ports && ev.ports[0];',
    '  if (!port) return;',
    '  port.onmessage = function(m) { port.postMessage("pong:" + m.data); };',
    '  port.postMessage("ready");',
    '});',
    '</script></body></html>',
  ].join('');

  const page1Url = await waitPageFinished(wv, () => {
    wv.loadDataWithBaseURL(TEST_SERVER_ORIGIN + '/', page1Html, 'text/html', 'utf-8', TEST_SERVER_ORIGIN + '/base1');
  });

  assert('loadDataWithBaseURL pagefinished 触发', typeof page1Url === 'string' && page1Url.length > 0, true);
  assert('pagestarted 触发且是 WebViewPageEvent', startedEvents.some((e) => e instanceof WebViewPageEvent), true);
  assert('pagecommitvisible 触发且是 WebViewPageEvent', await waitFor(() => commitEvents.some((e) => e instanceof WebViewPageEvent), 4000), true);
  assert('receivedtitle 触发且带中文标题', titleEvents.some((e) => e instanceof WebViewTitleEvent && e.title === '测试标题 One'), true);
  assert('progresschanged 到达 100', progressEvents.some((e) => e instanceof WebViewProgressEvent && e.progress === 100), true);
  assert('consolemessage 捕获 console.log', consoleEvents.some((e) => e instanceof WebViewConsoleMessageEvent && e.message.includes('hello wv console') && e.messageLevel === 'log'), true);
  assert('wv.title 读取中文', wv.title, '测试标题 One');
  assert('wv.progress 为 100', wv.progress, 100);
  assert('wv.contentHeight 非负', wv.contentHeight >= 0, true);
  assert('evaluateJavascript 数值计算', await evalJs(wv, 'window.__sum(20, 22)'), '42');
  assert('evaluateJavascript 中文返回', await evalJs(wv, 'document.title'), '"测试标题 One"');
  wv.evaluateJavascript('void 0');

  // ===== WebMessage & WebMessagePort two-way communication =====
  const [port1, port2] = wv.createWebMessageChannel();
  assert('createWebMessageChannel 返回 WebMessagePort', port1 instanceof WebMessagePort && port2 instanceof WebMessagePort, true);
  assert('port.postMessage 参数校验', thrown(() => port1.postMessage(/** @type {any} */ ('raw'))), 'TypeError');
  assert('wv.postWebMessage 参数校验', thrown(() => wv.postWebMessage(/** @type {any} */ ('raw'), '*')), 'TypeError');

  /** @type {(string | null)[]} */
  const portReplies = [];
  port1.addEventListener('message', (e) => {
    assert('WebMessageEvent 类型', e instanceof WebMessageEvent, true);
    portReplies.push(e.data);
  });

  wv.postWebMessage(new WebMessage('init', [port2]), TEST_SERVER_ORIGIN);
  assert('收到页面 ready 消息', await waitFor(() => portReplies.includes('ready'), 4000), true);
  port1.postMessage(new WebMessage('ping-中文'));
  assert('端口双向通信收到 pong:ping-中文', await waitFor(() => portReplies.includes('pong:ping-中文'), 4000), true);
  port1.close();

  // ===== cancelable overrideurlloading =====
  /** @type {WebResourceRequestEvent[]} */
  const overrideEvents = [];
  const onOverride = (/** @type {WebResourceRequestEvent} */ e) => {
    overrideEvents.push(e);
    e.preventDefault();
  };
  wv.addEventListener('overrideurlloading', onOverride);
  await evalJs(wv, 'document.getElementById("navLink").click()');
  assert('overrideurlloading 拦截触发', await waitFor(() => overrideEvents.some((e) => e.url.includes('/ping')), 4000), true);
  const blockedEv = overrideEvents.find((e) => e.url.includes('/ping'));
  assert('overrideurlloading 是 WebResourceRequestEvent 且可取消', blockedEv instanceof WebResourceRequestEvent && blockedEv.cancelable, true);
  await sleep(150);
  assert('preventDefault 后页面未跳转到 /ping', !(wv.url || '').includes('/ping'), true);
  wv.removeEventListener('overrideurlloading', onOverride);

  // ===== loadUrl + headers, postUrl, history, zoom, find =====
  assert('loadUrl 无参报错', thrown(() => /** @type {any} */ (wv).loadUrl()), 'TypeError');
  assert('loadUrl 非字符串 header 值报错', thrown(() => wv.loadUrl(TEST_SERVER_ORIGIN + '/echo', /** @type {any} */ ({ 'X-Bad': 1 }))), 'TypeError');

  const echoFinish = await waitPageFinished(wv, () => {
    wv.loadUrl(TEST_SERVER_ORIGIN + '/echo', { 'X-Nacre-Web': 'echo-header' });
  });
  assert('loadUrl /echo 加载完成', typeof echoFinish === 'string' && echoFinish.includes('/echo'), true);
  const echoJsonRaw = await evalJs(wv, 'document.body.innerText');
  const echoParsed = JSON.parse(JSON.parse(echoJsonRaw));
  assert('loadUrl 自定义请求头送达服务端', echoParsed.headers['x-nacre-web'], 'echo-header');
  assert('loadUrl 自定义 User-Agent 送达服务端', String(echoParsed.headers['user-agent'] || '').includes('NacreTest/1'), true);

  assert('postUrl 错误体类型报错', thrown(() => wv.postUrl(TEST_SERVER_ORIGIN + '/echo', /** @type {any} */ ('bad'))), 'TypeError');
  const postBytes = new TextEncoder().encode('k=v_post');
  const postFinish = await waitPageFinished(wv, () => {
    wv.postUrl(TEST_SERVER_ORIGIN + '/echo', postBytes);
  });
  assert('postUrl /echo 加载完成', typeof postFinish === 'string' && postFinish.includes('/echo'), true);
  const postParsed = JSON.parse(JSON.parse(await evalJs(wv, 'document.body.innerText')));
  assert('postUrl 发送 POST 与载荷', postParsed.method === 'POST' && postParsed.body === 'k=v_post', true);

  const bf = wv.copyBackForwardList();
  assert('copyBackForwardList 是 WebBackForwardList', bf instanceof WebBackForwardList, true);
  assert('history size >= 2', bf.size >= 2, true);
  assert('history currentItem 是 WebHistoryItem', bf.currentItem instanceof WebHistoryItem, true);
  assert('history item[0] 是 WebHistoryItem', bf.getItemAtIndex(0) instanceof WebHistoryItem, true);
  assert('history item 越界返回 null', bf.getItemAtIndex(999), null);
  assert('canGoBack 为 true', wv.canGoBack(), true);
  assert('canGoBackOrForward(-1) 为 true', wv.canGoBackOrForward(-1), true);

  const backFinish = await waitPageFinished(wv, () => { wv.goBack(); });
  assert('goBack 后可 goForward', backFinish !== null && wv.canGoForward(), true);
  await waitPageFinished(wv, () => { wv.goForward(); });
  await waitPageFinished(wv, () => { wv.reload(); });
  wv.stopLoading();

  wv.findAllAsync('POST');
  wv.findNext(true);
  wv.clearMatches();
  wv.pageUp(false);
  wv.pageDown(false);
  wv.flingScroll(0, 10);
  wv.zoomIn();
  wv.zoomOut();
  wv.zoomBy(1.1);
  wv.onPause();
  wv.onResume();
  wv.pauseTimers();
  wv.resumeTimers();

  // ===== receivedhttperror & receivederror =====
  /** @type {WebViewHttpErrorEvent[]} */
  const httpErrors = [];
  wv.addEventListener('receivedhttperror', (e) => httpErrors.push(e));
  await waitPageFinished(wv, () => {
    wv.loadUrl(TEST_SERVER_ORIGIN + '/status?code=404');
  });
  assert('receivedhttperror 捕获 404', await waitFor(() => httpErrors.some((e) => e instanceof WebViewHttpErrorEvent && e.statusCode === 404), 4000), true);

  /** @type {WebViewErrorEvent[]} */
  const netErrors = [];
  wv.addEventListener('receivederror', (e) => netErrors.push(e));
  await waitPageFinished(wv, () => {
    wv.loadUrl('http://127.0.0.1:1/unreachable');
  });
  assert('receivederror 捕获网络失败', await waitFor(() => netErrors.some((e) => e instanceof WebViewErrorEvent && e.errorCode < 0), 4000), true);

  // loadData sanity
  const dataUrl = await waitPageFinished(wv, () => {
    wv.loadData('<html><body><p>loadData-ok</p></body></html>', 'text/html', 'utf-8');
  });
  assert('loadData 完成', typeof dataUrl === 'string', true);

  // ===== CookieManager & WebStorage =====
  const cm = CookieManager.getInstance();
  assert('CookieManager.getInstance 类型', cm instanceof CookieManager, true);
  cm.setAcceptCookie(true);
  assert('acceptCookie', cm.acceptCookie(), true);
  cm.setAcceptThirdPartyCookies(wv, true);
  assert('acceptThirdPartyCookies', cm.acceptThirdPartyCookies(wv), true);

  let setCookieOk = false;
  let setCookieDone = false;
  cm.setCookie(TEST_SERVER_ORIGIN, 'nacre_test=ok_1; Path=/', (accepted) => {
    setCookieOk = accepted;
    setCookieDone = true;
  });
  assert('CookieManager.setCookie 回调完成', await waitFor(() => setCookieDone, 3000) && setCookieOk, true);
  cm.flush();
  const cookieHeader = cm.getCookie(TEST_SERVER_ORIGIN);
  assert('CookieManager.getCookie 读回 cookie', typeof cookieHeader === 'string' && cookieHeader.includes('nacre_test=ok_1'), true);
  assert('CookieManager.hasCookies', cm.hasCookies(), true);

  let removedAllDone = false;
  cm.removeSessionCookies(null);
  cm.removeAllCookies(() => { removedAllDone = true; });
  assert('CookieManager.removeAllCookies 回调完成', await waitFor(() => removedAllDone, 3000), true);

  const ws = WebStorage.getInstance();
  assert('WebStorage.getInstance 类型', ws instanceof WebStorage, true);
  /** @type {Record<string, WebStorageOrigin> | null} */
  let origins = null;
  ws.getOrigins((map) => { origins = map; });
  assert('WebStorage.getOrigins 回调完成', await waitFor(() => origins !== null, 3000) && typeof origins === 'object', true);
  let quotaDone = false;
  let usageDone = false;
  ws.getQuotaForOrigin(TEST_SERVER_ORIGIN, () => { quotaDone = true; });
  ws.getUsageForOrigin(TEST_SERVER_ORIGIN, () => { usageDone = true; });
  assert('WebStorage getQuota/getUsage 回调完成', await waitFor(() => quotaDone && usageDone, 3000), true);
  ws.deleteOrigin(TEST_SERVER_ORIGIN);
  ws.deleteAllData();

  wv.clearFormData();
  wv.clearHistory();
  wv.clearCache(false);
  wv.clearSslPreferences();

  wv.removeEventListener('pagestarted', onStarted);
  wv.removeEventListener('pagecommitvisible', onCommit);
  wv.removeEventListener('receivedtitle', onTitle);
  wv.removeEventListener('progresschanged', onProgress);
  wv.removeEventListener('consolemessage', onConsole);

  wv.destroy();
  wv.destroy();
  activity.setContentView(new View(activity));
}
