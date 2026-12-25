// Native WebKit configuration, scripts, message handlers, data store, and HTTP cookies.

/** @param {import("../main.js").StepContext} ctx */
export async function stepWebAdditions(ctx) {
  const { assert } = ctx;
  /** @param {() => unknown} fn */
  const thrown = (fn) => {
    try { fn(); return '没抛'; }
    catch (err) { return /** @type {Error} */ (err).name; }
  };
  /** @param {Promise<unknown>} p */
  const outcome = (p) => p.then(() => 'ok', (e) => /** @type {Error} */ (e).name);
  /** @param {number} ms */
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  const waitFinish = (/** @type {WKWebView} */ view, /** @type {() => void} */ run) =>
    new Promise((resolve) => {
      const done = () => { view.removeEventListener('finish', done); resolve(undefined); };
      view.addEventListener('finish', done);
      run();
    });
  /** @param {WKWebView} view @param {string} title */
  const titled = async (view, title) => {
    for (let i = 0; i < 30 && view.title !== title; i++) await sleep(100);
    return view.title;
  };

  console.log('--- WKWebView：配置、脚本、消息与存储 Cookie ---');

  const host = ctx.section('WKWebView：配置与脚本', 40);
  /** Mount a WKWebView in the host section for the duration of fn so WebKit keeps it active.
   * @param {WKWebViewConfiguration | undefined} cfg
   * @param {(web: WKWebView) => Promise<void>} fn */
  const withMountedWebView = async (cfg, fn) => {
    const web = cfg === undefined ? new WKWebView() : new WKWebView(cfg);
    web.frame = new CGRect(0, 0, 120, 40);
    web.isHidden = true;
    host.addSubview(web);
    try { await fn(web); }
    finally { web.removeFromSuperview(); }
  };

  // ===== WKWebpagePreferences & allowsContentJavaScript =====
  {
    const prefs = new WKWebpagePreferences();
    assert('WKWebpagePreferences 默认 allowsContentJavaScript = true',
           prefs.allowsContentJavaScript, true);
    prefs.allowsContentJavaScript = false;
    assert('allowsContentJavaScript 改 false', prefs.allowsContentJavaScript, false);

    const cfg = new WKWebViewConfiguration();
    cfg.defaultWebpagePreferences = prefs;
    assert('configuration.defaultWebpagePreferences 拷贝后 allowsContentJavaScript 为 false',
           cfg.defaultWebpagePreferences instanceof WKWebpagePreferences &&
           cfg.defaultWebpagePreferences.allowsContentJavaScript === false, true);

    await withMountedWebView(cfg, async (web) => {
      await waitFinish(web, () => web.loadHTMLString(
        '<!doctype html><title>static</title><script>document.title="ran";</script>',
        { baseURL: null }));
      assert('allowsContentJavaScript = false 时页面脚本不运行', await titled(web, 'static'), 'static');
      assert('allowsContentJavaScript = false 时 evaluateJavaScript 照样运行',
             await web.evaluateJavaScript('2 + 3'), 5);
    });
  }

  // ===== loadHTMLString + baseURL =====
  {
    const fileBase = 'file://' + application.fileSystem.assets + '/web/';
    await withMountedWebView(undefined, async (web) => {
      await waitFinish(web, () => web.loadHTMLString(
        '<!doctype html><title>base</title><img id="pic" src="sub/pic.png">',
        { baseURL: fileBase }));
      assert('loadHTMLString(baseURL)：document.baseURI 对齐',
             await web.evaluateJavaScript('document.baseURI'), fileBase);
    });
  }

  // ===== WKUserScript & WKUserContentController + scriptmessage =====
  {
    const ucc = new WKUserContentController();
    assert('WKUserContentController 初始 userScripts 空数组', ucc.userScripts.length, 0);

    assert('new WKUserScript 无效 injectionTime 抛 TypeError',
           thrown(() => new WKUserScript('1', { injectionTime: /** @type {any} */ ('bad'), forMainFrameOnly: true })),
           'TypeError');

    const startScript = new WKUserScript('window.__nacreMark = "atStart";', {
      injectionTime: 'atDocumentStart',
      forMainFrameOnly: true,
    });
    assert('WKUserScript.source', startScript.source, 'window.__nacreMark = "atStart";');
    assert('WKUserScript.injectionTime', startScript.injectionTime, 'atDocumentStart');
    assert('WKUserScript.isForMainFrameOnly', startScript.isForMainFrameOnly, true);
    assert('WKUserScript.source 只读',
           thrown(() => { /** @type {any} */ (startScript).source = 'x'; }), 'TypeError');

    ucc.addUserScript(startScript);
    assert('addUserScript 后 userScripts 长度 1', ucc.userScripts.length, 1);
    assert('addUserScript 传非脚本抛 TypeError',
           thrown(() => ucc.addUserScript(/** @type {any} */ ({}))), 'TypeError');

    ucc.addScriptMessageHandler('ping');
    assert('addScriptMessageHandler 重复注册同通道抛错',
           thrown(() => ucc.addScriptMessageHandler('ping')) !== '没抛', true);
    assert('addScriptMessageHandler 空通道名抛 TypeError',
           thrown(() => ucc.addScriptMessageHandler('')), 'TypeError');

    /** @type {WKScriptMessageEvent[]} */
    const messages = [];
    ucc.addEventListener('scriptmessage', (e) => { messages.push(e); });

    const cfg = new WKWebViewConfiguration();
    cfg.userContentController = ucc;
    await withMountedWebView(cfg, async (web) => {
      await waitFinish(web, () => web.loadHTMLString(
        '<!doctype html><script>window.webkit.messageHandlers.ping.postMessage({ mark: window.__nacreMark, n: 7 });</script>'));
      await sleep(100);

      assert('scriptmessage：收到 1 条消息', messages.length, 1);
      if (messages.length >= 1) {
        const m = messages[0];
        assert('scriptmessage：是 WKScriptMessageEvent', m instanceof WKScriptMessageEvent, true);
        assert('scriptmessage：name 是 ping', m.name, 'ping');
        assert('scriptmessage：webView 指向来源视图', m.webView === web, true);
        assert('scriptmessage：isMainFrame 为 true', m.isMainFrame, true);
        assert('scriptmessage：body 拿到注入脚本变量',
               m.body !== null && typeof m.body === 'object' &&
               /** @type {any} */ (m.body).mark === 'atStart' &&
               /** @type {any} */ (m.body).n === 7, true);
      }
    });

    ucc.removeScriptMessageHandlerForName('ping');
    ucc.removeAllUserScripts();
    assert('removeAllUserScripts 后为空', ucc.userScripts.length, 0);
    ucc.removeAllScriptMessageHandlers();
  }

  // ===== NSHTTPCookie, WKWebsiteDataStore, WKHTTPCookieStore =====
  {
    assert('WKWebsiteDataStore 不能直接 new',
           thrown(() => new (/** @type {any} */ (WKWebsiteDataStore))()), 'TypeError');
    assert('WKHTTPCookieStore 不能直接 new',
           thrown(() => new (/** @type {any} */ (WKHTTPCookieStore))()), 'TypeError');

    const defStore = WKWebsiteDataStore.defaultDataStore;
    assert('defaultDataStore 单例一致', WKWebsiteDataStore.defaultDataStore === defStore, true);
    assert('defaultDataStore.isPersistent 为 true', defStore.isPersistent, true);

    const memStore = WKWebsiteDataStore.nonPersistentDataStore();
    assert('nonPersistentDataStore.isPersistent 为 false', memStore.isPersistent, false);
    assert('nonPersistentDataStore.identifier 为 null', memStore.identifier, null);

    const id = '11111111-2222-4333-8444-555555555555';
    const idStore = WKWebsiteDataStore.dataStoreForIdentifier(id);
    assert('dataStoreForIdentifier.isPersistent 为 true', idStore.isPersistent, true);
    assert('dataStoreForIdentifier.identifier 非空', typeof idStore.identifier, 'string');
    assert('dataStoreForIdentifier 非法 UUID 抛 TypeError',
           thrown(() => WKWebsiteDataStore.dataStoreForIdentifier('not-a-uuid')), 'TypeError');

    const allTypes = WKWebsiteDataStore.allWebsiteDataTypes();
    assert('allWebsiteDataTypes 返回非空数组', Array.isArray(allTypes) && allTypes.length > 0, true);

    // Cookie round-trip in isolated nonPersistentDataStore
    const jar = memStore.httpCookieStore;
    let cookieChanges = 0;
    const onChange = () => { cookieChanges++; };
    jar.addEventListener('change', onChange);

    assert('new NSHTTPCookie 缺必需字段抛 TypeError',
           thrown(() => new NSHTTPCookie(/** @type {any} */ ({ name: 'a' }))), 'TypeError');

    const exp = new Date(Date.now() + 3600 * 1000);
    const cookie = new NSHTTPCookie({
      name: 'sid',
      value: 'abc123',
      domain: 'example.test',
      path: '/',
      secure: true,
      expiresDate: exp,
      sameSitePolicy: 'lax',
    });
    assert('NSHTTPCookie.name', cookie.name, 'sid');
    assert('NSHTTPCookie.value', cookie.value, 'abc123');
    assert('NSHTTPCookie.domain', cookie.domain, 'example.test');
    assert('NSHTTPCookie.path', cookie.path, '/');
    assert('NSHTTPCookie.isSecure', cookie.isSecure, true);
    assert('NSHTTPCookie.isSessionOnly', cookie.isSessionOnly, false);
    assert('NSHTTPCookie.expiresDate 是 Date', cookie.expiresDate instanceof Date, true);
    assert('NSHTTPCookie.sameSitePolicy', cookie.sameSitePolicy, 'lax');

    await jar.setCookie(cookie);
    const list1 = await jar.getAllCookies();
    const found = list1.find((c) => c.name === 'sid' && c.domain === 'example.test');
    assert('getAllCookies 读回写入的 NSHTTPCookie',
           found instanceof NSHTTPCookie && found.value === 'abc123', true);

    await sleep(100);
    assert('WKHTTPCookieStore 触发 change 事件', cookieChanges >= 1, true);

    if (found) await jar.deleteCookie(found);
    const list2 = await jar.getAllCookies();
    assert('deleteCookie 后已删除',
           list2.some((c) => c.name === 'sid' && c.domain === 'example.test'), false);

    assert('setCookie 传非 NSHTTPCookie reject TypeError',
           await outcome(jar.setCookie(/** @type {any} */ ({}))), 'TypeError');
    jar.removeEventListener('change', onChange);

    await memStore.removeDataOfTypes(allTypes, { modifiedSince: new Date(0) });
    assert('removeDataOfTypes 完成', true, true);
  }
}
