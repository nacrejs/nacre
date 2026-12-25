import { customEventWorks } from '../support.js';

// Native WKWebView acceptance tests: loading, navigation history, events,
// synchronous cancelable 'beforenavigate', and evaluateJavaScript.

/** @param {import("../main.js").StepContext} ctx */
export function stepWebView(ctx) {
  const { assert } = ctx;
  /** @param {() => unknown} fn */
  const thrown = (fn) => {
    try { fn(); return '没抛'; }
    catch (err) { return /** @type {Error} */ (err).name + ': ' + /** @type {Error} */ (err).message; }
  };
  /** @param {Promise<unknown>} promise */
  const outcome = (promise) => promise.then(
    () => 'ok', (err) => /** @type {Error} */ (err).name);
  /** @param {number} ms */
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  /** @param {string} title @param {string} [body] */
  const pageURL = (title, body = '') =>
    'data:text/html;charset=utf-8,' + encodeURIComponent(
      '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>' + title + '</title>' +
      '<body style="font:17px -apple-system;padding:16px;color:#333">' +
      '<h3>' + title + '</h3>' + body);

  /** Wait until WKWebView.title reaches expected text (WebKit delivers title KVO asynchronously).
   * @param {WKWebView} view @param {string} title */
  const titled = async (view, title) => {
    for (let i = 0; i < 30 && view.title !== title; i++) await sleep(100);
    return view.title;
  };

  /** Wait once for 'finish' or 'fail' on a WKWebView after triggering navigation.
   * @param {WKWebView} view @param {() => void} trigger */
  const waitNav = (view, trigger) => new Promise((resolve, reject) => {
    const cleanup = () => {
      view.removeEventListener('finish', onFinish);
      view.removeEventListener('fail', onFail);
    };
    const onFinish = () => { cleanup(); resolve(undefined); };
    /** @param {WKNavigationFailEvent} e */
    const onFail = (e) => {
      cleanup();
      const err = new Error(e.errorDescription || 'navigation failed');
      err.name = e.errorCode === -999 ? 'AbortError' : 'NetworkError';
      reject(err);
    };
    view.addEventListener('finish', onFinish);
    view.addEventListener('fail', onFail);
    trigger();
  });

  console.log('--- WKWebView ---');

  // ===== Removed Electron APIs must not exist =====
  const g = /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (globalThis));
  for (const legacy of ['WebView', 'WebContents', 'Session', 'session',
                        'WebContentsWillNavigateEvent', 'WebContentsDidNavigateEvent',
                        'WebContentsDidFailLoadEvent', 'WebContentsIpcMessageEvent',
                        'WebContentsPreloadErrorEvent', 'WebContentsPageTitleUpdatedEvent',
                        'WebContentsConsoleMessageEvent', 'WebContentsNewWindowEvent']) {
    assert('已删掉 Electron 符号 ' + legacy, typeof g[legacy], 'undefined');
  }

  // ===== Construction, inheritance, defaults, invalid args =====
  const web = new WKWebView();
  assert('WKWebView 是 UIView', web instanceof UIView, true);
  assert('WKWebView.configuration 是 WKWebViewConfiguration',
         web.configuration instanceof WKWebViewConfiguration, true);
  assert('WKWebView.scrollView 是 UIScrollView', web.scrollView instanceof UIScrollView, true);
  assert('还没加载：URL 是 null', web.URL, null);
  assert('还没加载：title 是空串或 null', web.title === '' || web.title === null, true);
  assert('还没加载：isLoading 是 false', web.isLoading, false);
  assert('还没加载：canGoBack 是 false', web.canGoBack, false);
  assert('还没加载：canGoForward 是 false', web.canGoForward, false);

  assert('不支持自定义 close 方法', 'close' in web, false);
  assert('不支持直接读 navigationDelegate', 'navigationDelegate' in web, false);
  assert('不支持直接读 UIDelegate', 'UIDelegate' in web, false);

  assert('new WKWebView(5) 抛 TypeError',
         thrown(() => new WKWebView(/** @type {any} */ (5))).split(':')[0], 'TypeError');
  assert('只读 URL 不可写',
         thrown(() => { /** @type {any} */ (web).URL = 'https://example.com/'; }).split(':')[0], 'TypeError');

  {
    class MyWKWebView extends WKWebView {}
    const mine = new MyWKWebView();
    assert('WKWebView 可继承', mine instanceof WKWebView && mine instanceof MyWKWebView, true);
  }

  assert('WKWebView 不认识的事件当自定义事件', customEventWorks(web, 'custom-web-event'), '收到一次');

  // ===== UI on screen =====
  /** Mount a rounded bordered WKWebView pinned to the top edges of a section host.
   * @param {UIView} container
   * @param {WKWebView} view
   * @param {number} height */
  const mountCardWebView = (container, view, height) => {
    view.translatesAutoresizingMaskIntoConstraints = false;
    view.layer.cornerRadius = 10;
    view.layer.masksToBounds = true;
    view.layer.borderWidth = 1;
    view.layer.borderColor = UIColor.separatorColor;
    container.addSubview(view);
    NSLayoutConstraint.activateConstraints([
      view.topAnchor.constraintEqualToAnchor(container.topAnchor),
      view.leadingAnchor.constraintEqualToAnchor(container.leadingAnchor, { constant: 16 }),
      view.trailingAnchor.constraintEqualToAnchor(container.trailingAnchor, { constant: -16 }),
      view.heightAnchor.constraintEqualToConstant(height),
    ]);
  };

  const host = ctx.section('WKWebView：原生网页视图', 300);
  mountCardWebView(host, web, 240);

  /** @type {[string, () => void][]} */
  const actions = [
    ['example.com', () => { web.loadRequest('https://example.com/'); }],
    ['后退', () => { web.goBack(); }],
    ['前进', () => { web.goForward(); }],
    ['刷新', () => { web.reload(); }],
  ];
  const bar = new UIStackView();
  bar.axis = 'horizontal';
  bar.spacing = 8;
  bar.distribution = 'fillEqually';
  bar.translatesAutoresizingMaskIntoConstraints = false;
  for (const [title, handler] of actions) {
    const button = UIButton.buttonWithType('system');
    button.setTitle(title, { forState: ['normal'] });
    button.backgroundColor = UIColor.tertiarySystemFillColor;
    button.layer.cornerRadius = 8;
    button.addEventListener('click', handler);
    bar.addArrangedSubview(button);
  }
  host.addSubview(bar);
  NSLayoutConstraint.activateConstraints([
    bar.topAnchor.constraintEqualToAnchor(web.bottomAnchor, { constant: 10 }),
    bar.leadingAnchor.constraintEqualToAnchor(host.leadingAnchor, { constant: 16 }),
    bar.trailingAnchor.constraintEqualToAnchor(host.trailingAnchor, { constant: -16 }),
    bar.heightAnchor.constraintEqualToConstant(36),
  ]);

  // Dedicated standalone WKWebView displaying https://example.com/ without test navigation overwriting it.
  const showcaseHost = ctx.section('WKWebView：展示 example.com', 300);
  const showcase = new WKWebView();
  mountCardWebView(showcaseHost, showcase, 240);
  const reloadShowcase = UIButton.buttonWithType('system');
  reloadShowcase.setTitle('重新加载 https://example.com/', { forState: ['normal'] });
  reloadShowcase.backgroundColor = UIColor.tertiarySystemFillColor;
  reloadShowcase.layer.cornerRadius = 8;
  reloadShowcase.translatesAutoresizingMaskIntoConstraints = false;
  reloadShowcase.addEventListener('click', () => { showcase.loadRequest('https://example.com/'); });
  showcaseHost.addSubview(reloadShowcase);
  NSLayoutConstraint.activateConstraints([
    reloadShowcase.topAnchor.constraintEqualToAnchor(showcase.bottomAnchor, { constant: 10 }),
    reloadShowcase.leadingAnchor.constraintEqualToAnchor(showcaseHost.leadingAnchor, { constant: 16 }),
    reloadShowcase.trailingAnchor.constraintEqualToAnchor(showcaseHost.trailingAnchor, { constant: -16 }),
    reloadShowcase.heightAnchor.constraintEqualToConstant(36),
  ]);
  showcase.loadRequest('https://example.com/');

  // ===== Asynchronous load / navigation / cancelable beforenavigate / scripts =====
  const run = async () => {
    const urlA = pageURL('Page A', '<p>A</p>');
    const urlB = pageURL('Page B', '<p>B</p><a id="lnk" href="https://example.com/blocked">go</a>');

    /** @type {string[]} */
    const seq = [];
    /** @type {WKNavigationCommitEvent[]} */
    const commits = [];
    let titleChanges = 0;
    web.addEventListener('start', () => { seq.push('start'); });
    web.addEventListener('commit', (e) => { seq.push('commit'); commits.push(e); });
    web.addEventListener('finish', () => { seq.push('finish'); });
    web.addEventListener('titlechange', () => { titleChanges++; });

    await waitNav(web, () => web.loadRequest(urlA));
    assert('加载 A：顺序是 start -> commit -> finish', seq.join(','), 'start,commit,finish');
    assert('加载 A：URL 等于加载地址', web.URL, urlA);
    assert('加载 A：title 是 Page A', await titled(web, 'Page A'), 'Page A');
    assert('加载 A：isLoading 变为 false', web.isLoading, false);
    for (let i = 0; i < 40 && titleChanges < 1; i++) await sleep(25);
    assert('加载 A：收到 titlechange', titleChanges >= 1, true);
    assert('加载 A：commit 是 WKNavigationCommitEvent',
           commits[0] instanceof WKNavigationCommitEvent, true);
    assert('data URL 的 commit statusCode 为 -1', commits[0].statusCode, -1);

    // Navigation history (string URL)
    await waitNav(web, () => web.loadRequest(urlB));
    assert('loadRequest(string)：URL 变为 B', web.URL, urlB);
    assert('能后退', web.canGoBack, true);
    assert('不能前进', web.canGoForward, false);

    await waitNav(web, () => web.goBack());
    assert('goBack：回到 A', web.URL, urlA);
    assert('goBack 后可前进', web.canGoForward, true);

    await waitNav(web, () => web.goForward());
    assert('goForward：回到 B', web.URL, urlB);

    await waitNav(web, () => web.reload());
    assert('reload：仍是 B', web.URL, urlB);

    // Invalid arguments throw TypeError
    assert('loadRequest(123) 抛 TypeError',
           thrown(() => web.loadRequest(/** @type {any} */ (123))).split(':')[0], 'TypeError');
    assert('loadRequest("not a url") 抛 TypeError',
           thrown(() => web.loadRequest('')).split(':')[0], 'TypeError');

    // Request object argument (wait for completion so next load does not interrupt it)
    const localDir = 'file://' + application.fileSystem.assets + '/web/';
    const localIndex = localDir + 'index.html';
    const localOther = localDir + 'other.html';
    await waitNav(web, () => web.loadRequest(new Request(localOther, { headers: { 'X-Test': '1' } })));
    assert('loadRequest(Request) 到达 other.html', web.URL, localOther);

    // loadFileURL (also test URL object arguments with file:// URLs)
    await waitNav(web, () => web.loadFileURL(new URL(localIndex), {
      allowingReadAccessToURL: new URL(localDir),
    }));
    assert('loadFileURL(URL)：加载到 index.html', web.URL, localIndex);
    await waitNav(web, () => web.loadRequest(new URL(localOther)));
    assert('loadRequest(URL)：加载到 other.html', web.URL, localOther);
    assert('loadFileURL 缺 allowingReadAccessToURL 抛 TypeError',
           thrown(() => web.loadFileURL(localIndex, /** @type {any} */ ({}))).split(':')[0], 'TypeError');

    // Sync cancelable beforenavigate
    const gate = new WKWebView();
    await waitNav(gate, () => gate.loadRequest(urlA));
    /** @type {WKNavigationActionEvent[]} */
    const navActions = [];
    let shouldCancel = false;
    gate.addEventListener('beforenavigate', (e) => {
      navActions.push(e);
      if (shouldCancel) e.preventDefault();
    });

    await waitNav(gate, () => gate.loadRequest(urlB));
    assert('beforenavigate：不取消时收到事件', navActions.length >= 1, true);
    assert('beforenavigate：事件类是 WKNavigationActionEvent',
           navActions[0] instanceof WKNavigationActionEvent, true);
    assert('beforenavigate：cancelable 为 true', navActions[0].cancelable, true);
    assert('beforenavigate：isMainFrame 为 true', navActions[0].isMainFrame, true);
    assert('beforenavigate：navigationType 为 string', typeof navActions[0].navigationType, 'string');
    assert('beforenavigate：未取消则跳转到 B', gate.URL, urlB);

    shouldCancel = true;
    gate.loadRequest(urlA);
    await sleep(250);
    assert('beforenavigate：preventDefault 后停留在 B', gate.URL, urlB);

    // stopLoading & fail event
    const failPage = new WKWebView();
    const failOutcome = await outcome(waitNav(failPage, () => {
      failPage.loadRequest('https://nonexistent.invalid/');
    }));
    assert('不存在的域名触发 fail', failOutcome === 'NetworkError' || failOutcome === 'AbortError', true);

    // evaluateJavaScript
    await waitNav(web, () => web.loadRequest(urlA));
    assert('evaluateJavaScript：基本运算', await web.evaluateJavaScript('1 + 2'), 3);
    const evalObj = /** @type {any} */ (await web.evaluateJavaScript('({ a: 1, b: "ok" })'));
    assert('evaluateJavaScript：对象返回',
           evalObj !== null && typeof evalObj === 'object' &&
           evalObj.a === 1 && evalObj.b === 'ok', true);
    assert('evaluateJavaScript：undefined 返回 undefined',
           await web.evaluateJavaScript('void 0'), undefined);
    assert('evaluateJavaScript：语法错 reject',
           await outcome(web.evaluateJavaScript('const =')), 'Error');
    assert('evaluateJavaScript：非字符串参数 reject TypeError',
           await outcome(web.evaluateJavaScript(/** @type {any} */ (42))), 'TypeError');

    console.log('--- WKWebView：基础验收跑完 ---');
  };

  return run().catch((err) => {
    console.log('  ✗ WKWebView 这一步中途抛了: ' + (err && err.stack || err));
  });
}
