import { customEventWorks } from '../support.js';
// WebView: put a web page into the UI.
//
// Shaped like Electron: WebView is the view, webContents is the page inside it. Loading,
// navigation, events, and intercepting navigations the page starts itself (will-navigate). Running
// scripts and cookies come in later sections.
//
// Most cases use data: URLs, so they run without a network. Only two need the network (HTTP status
// codes), and they report unverified when the network is unreachable.

/** @param {import("../main.js").StepContext} ctx */
export function stepWebView(ctx) {
  const { assert } = ctx;
  const noop = () => {};
  /** @param {() => void} run */
  const thrown = (run) => {
    try { run(); return '没抛'; }
    catch (err) { return /** @type {Error} */ (err).name + ': ' + /** @type {Error} */ (err).message; }
  };
  /** How a Promise ended: 'ok' if it resolved, the error's name if it rejected
   * @param {Promise<unknown>} promise */
  const outcome = (promise) => promise.then(
    () => 'ok', (err) => /** @type {Error} */ (err).name);
  /** @param {number} ms */
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  /** A small web page with its own title
   * @param {string} title @param {string} [body] */
  const pageURL = (title, body = '') =>
    'data:text/html;charset=utf-8,' + encodeURIComponent(
      '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>' + title + '</title>' +
      '<body style="font:17px -apple-system;padding:16px;color:#333">' +
      '<h3>' + title + '</h3>' + body);

  console.log('--- WebView ---');

  // ===== What a new one looks like =====
  const web = new WebView();
  const contents = web.webContents;
  assert('WebView 是 UIView', web instanceof UIView, true);
  assert('webContents 是 WebContents', contents instanceof WebContents, true);
  assert('读两次 webContents 是同一个对象', web.webContents === contents, true);
  assert('WebContents 不能自己建',
         // @ts-expect-error the constructor is private
         thrown(() => new WebContents()),
         'TypeError: Illegal constructor: WebContents is created by the runtime, not by new');
  {
    class MyWeb extends WebView {}
    const mine = new MyWeb();
    assert('WebView 能继承：子类 new 出来是 WebView', mine instanceof WebView && mine instanceof MyWeb, true);
    assert('WebView 的子类有自己的 webContents', mine.webContents instanceof WebContents, true);
  }

  assert('还没加载：getURL() 是空串', contents.getURL(), '');
  assert('还没加载：getTitle() 是空串', contents.getTitle(), '');
  assert('还没加载：isLoading() 是 false', contents.isLoading(), false);
  assert('isDestroyed() 是 false', contents.isDestroyed(), false);
  assert('isCrashed() 是 false', contents.isCrashed(), false);

  const history = contents.navigationHistory;
  assert('读两次 navigationHistory 是同一个对象', contents.navigationHistory === history, true);
  assert('还没加载：不能后退', history.canGoBack(), false);
  assert('还没加载：不能前进', history.canGoForward(), false);

  // Unknown event names are not rejected; they are treated as custom events (same as EventTarget
  // in browsers)
  assert('webContents：不认识的事件名当自定义事件', customEventWorks(contents, 'did-finsh-load'), '收到一次');

  // ===== Option conversion (per Web IDL) =====
  assert('new WebView(null) 等于不传', thrown(() => new WebView(/** @type {any} */ (null))), '没抛');
  assert('webPreferences 传 null 等于不传',
         thrown(() => new WebView({ webPreferences: /** @type {any} */ (null) })), '没抛');
  assert('partition: undefined 视为没带',
         thrown(() => new WebView({ webPreferences: { partition: undefined } })), '没抛');
  assert('partition 给数字，按字符串转',
         thrown(() => new WebView({ webPreferences: { partition: /** @type {any} */ (5) } })),
         '没抛');

  // ===== On screen =====
  const host = ctx.section('WebView：网页（点下面的按钮）', 344);
  web.frame = new CGRect(16, 0, 100, 240);
  web.layer.cornerRadius = 10;
  web.layer.masksToBounds = true;
  web.layer.borderWidth = 1;
  web.layer.borderColor = UIColor.separatorColor;
  host.addSubview(web);
  // Width follows the section: 16 on each side
  const fit = () => { web.frame = new CGRect(16, 0, Math.max(0, host.bounds.width - 32), 240); };
  fit();
  setTimeout(fit, 0);
  setTimeout(fit, 1000);

  /** @type {[string, () => void][]} */
  const actions = [
    ['example.com', () => { contents.loadURL('https://example.com/'); }],
    ['后退', () => { history.goBack(); }],
    ['前进', () => { history.goForward(); }],
    ['刷新', () => { contents.reload(); }],
  ];
  actions.forEach(([title, run], index) => {
    const button = UIButton.buttonWithType('system');
    button.setTitle(title, { forState: ['normal'] });
    button.frame = new CGRect(16 + index * 92, 252, 88, 40);
    button.addEventListener('click', () => {
      console.log('  ✓ 真实触摸：' + title);
      run();
    });
    host.addSubview(button);
  });

  let blocking = false;
  const toggle = UIButton.buttonWithType('system');
  const showToggle = () => {
    toggle.setTitle(blocking ? '拦住网页里的跳转：开（点链接不会跳）' : '拦住网页里的跳转：关',
                    { forState: ['normal'] });
  };
  showToggle();
  toggle.frame = new CGRect(16, 296, 320, 40);
  toggle.contentHorizontalAlignment = 'leading';
  toggle.addEventListener('click', () => {
    blocking = !blocking;
    showToggle();
    console.log('  ✓ 真实触摸：拦住网页里的跳转 = ' + blocking);
  });
  host.addSubview(toggle);

  // ===== Events =====
  /** @type {string[]} */
  const seen = [];
  /** @type {WebContentsDidNavigateEvent[]} */
  const navigations = [];
  /** @type {WebContentsDidFailLoadEvent[]} */
  const failures = [];
  /** @type {string[]} */
  const titles = [];
  // After the automatic part ends, events switch to logging, for real touches
  let live = false;
  contents.addEventListener('did-start-loading', (e) => {
    seen.push(e.type);
    if (live) console.log('  · did-start-loading');
  });
  contents.addEventListener('did-stop-loading', (e) => {
    seen.push(e.type);
    if (live) console.log('  · did-stop-loading，标题「' + contents.getTitle() + '」');
  });
  contents.addEventListener('did-finish-load', (e) => {
    seen.push(e.type);
    if (live) console.log('  · did-finish-load ' + contents.getURL().slice(0, 60));
  });
  contents.addEventListener('did-navigate', (e) => {
    seen.push(e.type);
    navigations.push(e);
    if (live) console.log('  · did-navigate ' + e.url.slice(0, 60) + '，状态码 ' + e.httpResponseCode);
  });
  contents.addEventListener('did-fail-load', (e) => {
    seen.push(e.type);
    failures.push(e);
    if (live) console.log('  · did-fail-load ' + e.errorCode + ' ' + e.errorDescription);
  });
  contents.addEventListener('page-title-updated', (e) => {
    titles.push(e.title);
    if (live) console.log('  · page-title-updated「' + e.title + '」');
  });
  contents.addEventListener('render-process-gone', () => {
    // This one only arrives if the web page's process really dies. Acceptance does not kill it on
    // purpose; killing that process inside the simulator from the Mac shows this line
    console.log('  ✓ 实测：render-process-gone 到了，isCrashed() = ' + contents.isCrashed() +
                '；重新加载');
    contents.reload();
  });

  /** Wait for the next occurrence of an event
   * @param {WebContentsEventType} type @param {WebContents} [from] */
  const next = (type, from = contents) => new Promise((resolve) => {
    from.addEventListener(type, () => resolve(undefined), { once: true });
  });

  // Wait for the title to become a given value. **Do not read the title directly in
  // did-finish-load**: measured, after a reload did-finish-load arrives first and the title after
  // (on the first load the title arrives first)
  /** @param {string} title @param {WebContents} [from] */
  const titled = async (title, from = contents) => {
    for (let i = 0; i < 30 && from.getTitle() !== title; i++) await sleep(100);
    return from.getTitle();
  };

  const run = async () => {
    // ----- Load a web page -----
    const urlA = pageURL('第一页', '<p>这是 data: 地址里的一张网页。</p>');
    const urlB = pageURL('第二页', '<p>从第一页过来的。</p>');
    const loading = contents.loadURL(urlA);
    assert('loadURL 返回 Promise', loading instanceof Promise, true);
    console.log('  实测：loadURL 之后立刻读 isLoading() = ' + contents.isLoading());
    assert('加载完，Promise 兑现的值是 undefined', await loading, undefined);
    console.log('  实测：Promise 兑现那一刻的标题「' + contents.getTitle() + '」');
    assert('加载完：getTitle()', await titled('第一页'), '第一页');
    assert('加载完：getURL() 是那个地址', contents.getURL(), urlA);
    await sleep(200);   // No guarantee whether did-stop-loading or did-finish-load comes first
    assert('加载完：isLoading() 是 false', contents.isLoading(), false);
    console.log('  实测：一次加载的事件顺序 ' + seen.join(' → '));
    assert('四个加载事件各来一次',
           ['did-start-loading', 'did-navigate', 'did-finish-load', 'did-stop-loading']
             .map((type) => seen.filter((s) => s === type).length).join(','), '1,1,1,1');
    assert('did-start-loading 在 did-navigate 之前',
           seen.indexOf('did-start-loading') < seen.indexOf('did-navigate'), true);
    assert('did-navigate 在 did-finish-load 之前',
           seen.indexOf('did-navigate') < seen.indexOf('did-finish-load'), true);
    assert('did-navigate 带着地址', navigations[0].url, urlA);
    assert('不是 HTTP 的导航，httpResponseCode 是 -1', navigations[0].httpResponseCode, -1);
    assert('page-title-updated 带着标题', titles.includes('第一页'), true);
    assert('事件的 target 是 webContents', navigations[0].target === contents, true);
    assert('did-navigate 是 WebContentsDidNavigateEvent', navigations[0] instanceof WebContentsDidNavigateEvent, true);

    // ----- Back and forward -----
    await contents.loadURL(urlB);
    assert('第二页加载完', await titled('第二页'), '第二页');
    assert('现在能后退', history.canGoBack(), true);
    assert('还不能前进', history.canGoForward(), false);
    let arrived = next('did-finish-load');
    history.goBack();
    await arrived;
    assert('后退之后回到第一页', await titled('第一页'), '第一页');
    assert('后退之后能前进', history.canGoForward(), true);
    assert('后退到头了，不能再退', history.canGoBack(), false);
    assert('不能后退时 goBack() 是空操作', thrown(() => history.goBack()), '没抛');
    arrived = next('did-finish-load');
    history.goForward();
    await arrived;
    assert('前进之后是第二页', await titled('第二页'), '第二页');

    // ----- Reload -----
    const mark = seen.length;
    arrived = next('did-finish-load');
    contents.reload();
    await arrived;
    console.log('  实测：reload() 到 did-finish-load 之间的事件 ' + seen.slice(mark).join(' → ') +
                '；did-finish-load 那一刻的标题「' + contents.getTitle() + '」');
    assert('reload() 之后还是第二页', await titled('第二页'), '第二页');

    // ----- Bad URL: rejected on the spot, no load is started -----
    const before = seen.length;
    assert('地址没带协议：拒绝，TypeError',
           await outcome(contents.loadURL('example.com')), 'TypeError');
    assert('空地址：拒绝，TypeError', await outcome(contents.loadURL('')), 'TypeError');
    assert('地址不对时没有发起加载（没有新的事件）', seen.length, before);

    // ----- Load failure -----
    failures.length = 0;
    /** @type {any} */
    let failure = null;
    try { await contents.loadURL('https://nacre-does-not-exist.invalid/'); }
    catch (err) { failure = err; }
    assert('域名解析不了：Promise 拒绝', failure instanceof Error, true);
    assert('拒绝的错误 name 是 NetworkError', failure && failure.name, 'NetworkError');
    assert('拒绝的是 DOMException', failure instanceof DOMException, true);
    assert('系统的 domain 在 cause 上', failure && failure.cause && failure.cause.domain, 'NSURLErrorDomain');
    console.log('  实测：域名解析不了的 code = ' + (failure && failure.cause && failure.cause.code) +
                '，message = ' + (failure && failure.message));
    assert('同时收到一次 did-fail-load', failures.length, 1);
    if (failures.length > 0) {
      assert('did-fail-load 的 errorCode 和拒绝的 code 是同一个数',
             failures[0].errorCode, failure && failure.cause && failure.cause.code);
      assert('did-fail-load 是 WebContentsDidFailLoadEvent', failures[0] instanceof WebContentsDidFailLoadEvent, true);
      assert('validatedURL 是失败的那个地址',
             failures[0].validatedURL, 'https://nacre-does-not-exist.invalid/');
      assert('isMainFrame 是 true', failures[0].isMainFrame, true);
      assert('errorDescription 是字符串', typeof failures[0].errorDescription, 'string');
    }
    assert('失败之后还停在原来那一页', await titled('第二页'), '第二页');

    // ----- A later load supersedes an earlier one -----
    const first = contents.loadURL(urlA);
    const second = contents.loadURL(urlB);
    assert('连着加载两次：前一次拒绝，AbortError', await outcome(first), 'AbortError');
    assert('连着加载两次：后一次兑现', await outcome(second), 'ok');
    assert('停在后一次的那一页', await titled('第二页'), '第二页');

    // ----- stop() -----
    failures.length = 0;
    const stopped = contents.loadURL('https://httpbin.org/delay/5');
    contents.stop();
    /** @type {any} */
    let stopError = null;
    try { await stopped; } catch (err) { stopError = err; }
    assert('stop() 停掉的加载：拒绝，AbortError', stopError && stopError.name, 'AbortError');
    assert('被停掉的是 DOMException', stopError instanceof DOMException, true);
    assert('被停掉的 cause.code 是 -999', stopError && stopError.cause && stopError.cause.code, -999);
    await sleep(200);
    console.log('  实测：被 stop() 停掉时 did-fail-load 来了 ' + failures.length + ' 次' +
                (failures.length > 0 ? '，errorCode = ' + failures[0].errorCode : ''));

    // ----- Not awaiting the Promise does not report an unhandled rejection -----
    //
    // Listening only to events and ignoring the return value is common. A failure should not add an
    // extra unhandledrejection
    let unhandled = 0;
    const onUnhandled = () => { unhandled++; };
    application.addEventListener('unhandledrejection', onUnhandled);
    contents.loadURL('https://nacre-does-not-exist.invalid/');
    await next('did-fail-load');
    await sleep(300);
    application.removeEventListener('unhandledrejection', onUnhandled);
    assert('不接 loadURL 的 Promise，失败时也不报未处理的拒绝', unhandled, 0);

    // ----- HTTP status codes (need the network) -----
    navigations.length = 0;
    const online = await outcome(contents.loadURL('https://httpbin.org/status/404'));
    if (online === 'ok' && navigations.length > 0) {
      assert('404 的网页：加载本身算成功，状态码在 did-navigate 上',
             navigations[navigations.length - 1].httpResponseCode, 404);
      navigations.length = 0;
      await outcome(contents.loadURL('https://httpbin.org/html'));
      assert('200 的网页：httpResponseCode 是 200',
             navigations.length > 0 && navigations[navigations.length - 1].httpResponseCode, 200);
      console.log('  实测：httpbin.org/html 的标题「' + contents.getTitle() +
                  '」，地址 ' + contents.getURL());
    } else {
      console.log('  ! httpbin.org 连不上（' + online + '），HTTP 状态码那两条未验证');
    }

    // ----- will-navigate: when the page wants to navigate on its own, ask first -----
    //
    // Checked with a separate web page (added to the UI but hidden, so its timers run normally);
    // the one on screen does **not** have will-navigate attached during the automatic part: the
    // assertions above watch the behavior when nobody listens.
    //
    // All target addresses are domains that cannot be resolved: if intercepted, it never even
    // connects; if allowed, did-fail-load arrives, which serves as evidence that "it really was
    // allowed". So this part does not need the network
    const gate = new WebView();
    const gated = gate.webContents;
    gate.isHidden = true;
    gate.frame = new CGRect(0, 0, 10, 10);
    host.addSubview(gate);
    /** @type {WebContentsWillNavigateEvent[]} */
    let asked = [];
    /** @type {string[]} */
    let loads = [];
    /** @type {number[]} */
    let failCodes = [];
    let refuse = true;
    gated.addEventListener('will-navigate', (e) => {
      asked.push(e);
      if (refuse) e.preventDefault();
    });
    /** @type {boolean[]} */
    const otherCancelable = [];
    gated.addEventListener('did-navigate', (e) => {
      loads.push(e.type);
      e.preventDefault();   // per the standard, a no-op on a non-cancelable event
      otherCancelable.push(e.cancelable || e.defaultPrevented);
    });
    gated.addEventListener('did-start-loading', (e) => { loads.push(e.type); });
    gated.addEventListener('did-finish-load', (e) => { loads.push(e.type); });
    gated.addEventListener('did-fail-load', (e) => { loads.push(e.type); failCodes.push(e.errorCode); });
    /** A web page that runs a script by itself 200 ms after loading
     * @param {string} title @param {string} script */
    const scripted = (title, script) => pageURL(title,
      '<a id="l" href="https://nacre-gate.invalid/link">link</a>' +
      '<form id="f" method="post" action="https://nacre-gate.invalid/form"></form>' +
      '<script>setTimeout(() => { ' + script + ' }, 200);</script>');
    /** Load such a page and wait for its script to finish. Returns how many times it asked meanwhile
     * @param {string} title @param {string} script @param {() => boolean} [done]
     * @param {number} [limit] the longest to wait, in milliseconds. Stops waiting once the
     *   condition holds */
    const act = async (title, script, done = () => asked.length > 0, limit = 2500) => {
      await gated.loadURL(scripted(title, script));
      asked = []; loads = []; failCodes = [];
      for (let waited = 0; waited < limit && !done(); waited += 100) await sleep(100);
      await sleep(300);   // wait so anything that should not happen has time to happen
      return asked.length;
    };

    // Started by the app itself: not asked
    const plainA = pageURL('甲');
    await gated.loadURL(plainA);
    await gated.loadURL(pageURL('乙'));
    arrived = next('did-finish-load', gated);
    gated.navigationHistory.goBack();
    await arrived;
    arrived = next('did-finish-load', gated);
    gated.navigationHistory.goForward();
    await arrived;
    arrived = next('did-finish-load', gated);
    gated.reload();
    await arrived;
    await sleep(200);
    assert('loadURL、后退、前进、reload()：都不派发 will-navigate', asked.length, 0);
    assert('别的事件不可取消，preventDefault() 无效', otherCancelable.includes(true), false);

    // Page script changes location: asked, and can be stopped
    assert('脚本改 location：派发一次 will-navigate',
           await act('改地址', "location.href = 'https://nacre-gate.invalid/href';"), 1);
    assert('will-navigate 带着要去的地址', asked[0].url, 'https://nacre-gate.invalid/href');
    assert('脚本改 location 的 navigationType 是 other', asked[0].navigationType, 'other');
    assert('isMainFrame 是 true', asked[0].isMainFrame, true);
    assert('will-navigate 是可取消的', asked[0].cancelable, true);
    assert('will-navigate 是 WebContentsWillNavigateEvent', asked[0] instanceof WebContentsWillNavigateEvent, true);
    assert('事件的 target 是 webContents', asked[0].target === gated, true);
    assert('拦住之后 defaultPrevented 是 true', asked[0].defaultPrevented, true);
    assert('拦住之后一个加载事件都没有', loads.join(','), '');
    assert('拦住之后网页留在原地', gated.getTitle(), '改地址');
    assert('拦住之后 isLoading() 是 false', gated.isLoading(), false);

    // Clicking a link (the script clicks for the user)
    assert('点链接：派发一次 will-navigate',
           await act('点链接', "document.getElementById('l').click();"), 1);
    assert('点链接的 navigationType 是 linkActivated', asked[0].navigationType, 'linkActivated');
    assert('点链接：地址是链接的地址', asked[0].url, 'https://nacre-gate.invalid/link');
    assert('点链接：拦住了，没有加载事件', loads.join(','), '');

    // Submitting a form
    assert('提交表单：派发一次 will-navigate',
           await act('表单', "document.getElementById('f').submit();"), 1);
    assert('提交表单的 navigationType 是 formSubmitted', asked[0].navigationType, 'formSubmitted');
    assert('提交表单：地址是表单的 action', asked[0].url, 'https://nacre-gate.invalid/form');

    // A scheme the web page does not recognize: intercept it and handle it yourself
    assert('tel: 链接：派发一次 will-navigate',
           await act('电话', "location.href = 'tel:10086';"), 1);
    assert('tel: 链接：地址原样给', asked[0].url, 'tel:10086');
    assert('tel: 链接：拦住了，没有加载失败', loads.join(','), '');

    // A scheme defined by the app: also interceptable, and the URL is passed as is
    assert('自定义协议的链接：派发一次 will-navigate',
           await act('自定义协议', "location.href = 'myapp://share?id=1';"), 1);
    assert('自定义协议的链接：地址原样给', asked[0].url, 'myapp://share?id=1');
    assert('自定义协议的链接：拦住了，没有加载失败', loads.join(','), '');

    // The page reloads itself. window.name marks "already reloaded once": a data: page cannot
    // use sessionStorage
    assert('网页自己 location.reload()：派发一次 will-navigate',
           await act('自己刷新', "if (!window.name) { window.name = 'r'; location.reload(); }"), 1);
    assert('网页自己刷新的 navigationType 是 reload', asked[0].navigationType, 'reload');
    assert('网页自己刷新：拦住了，没有加载事件', loads.join(','), '');

    // The page goes back by itself
    await gated.loadURL(plainA);
    assert('网页自己 history.back()：派发一次 will-navigate',
           await act('自己后退', 'history.back();'), 1);
    assert('网页自己后退的 navigationType 是 backForward', asked[0].navigationType, 'backForward');
    assert('网页自己后退：地址是上一页的', asked[0].url, plainA);
    assert('网页自己后退：拦住了，还在这一页', gated.getTitle(), '自己后退');

    // Only the part after # changes: not asked On iOS 26 the # in a data: page's URL reads back as
    // %23; both are accepted
    const anchored = () => /(#|%23)x$/.test(gated.getURL());
    assert('只改 #：不派发 will-navigate',
           await act('锚点', "location.hash = 'x';", anchored), 0);
    assert('只改 #：地址确实变了', anchored(), true);
    console.log('  实测：data: 网页改锚点之后，getURL() 的结尾是 ' + gated.getURL().slice(-4));

    // Loads inside an <iframe>: not asked
    assert('<iframe> 里的加载：不派发 will-navigate',
           await act('内嵌', "const i = document.createElement('iframe'); " +
                     "i.src = 'https://nacre-gate.invalid/frame'; document.body.append(i);",
                     () => false), 0);

    // Not intercepted: navigates as usual. The domain cannot be resolved, so did-fail-load arrives
    refuse = false;
    assert('不调 preventDefault()：照样派发一次',
           // This one waits for the system to actually try resolving the domain before failing, so
           // give it 10 seconds: 2.5 seconds is not enough when there are many steps and the main
           // thread is busy; it failed three times in the last six runs
           await act('放行', "location.href = 'https://nacre-gate.invalid/allowed';",
                     () => loads.includes('did-fail-load'), 10000), 1);
    assert('不调 preventDefault()：defaultPrevented 是 false', asked[0].defaultPrevented, false);
    assert('不调 preventDefault()：跳转照常发生（解析不了，收到 did-fail-load）',
           loads.includes('did-fail-load'), true);

    // tel: not intercepted: the system's web view does not recognize this scheme, so loading fails
    await act('电话放行', "location.href = 'tel:10086';", () => loads.includes('did-fail-load'));
    console.log('  实测：不拦 tel: 链接，did-fail-load 的 errorCode = ' + failCodes.join(','));
    assert('不拦 tel: 链接：加载失败，errorCode 是 -1002', failCodes[0], -1002);

    // A listener throws: treated as not canceled, and the navigation proceeds
    const thrower = () => { throw new Error('这条是验收故意抛的，它会从 error 事件报出来'); };
    gated.addEventListener('will-navigate', thrower);
    await act('监听器抛', "location.href = 'https://nacre-gate.invalid/thrown';",
              () => loads.includes('did-fail-load'));
    assert('监听器抛了：跳转照常发生', loads.includes('did-fail-load'), true);
    gated.removeEventListener('will-navigate', thrower);

    // Intercept first, check asynchronously, then load it yourself: loadURL does not dispatch
    // will-navigate, so it does not loop back
    refuse = false;
    const later = pageURL('查完再去');
    const deferring = (/** @type {WebContentsWillNavigateEvent} */ e) => {
      e.preventDefault();
      sleep(150).then(() => gated.loadURL(later));
    };
    gated.addEventListener('will-navigate', deferring);
    await act('先拦住', "location.href = 'https://nacre-gate.invalid/later';",
              () => gated.getURL() === later);
    assert('先拦住再自己 loadURL：只派发了一次（loadURL 不会再绕回来）', asked.length, 1);
    assert('先拦住再自己 loadURL：最后到了自己加载的那一页', gated.getURL(), later);
    gated.removeEventListener('will-navigate', deferring);

    // Server redirects (need the network): app-initiated ones are not asked; page-initiated ones
    // ask only for the first URL
    refuse = true;
    asked = [];
    const redirected = await outcome(gated.loadURL('https://httpbin.org/redirect/1'));
    if (redirected === 'ok') {
      assert('loadURL 到一个会重定向的地址：不派发 will-navigate', asked.length, 0);
      assert('loadURL 到一个会重定向的地址：落在重定向之后的地址',
             gated.getURL(), 'https://httpbin.org/get');
      refuse = false;
      await act('跳去重定向', "location.href = 'https://httpbin.org/redirect/1';",
                () => loads.includes('did-finish-load') || loads.includes('did-fail-load'));
      assert('网页跳到一个会重定向的地址：只问一次', asked.length, 1);
      assert('问的是重定向之前的那个地址',
             asked.length > 0 && asked[0].url, 'https://httpbin.org/redirect/1');
      assert('重定向本身没有再问，最后落在目标地址', gated.getURL(), 'https://httpbin.org/get');
    } else {
      console.log('  ! httpbin.org 连不上（' + redirected + '），服务器重定向那几条未验证');
    }

    // Destroying the page inside a will-navigate listener: the answer still gets delivered, and
    // nothing breaks
    const fragile = new WebView();
    const fragileContents = fragile.webContents;
    fragile.isHidden = true;
    fragile.frame = new CGRect(0, 0, 10, 10);
    host.addSubview(fragile);
    let closedInside = false;
    fragileContents.addEventListener('will-navigate', () => {
      fragileContents.close();
      closedInside = true;
    });
    await fragileContents.loadURL(scripted('要被销毁', "location.href = 'https://nacre-gate.invalid/gone';"));
    for (let i = 0; i < 25 && !closedInside; i++) await sleep(100);
    await sleep(500);
    assert('在 will-navigate 里 close()：监听器跑到了', closedInside, true);
    assert('在 will-navigate 里 close()：销毁了，App 还在', fragileContents.isDestroyed(), true);
    fragile.removeFromSuperview();
    gate.removeFromSuperview();
    gated.close();

    // ----- loadFile: local web page files -----
    //
    // The bundle contains a set of web pages for acceptance (acceptance/ios/JS/assets/web/).
    // After loading, they write the results as a JSON string into the title. Also added to the UI
    // but hidden
    const local = new WebView();
    const localContents = local.webContents;
    local.isHidden = true;
    local.frame = new CGRect(0, 0, 200, 100);
    host.addSubview(local);
    /** @type {WebContentsWillNavigateEvent[]} */
    let localAsked = [];
    /** @type {WebContentsDidNavigateEvent[]} */
    let localNavigations = [];
    /** @type {number[]} */
    let localFailures = [];
    localContents.addEventListener('will-navigate', (e) => { localAsked.push(e); });
    localContents.addEventListener('did-navigate', (e) => { localNavigations.push(e); });
    localContents.addEventListener('did-fail-load', (e) => { localFailures.push(e.errorCode); });
    /** Wait for index.html to write the results into the title, then parse them
     * @returns {Promise<Record<string, any>>} */
    const localResult = async () => {
      for (let i = 0; i < 40 && localContents.getTitle()[0] !== '{'; i++) await sleep(100);
      try { return JSON.parse(localContents.getTitle()); } catch (err) { return {}; }
    };

    assert('loadFile 返回 Promise，兑现 undefined',
           await localContents.loadFile('JS/assets/web/index.html'), undefined);
    let found = await localResult();
    console.log('  实测：本地网页报上来的结果 ' + JSON.stringify(found));
    const localURL = localContents.getURL();
    assert('相对路径相对 App 包：地址是 file:// 开头', localURL.startsWith('file:///'), true);
    assert('地址落在包里那个文件上', localURL.endsWith('.app/JS/assets/web/index.html'), true);
    assert('本地网页的 httpResponseCode 是 -1',
           localNavigations.length > 0 && localNavigations[0].httpResponseCode, -1);
    assert('旁边的样式表生效了', found.css, '123px');
    assert('子目录里的普通脚本执行了', found.script, 'yes');
    assert('子目录里的图片加载出来了', found.sub > 0, true);
    assert('上一级目录的图片也加载出来了（包里的文件，整个包可读）', found.parent > 0, true);
    assert('localStorage 能用', typeof found.n, 'number');
    assert('本地网页的 origin 是 file://', found.origin, 'file://');
    // The three below are hard limits of local web pages, recorded as assertions: if the system
    // ever lifts them these turn red, and the docs have to change with them
    assert('限制：<script type="module"> 不执行', found.module, 'no');
    assert('限制：fetch 读不了本地文件', found.fetch, 'ERR');
    assert('限制：XMLHttpRequest 也读不了', found.xhr, 'ERR');
    assert('App 发起的 loadFile 不派发 will-navigate', localAsked.length, 0);

    // options: per Electron
    await localContents.loadFile('JS/assets/web/index.html',
                                 { query: { a: '1', b: 'x y' }, hash: 'top' });
    found = await localResult();
    assert('query 拼成地址里 ? 后面的部分', found.search, '?a=1&b=x+y');
    assert('hash 拼成 # 后面的部分', found.hash, '#top');
    await localContents.loadFile('JS/assets/web/index.html',
                                 { search: 'k=v', query: { ignored: '1' }, hash: '#h' });
    found = await localResult();
    assert('search 直接给字符串，和 query 都给时用 search', found.search, '?k=v');
    assert('hash 自己带了 # 也行', found.hash, '#h');
    const countBefore = found.n;

    // Another file: same origin, localStorage carries over
    await localContents.loadFile('JS/assets/web/other.html');
    for (let i = 0; i < 30 && !localContents.getTitle().startsWith('other'); i++) await sleep(100);
    assert('所有本地网页是同一个来源：另一个文件里的计数是接着的',
           localContents.getTitle(), 'other n=' + (countBefore + 1));

    // Errors
    localFailures = [];
    /** @type {any} */
    let missing = null;
    try { await localContents.loadFile('JS/assets/web/nope.html'); } catch (err) { missing = err; }
    assert('文件不存在：拒绝，NetworkError', missing && missing.name, 'NetworkError');
    assert('文件不存在：是 DOMException', missing instanceof DOMException, true);
    assert('文件不存在：cause.code 是 -1100', missing && missing.cause && missing.cause.code, -1100);
    assert('文件不存在：同时派发 did-fail-load', localFailures.join(','), '-1100');
    assert('路径是空串：拒绝，TypeError', await outcome(localContents.loadFile('')), 'TypeError');

    // loadURL with a file:// URL takes the same path
    await localContents.loadURL(localURL);
    found = await localResult();
    assert('loadURL 给 file:// 地址：一样加载得出来', found.css + ',' + found.script, '123px,yes');

    // Only the part after # changes: navigation within the same page, no reload. The system does
    // not report the start and finish of this navigation, which used to leave the Promise pending
    // until the next load superseded it. The document does not change, so there is no did-navigate
    // or did-finish-load; the system considers it "loading", so did-start-loading and
    // did-stop-loading still arrive
    /** @type {string[]} */
    const hashSeen = [];
    const onHashSeen = (/** @type {Event} */ e) => { hashSeen.push(e.type); };
    const hashTypes = /** @type {const} */ (
      ['did-start-loading', 'did-navigate', 'did-finish-load', 'did-fail-load', 'did-stop-loading']);
    for (const type of hashTypes) localContents.addEventListener(type, onHashSeen);
    /** Wait at most 3 seconds: 'ok' if it resolved, the error's name if it rejected, '超时' if
     * it did not finish @param {Promise<unknown>} p */
    const settledSoon = (p) => Promise.race([outcome(p), sleep(3000).then(() => '超时')]);
    await localContents.executeJavaScript('window.kept = 7; 0');
    assert('只改 #：loadURL 兑现', await settledSoon(localContents.loadURL(localURL + '#part')), 'ok');
    assert('只改 #：getURL() 带着新的 #', localContents.getURL(), localURL + '#part');
    assert('只改 #：网页没有重新加载', await localContents.executeJavaScript('window.kept'), 7);
    assert('只改 #：网页里的 location.hash 变了',
           await localContents.executeJavaScript('location.hash'), '#part');
    await sleep(200);
    assert('只改 #：没有 did-navigate、did-finish-load，did-start-loading、did-stop-loading 各来一次',
           hashSeen.join(','), 'did-start-loading,did-stop-loading');
    assert('只改 #：兑现之后 isLoading() 是 false', localContents.isLoading(), false);
    assert('再换一个 #：也兑现', await settledSoon(localContents.loadURL(localURL + '#other')), 'ok');
    assert('loadFile 只改 hash：也兑现',
           await settledSoon(localContents.loadFile('JS/assets/web/index.html', { hash: 'part' })), 'ok');
    assert('几次只改 # 之后，网页还是原来那一张', await localContents.executeJavaScript('window.kept'), 7);
    await sleep(200);
    assert('几次只改 #：每次都只有 did-start-loading、did-stop-loading',
           hashSeen.join(','), Array(3).fill('did-start-loading,did-stop-loading').join(','));
    for (const type of hashTypes) localContents.removeEventListener(type, onHashSeen);

    // Absolute path: a web page the app wrote into the documents directory itself
    const { fileSystem } = application;
    const packDir = fileSystem.documents + '/acceptance-web';
    await fileSystem.makeDirectory(packDir);
    await fileSystem.writeText(packDir + '/a.css', '#box { width: 77px; }');
    await fileSystem.writeText(packDir + '/page.html',
      '<!doctype html><title>-</title><link rel="stylesheet" href="a.css"><div id="box"></div>' +
      '<script>addEventListener("load", () => { document.title = "docs " + ' +
      'getComputedStyle(document.getElementById("box")).width; });</script>');
    await localContents.loadFile(packDir + '/page.html');
    for (let i = 0; i < 30 && !localContents.getTitle().startsWith('docs'); i++) await sleep(100);
    assert('绝对路径：文档目录里的网页加载得出来，旁边的样式表也生效',
           localContents.getTitle(), 'docs 77px');
    await fileSystem.remove(packDir);

    // Clicking a link in a local page to another local file: initiated by the page, so
    // will-navigate is dispatched as usual
    localAsked = [];
    await localContents.loadFile('JS/assets/web/index.html', { query: { go: '1' } });
    for (let i = 0; i < 40 && !localContents.getTitle().startsWith('other'); i++) await sleep(100);
    assert('本地网页里点链接：派发一次 will-navigate', localAsked.length, 1);
    assert('本地网页里点链接：地址是另一个本地文件',
           localAsked.length > 0 && localAsked[0].url.endsWith('/JS/assets/web/other.html'), true);
    assert('本地网页里点链接：跳过去了', localContents.getTitle().startsWith('other'), true);
    local.removeFromSuperview();
    localContents.close();

    // ----- Running scripts, preload scripts, messages between the page and the app -----
    //
    // The preload script is JS/assets/web/preload.js in the bundle. Also added to the UI but hidden
    const bridge = new WebView({ webPreferences: { preload: 'JS/assets/web/preload.js' } });
    const bridged = bridge.webContents;
    bridge.isHidden = true;
    bridge.frame = new CGRect(0, 0, 200, 100);
    host.addSubview(bridge);
    /** How a Promise ended: the value itself if it resolved, "name: message" if it rejected
     * @param {Promise<any>} promise */
    const settled = (promise) => promise.then(
      (value) => value, (err) => 'REJECTED ' + err.name + ': ' + err.message);
    /** @param {string} code */
    const run1 = (code) => settled(bridged.executeJavaScript(code));
    // The page: a script at the very top records "whether what the preload script exposes exists
    // when I run"; inside it an <iframe> checks whether the preload script got in there, and tries
    // to push messages into the channel directly
    const frameScript =
      "parent.frameApp = typeof window.app; " +
      "try { window.webkit.messageHandlers.nacreIPC.postMessage(JSON.stringify(" +
      "{ kind: 'send', channel: 'from-frame', args: [] })).catch(function () {}); " +
      "parent.frameChannel = 'reachable'; } catch (e) { parent.frameChannel = 'none'; }";
    /** @param {string} [head] */
    const bridgePage = (head = '') => 'data:text/html;charset=utf-8,' + encodeURIComponent(
      '<!doctype html>' + head + '<title>bridge</title>' +
      '<script>window.earlyApp = typeof window.app; ' +
      'window.earlyRenderer = typeof ipcRenderer;</script>' +
      '<body>hi<iframe srcdoc="&lt;script&gt;' + frameScript + '&lt;/script&gt;"></iframe>');

    // It can run even before any page has loaded (at that point it is a blank document)
    assert('executeJavaScript：还没加载时也能执行', await run1('1 + 1'), 2);
    await bridged.loadURL(bridgePage());
    await sleep(300);

    // Results: anything JSON can hold comes back
    assert('executeJavaScript：数', await run1('6 * 7'), 42);
    assert('executeJavaScript：字符串', await run1('"a" + "b"'), 'ab');
    assert('executeJavaScript：布尔', await run1('1 < 2'), true);
    assert('executeJavaScript：null', await run1('null'), null);
    assert('executeJavaScript：undefined', await run1('undefined'), undefined);
    assert('executeJavaScript：数组', JSON.stringify(await run1('[1, "a", null]')), '[1,"a",null]');
    assert('executeJavaScript：对象（undefined 的成员没有了）',
           JSON.stringify(await run1('({ a: 1, b: [2], u: undefined })')), '{"a":1,"b":[2]}');
    // Member order. The expression form preserves it; deliberately not in alphabetical order, so it
    // is not "the same by accident"
    assert('executeJavaScript：对象的成员顺序和网页里一样（表达式）',
           JSON.stringify(await run1('({ z: 1, a: 2, m: { y: 1, b: 2, x: 3 }, k: [{ q: 1, c: 2 }], e: 5 })')),
           '{"z":1,"a":2,"m":{"y":1,"b":2,"x":3},"k":[{"q":1,"c":2}],"e":5}');
    assert('executeJavaScript：对象里的函数成员没有了',
           JSON.stringify(await run1('({ a: 1, f: () => 1 })')), '{"a":1}');
    assert('executeJavaScript：Map 带回来是空对象', JSON.stringify(await run1('new Map([[1, 2]])')), '{}');
    assert('executeJavaScript：日期变成字符串', await run1('new Date(0)'), '1970-01-01T00:00:00.000Z');
    assert('executeJavaScript：NaN 变成 null', await run1('NaN'), null);
    assert('executeJavaScript：无穷大也变成 null', await run1('1 / 0'), null);
    console.log('  实测：数组里的 undefined 带回来是 ' + JSON.stringify(await run1('[1, undefined, 3]')));
    // Expression: a Promise is awaited
    assert('executeJavaScript：结果是 Promise 就等它', await run1('Promise.resolve(42)'), 42);
    assert('executeJavaScript：结尾带分号也算表达式', await run1('Promise.resolve(43);'), 43);
    assert('executeJavaScript：过一会儿才兑现的 Promise',
           await run1('new Promise((done) => setTimeout(() => done("later"), 200))'), 'later');
    assert('executeJavaScript：表达式里可以写 await', await run1('await Promise.resolve(5)'), 5);
    assert('executeJavaScript：结尾有行注释', await run1('1 + 2 // 注释'), 3);
    assert('executeJavaScript：被拒绝的 Promise，这边也拒绝',
           await run1('Promise.reject(new Error("no"))'), 'REJECTED Error: Error: no');
    // Multiple statements: take the last value
    assert('executeJavaScript：多条语句取最后的值', await run1('var a = 1; a + 1'), 2);
    // An object brought back from multiple statements: the values are right, but **member order is
    // not guaranteed** (measured changing on a real device), so sort before comparing
    const viaStatements = await run1('var o = { z: 1, a: 2, m: 3 }; o');
    assert('executeJavaScript：多条语句带回的对象，值是对的',
           JSON.stringify(Object.keys(viaStatements).sort().map((k) => [k, viaStatements[k]])),
           '[["a",2],["m",3],["z",1]]');
    console.log('  实测：多条语句带回的对象，成员顺序是 ' + Object.keys(viaStatements).join(','));
    assert('executeJavaScript：改了网页再返回值', await run1('document.title = "改过"; 5'), 5);
    assert('executeJavaScript：网页确实被改了', await titled('改过', bridged), '改过');
    assert('executeJavaScript：函数声明进了网页的全局',
           await run1('function declared() { return 9; }') === undefined &&
           await run1('declared()'), 9);
    // Errors
    assert('executeJavaScript：网页里抛了就拒绝，带着原文',
           await run1('throw new Error("boom")'), 'REJECTED Error: Error: boom');
    const syntaxFailure = await run1('this is not (javascript');
    assert('executeJavaScript：语法错也拒绝', String(syntaxFailure).startsWith('REJECTED Error: SyntaxError'), true);
    assert('executeJavaScript：结果是函数，带不回来',
           String(await run1('(function () {})')).startsWith('REJECTED TypeError: executeJavaScript'), true);
    assert('executeJavaScript：结果是 DOM 节点，带不回来',
           String(await run1('document.body')).startsWith('REJECTED TypeError: executeJavaScript'), true);
    assert('executeJavaScript：多条语句的结果是 Promise，不等，带不回来',
           String(await run1('var p = Promise.resolve(1); p')).startsWith('REJECTED TypeError: executeJavaScript'), true);

    // Preload script
    assert('预加载脚本暴露的对象在网页里', await run1('typeof window.app'), 'object');
    assert('预加载脚本暴露的值', await run1('window.app.version'), '1.0');
    assert('预加载脚本在网页自己的脚本之前执行', await run1('window.earlyApp'), 'object');
    assert('预加载脚本执行时还没有 <body>', await run1('window.preloadSawBody'), false);
    assert('ipcRenderer 不是网页里的全局', await run1('window.earlyRenderer + "," + typeof contextBridge'),
           'undefined,undefined');
    assert('预加载脚本不进 <iframe>', await run1('window.frameApp'), 'undefined');
    assert('已经有的名字不能再暴露（改不掉）',
           await run1('try { window.app = 1; } catch (e) {} typeof window.app'), 'object');

    // Page → app: one way
    /** @type {WebContentsIpcMessageEvent[]} */
    let messages = [];
    bridged.addEventListener('ipc-message', (e) => { messages.push(e); });
    await run1('window.app.say("hi")');
    for (let i = 0; i < 20 && messages.length === 0; i++) await sleep(50);
    assert('ipcRenderer.send：App 收到一次 ipc-message', messages.length, 1);
    assert('ipc-message 带着频道名', messages.length > 0 && messages[0].channel, 'say');
    assert('ipc-message 是 WebContentsIpcMessageEvent', messages[0] instanceof WebContentsIpcMessageEvent, true);
    assert('ipc-message 带着参数', messages.length > 0 && JSON.stringify(messages[0].args), '["hi",{"at":1}]');
    assert('ipc-message 的 target 是 webContents', messages.length > 0 && messages[0].target === bridged, true);
    assert('<iframe> 里够得着通道', await run1('window.frameChannel'), 'reachable');
    assert('但 <iframe> 里塞进来的消息不收',
           messages.some((m) => m.channel === 'from-frame'), false);
    assert('ipcRenderer.send 带了函数：网页里当场抛',
           await run1('try { window.app.sayFunction(); "没抛"; } catch (e) { e.name; }'), 'TypeError');

    // App → page
    bridged.send('to-page', 1, { x: [2] });
    bridged.send('only-once', 'a');
    bridged.send('only-once', 'b');
    bridged.send('nobody-listens', 0);
    await sleep(200);
    assert('contents.send：网页的 ipcRenderer.on 收到了，once 只收一次',
           await run1('JSON.stringify(window.received)'), '[[1,{"x":[2]}],["once","a"]]');
    assert('contents.send 带了函数：当场抛',
           thrown(() => bridged.send('to-page', () => 1)),
           'DataCloneError: send: argument 1: function cannot be sent; only null, strings, finite numbers, ' +
           'booleans, arrays and plain objects of those');
  // A Date throws on the spot instead of silently becoming a string as in JSON (all five entry
  // points share one check)
  assert('contents.send 带了 Date：当场抛',
         thrown(() => bridged.send('to-page', 1, new Date(0))),
         'DataCloneError: send: argument 2: only plain objects can be sent, got Date');
    // The listener that the preload script turned off received nothing (it is absent from the
    // result above); after removeAllListeners the whole channel receives nothing
    await run1('window.app.mute()');
    bridged.send('to-page', 9, 9);
    await sleep(200);
    assert('ipcRenderer.removeAllListeners 之后不再收到', await run1('window.received.length'), 2);

    // Request-response
    const ipc = bridged.ipc;
    assert('读两次 ipc 是同一个对象', bridged.ipc === ipc, true);
    let senderWasContents = false;
    ipc.handle('ask', async (event, question) => {
      senderWasContents = event.sender === bridged;
      if (question === 'boom') throw new Error('故意的');
      if (question === 'nothing') return undefined;
      await sleep(50);
      return { answer: question + '!', list: [1, 2] };
    });
    assert('ipcRenderer.invoke：拿到处理函数的返回值',
           JSON.stringify(await run1('window.app.ask("q")')), '{"answer":"q!","list":[1,2]}');
    assert('处理函数拿到的 event.sender 是这张网页', senderWasContents, true);
    assert('处理函数没有返回值：网页那边是 undefined',
           await run1('window.app.ask("nothing").then((v) => typeof v)'), 'undefined');
    assert('处理函数抛了：网页那边被拒绝，说明里带着原因',
           await run1('window.app.ask("boom").catch((e) => e.message)'),
           "Error invoking remote method 'ask': Error: 故意的");
    assert('没登记处理函数：网页那边被拒绝',
           await run1('window.app.askNobody().catch((e) => e.message)'),
           "Error invoking remote method 'nobody': Error: No handler registered for 'nobody'");
    assert('同一个频道登记两次：抛',
           thrown(() => ipc.handle('ask', () => 1)),
           "Error: Attempted to register a second handler for 'ask'");
    ipc.removeHandler('ask');
    assert('removeHandler 之后：又变成没登记',
           await run1('window.app.ask("q").catch((e) => e.message)'),
           "Error invoking remote method 'ask': Error: No handler registered for 'ask'");
    assert('处理函数不是函数：抛',
           thrown(() => ipc.handle('x', /** @type {any} */ (5))).split(':')[0], 'TypeError');

    // Switch to another page: the preload script runs again
    await bridged.loadURL(bridgePage());
    await sleep(200);
    assert('换了网页，预加载脚本又执行了一遍',
           await run1('window.app.version + "," + window.received.length'), '1.0,0');

    // A page with a content security policy that forbids all scripts: the three things on the app
    // side still work
    await bridged.loadURL(bridgePage(
      '<meta http-equiv="Content-Security-Policy" content="script-src \'none\'">'));
    await sleep(200);
    assert('禁止脚本的网页：网页自己的脚本没执行', await run1('typeof window.earlyApp'), 'undefined');
    assert('禁止脚本的网页：executeJavaScript 照常', await run1('1 + 1'), 2);
    assert('禁止脚本的网页：Promise 照常等', await run1('Promise.resolve(7)'), 7);
    assert('禁止脚本的网页：预加载脚本照常执行', await run1('window.app.version'), '1.0');
    messages = [];
    await run1('window.app.say("csp")');
    for (let i = 0; i < 20 && messages.length === 0; i++) await sleep(50);
    assert('禁止脚本的网页：消息照常', messages.length > 0 && JSON.stringify(messages[0].args), '["csp",{"at":1}]');

    // The preload script itself is broken
    const preDir = fileSystem.documents + '/acceptance-preload';
    await fileSystem.makeDirectory(preDir);
    await fileSystem.writeText(preDir + '/broken.js', 'this is not (javascript');
    await fileSystem.writeText(preDir + '/throws.js',
                               'window.beforeThrow = 1; throw new Error("预加载脚本故意抛的");');
    const brokenText = thrown(() => new WebView({ webPreferences: { preload: preDir + '/broken.js' } }));
    console.log('  实测：预加载脚本有语法错时 new WebView 抛的是 ' + brokenText.slice(0, 120));
    assert('预加载脚本有语法错：new WebView 当场抛 SyntaxError', brokenText.split(':')[0], 'SyntaxError');
    const missingText = thrown(() => new WebView({ webPreferences: { preload: 'JS/assets/web/no-such.js' } }));
    console.log('  实测：预加载脚本读不到时 new WebView 抛的是 ' + missingText.slice(0, 120));
    assert('预加载脚本读不到：new WebView 当场抛 TypeError', missingText.split(':')[0], 'TypeError');
    const faulty = new WebView({ webPreferences: { preload: preDir + '/throws.js' } });
    faulty.isHidden = true;
    faulty.frame = new CGRect(0, 0, 10, 10);
    host.addSubview(faulty);
    /** @type {WebContentsPreloadErrorEvent[]} */
    const preloadErrors = [];
    faulty.webContents.addEventListener('preload-error', (e) => { preloadErrors.push(e); });
    await faulty.webContents.loadURL(pageURL('预加载脚本会抛'));
    for (let i = 0; i < 20 && preloadErrors.length === 0; i++) await sleep(50);
    assert('预加载脚本执行时抛了：派发一次 preload-error', preloadErrors.length, 1);
    if (preloadErrors.length > 0) {
      assert('preload-error 带着路径', preloadErrors[0].preloadPath, preDir + '/throws.js');
      assert('preload-error 是 WebContentsPreloadErrorEvent',
             preloadErrors[0] instanceof WebContentsPreloadErrorEvent, true);
      assert('preload-error 带着错误', preloadErrors[0].error instanceof Error &&
             preloadErrors[0].error.message.includes('预加载脚本故意抛的'), true);
    }
    assert('抛之前的那几句执行了，网页照常加载',
           await settled(faulty.webContents.executeJavaScript('window.beforeThrow + document.title')),
           '1预加载脚本会抛');
    await fileSystem.remove(preDir);
    faulty.removeFromSuperview();
    faulty.webContents.close();

    // A page with no preload script configured: there is no channel
    assert('没配预加载脚本：网页里没有通道',
           await settled(contents.executeJavaScript(
             'typeof (window.webkit && window.webkit.messageHandlers && ' +
             'window.webkit.messageHandlers.nacreIPC)')), 'undefined');

    // Destroy
    bridge.removeFromSuperview();
    bridged.close();
    assert('销毁之后 executeJavaScript 拒绝',
           await settled(bridged.executeJavaScript('1')), 'REJECTED TypeError: Object has been destroyed');
    assert('销毁之后 send 抛', thrown(() => bridged.send('x')), 'TypeError: Object has been destroyed');

    // ----- Storage partitions: the same name shares, different names are isolated -----
    //
    // Pages load the same local file (all with a file:// origin) via executeJavaScript and
    // loadFile, so this can stay as a permanent case: write a key unique to this run into
    // localStorage in one page, and read it in the others
    const storageKey = 'acceptance-' + Date.now();
    /** @type {WebView[]} */
    const stores = [];
    /** Create a page that uses a given partition and load it
     * @param {string} [partition] */
    const storeIn = async (partition) => {
      const view = new WebView(partition === undefined ? undefined : { webPreferences: { partition } });
      stores.push(view);
      await view.webContents.loadFile('JS/assets/web/other.html');
      return view.webContents;
    };
    /** @param {WebContents} from */
    const readKey = (from) => settled(from.executeJavaScript(
      'localStorage.getItem(' + JSON.stringify(storageKey) + ')'));
    const persistA = await storeIn('persist:acceptance-a');
    await persistA.executeJavaScript('localStorage.setItem(' + JSON.stringify(storageKey) + ', "A")');
    assert('分区：写的那张自己读得到', await readKey(persistA), 'A');
    assert('分区：同名的另一张网页读得到', await readKey(await storeIn('persist:acceptance-a')), 'A');
    assert('分区：不同名的读不到', await readKey(await storeIn('persist:acceptance-b')), null);
    assert('分区：不写分区的（默认那一份）读不到', await readKey(await storeIn()), null);
    const memoryA = await storeIn('acceptance-mem');
    assert('分区：只在内存里的那一种也读不到落盘分区的', await readKey(memoryA), null);
    await memoryA.executeJavaScript('localStorage.setItem(' + JSON.stringify(storageKey) + ', "M")');
    assert('分区：内存分区，同名的另一张读得到', await readKey(await storeIn('acceptance-mem')), 'M');
    assert('分区：内存分区，不同名的读不到', await readKey(await storeIn('acceptance-mem-2')), null);
    assert('分区：落盘分区里的值没被内存分区的写入影响', await readKey(persistA), 'A');
    await persistA.executeJavaScript('localStorage.removeItem(' + JSON.stringify(storageKey) + ')');
    for (const view of stores) view.webContents.close();

    // ----- Session: cookies and clearing data -----
    //
    // Uses two dedicated partitions and does not touch the default one. All domains are nonexistent
    // (.test), so reading and writing cookies needs no network; the last small part needs the
    // network and reports unverified when it is unreachable
    const ses = session.fromPartition('persist:acceptance-cookies');
    const mem = session.fromPartition('acceptance-cookies-mem');
    assert('session.defaultSession 每次是同一个对象', session.defaultSession === session.defaultSession, true);
    assert("fromPartition('') 就是默认的那一份", session.fromPartition('') === session.defaultSession, true);
    assert("fromPartition('persist:') 也是", session.fromPartition('persist:') === session.defaultSession, true);
    assert('同一个分区名是同一个对象', session.fromPartition('persist:acceptance-cookies') === ses, true);
    assert('不同的分区是不同的对象', ses === mem, false);
    assert('没写分区的网页，session 是默认的那一份', contents.session === session.defaultSession, true);
    const inPartition = new WebView({ webPreferences: { partition: 'persist:acceptance-cookies' } });
    const partitioned = inPartition.webContents;
    assert('写了分区的网页，session 是那个分区的', partitioned.session === ses, true);
    assert('它是 Session', ses instanceof Session, true);
    assert('Session 不能自己建',
           // @ts-expect-error the constructor is private
           thrown(() => new Session()),
           'TypeError: Illegal constructor: Session is created by the runtime, not by new');
    assert('落盘的分区 isPersistent() 是 true', ses.isPersistent(), true);
    assert('只在内存里的分区是 false', mem.isPersistent(), false);
    const jar = ses.cookies;
    assert('读两次 cookies 是同一个对象', ses.cookies === jar, true);

    await ses.clearStorageData({ storages: ['cookies'] });
    await mem.clearStorageData({ storages: ['cookies'] });
    assert('清过 cookie 之后读出来是空的', (await jar.get()).length, 0);

    let cookieChanges = 0;
    const onCookieChange = () => { cookieChanges++; };
    jar.addEventListener('changed', onCookieChange);
    assert('cookies：不认识的事件名当自定义事件', customEventWorks(jar, 'change'), '收到一次');

    // ---- Write and read ----
    const expiry = Math.floor(Date.now() / 1000) + 3600;
    await jar.set({ url: 'https://a.example.test/', name: 'host', value: '1' });
    await jar.set({ url: 'https://a.example.test/', name: 'site', value: '2',
                    domain: 'example.test', expirationDate: expiry });
    await jar.set({ url: 'https://a.example.test/', name: 'deep', value: '3', path: '/x' });
    await jar.set({ url: 'https://a.example.test/', name: 'locked', value: '4',
                    secure: true, httpOnly: true, sameSite: 'strict', expirationDate: expiry });
    await jar.set({ url: 'https://other.test/', name: 'host', value: '5' });
    const allCookies = await jar.get();
    assert('写了五条，读出来五条', allCookies.length, 5);
    /** @param {Cookie[]} list */
    const cookieNames = (list) => list.map((c) => c.name + '@' + c.domain).sort().join(' ');
    /** @param {string} name @param {string} [domain] */
    const pick = (name, domain) => allCookies.find(
      (c) => c.name === name && (domain === undefined || c.domain === domain));
    const hostCookie = pick('host', 'a.example.test');
    const siteCookie = pick('site');
    const lockedCookie = pick('locked');
    if (hostCookie && siteCookie && lockedCookie) {
      assert('只给 url：属于那一个主机，hostOnly 是 true',
             hostCookie.domain + ',' + hostCookie.hostOnly, 'a.example.test,true');
      assert('没给过期时间：session 是 true，没有 expirationDate 这个字段',
             hostCookie.session + ',' + ('expirationDate' in hostCookie), 'true,false');
      assert('path、secure、httpOnly、sameSite 的默认值',
             [hostCookie.path, hostCookie.secure, hostCookie.httpOnly, hostCookie.sameSite].join(','),
             '/,false,false,no_restriction');
      assert('给了 domain：补上开头的点，hostOnly 是 false',
             siteCookie.domain + ',' + siteCookie.hostOnly, '.example.test,false');
      assert('给了过期时间：session 是 false，expirationDate 原样读回来',
             siteCookie.session + ',' + siteCookie.expirationDate, 'false,' + expiry);
      assert('secure、httpOnly、sameSite 写得进去',
             [lockedCookie.secure, lockedCookie.httpOnly, lockedCookie.sameSite].join(','),
             'true,true,strict');
      assert('字段的顺序是固定的', Object.keys(siteCookie).join(','),
             'name,value,domain,hostOnly,path,secure,httpOnly,session,expirationDate,sameSite');
    } else {
      console.log('  ✗ 写进去的 cookie 没读回来: ' + cookieNames(allCookies));
    }

    // ---- Filter ----
    assert('url 筛：这个地址的请求会带上的（路径不对的 deep 不在）',
           cookieNames(await jar.get({ url: 'https://a.example.test/' })),
           'host@a.example.test locked@a.example.test site@.example.test');
    assert('url 筛：路径在 /x 下面，deep 也带上',
           cookieNames(await jar.get({ url: 'https://a.example.test/x/y' })),
           'deep@a.example.test host@a.example.test locked@a.example.test site@.example.test');
    assert('url 筛：子域名拿得到带点的那条，拿不到只属于别的主机的',
           cookieNames(await jar.get({ url: 'https://b.example.test/' })), 'site@.example.test');
    assert('url 筛：http 的地址拿不到 secure 的',
           cookieNames(await jar.get({ url: 'http://a.example.test/' })),
           'host@a.example.test site@.example.test');
    assert('name 筛', cookieNames(await jar.get({ name: 'host' })),
           'host@a.example.test host@other.test');
    assert('domain 筛：这个域名和它的子域名',
           cookieNames(await jar.get({ domain: 'example.test' })),
           'deep@a.example.test host@a.example.test locked@a.example.test site@.example.test');
    assert('path 筛：路径一模一样的', cookieNames(await jar.get({ path: '/x' })), 'deep@a.example.test');
    assert('secure 筛', cookieNames(await jar.get({ secure: true })), 'locked@a.example.test');
    assert('session 筛：false 是有过期时间的',
           cookieNames(await jar.get({ session: false })), 'locked@a.example.test site@.example.test');
    assert('httpOnly 筛', cookieNames(await jar.get({ httpOnly: true })), 'locked@a.example.test');
    assert('几个条件一起',
           cookieNames(await jar.get({ url: 'https://a.example.test/', name: 'host' })),
           'host@a.example.test');
    assert('条件是 undefined 视为没给',
           (await jar.get({ url: undefined, name: undefined })).length, 5);

    // ---- Overwrite, delete ----
    await jar.set({ url: 'https://a.example.test/', name: 'host', value: '改过' });
    const afterOverwrite = await jar.get({ url: 'https://a.example.test/', name: 'host' });
    assert('同名同域同路径再写一次：盖掉，不多一条',
           (await jar.get()).length + ',' + (afterOverwrite[0] && afterOverwrite[0].value), '5,改过');
    await jar.remove('https://a.example.test/', 'host');
    assert('remove：这个地址下的那条没了，别的域名同名的还在',
           cookieNames(await jar.get({ name: 'host' })), 'host@other.test');
    assert('remove 一条不存在的：不报错',
           await settled(jar.remove('https://a.example.test/', 'no-such')), undefined);

    // ---- Bad arguments: returns a rejected Promise ----
    assert('set 没给 url', await settled(jar.set(/** @type {any} */ ({ name: 'x' }))),
           'REJECTED TypeError: cookies.set: the url is invalid');
    assert('set 的 url 不是 http(s)', await settled(jar.set({ url: 'ftp://a.example.test/', name: 'x' })),
           'REJECTED TypeError: cookies.set: the url must be http or https');
    assert('set 传了 null', String(await settled(jar.set(/** @type {any} */ (null)))).startsWith('REJECTED TypeError'), true);
    assert('sameSite 写错：列出能用的',
           await settled(jar.set({ url: 'https://a.example.test/', name: 'x', sameSite: /** @type {any} */ ('none') })),
           'REJECTED TypeError: sameSite has no value "none"; expected one of: unspecified / no_restriction / lax / strict');
    assert('expirationDate 不是数',
           String(await settled(jar.set({ url: 'https://a.example.test/', name: 'x', expirationDate: /** @type {any} */ ('abc') }))).startsWith('REJECTED TypeError: expirationDate must be a finite number'), true);
    assert('get 的 url 不合法', await settled(jar.get({ url: 'nonsense' })),
           'REJECTED TypeError: cookies.get: the url is invalid');
    assert('出错的那几次没有写进去东西', (await jar.get()).length, 4);

    // ---- Change notification ----
    for (let i = 0; i < 40 && cookieChanges === 0; i++) await sleep(50);
    console.log('  实测：上面那些写和删，一共收到 ' + cookieChanges + ' 次 changed');
    assert('cookie 变了会派发 changed', cookieChanges > 0, true);
    jar.removeEventListener('changed', onCookieChange);
    await sleep(300);
    const changesBefore = cookieChanges;
    await jar.set({ url: 'https://a.example.test/', name: 'quiet', value: '1' });
    await sleep(500);
    assert('摘掉监听器之后不再收到', cookieChanges, changesBefore);
    await jar.remove('https://a.example.test/', 'quiet');

    // ---- Partitions do not see each other ----
    assert('内存分区里没有这些', (await mem.cookies.get()).length, 0);
    assert('默认的那一份里也没有',
           (await session.defaultSession.cookies.get({ domain: 'example.test' })).length, 0);
    await mem.cookies.set({ url: 'https://a.example.test/', name: 'inmem', value: '1' });
    assert('内存分区自己能写能读', cookieNames(await mem.cookies.get()), 'inmem@a.example.test');
    assert('内存分区写的，落盘分区里没有', (await jar.get({ name: 'inmem' })).length, 0);

    // ---- Clearing data ----
    await partitioned.loadFile('JS/assets/web/other.html');
    await partitioned.executeJavaScript('localStorage.setItem("acceptance-clear", "1")');
    // Clear only this site's cookies. The domain rule: those for this host, and those that cover it
    await ses.clearStorageData({ origin: 'https://a.example.test', storages: ['cookies'] });
    console.log('  实测：按 origin 清掉 a.example.test 的 cookie 之后还剩 ' + cookieNames(await jar.get()));
    assert('按 origin 清：别的站点的 cookie 还在',
           (await jar.get({ name: 'host', domain: 'other.test' })).length, 1);
    assert('按 origin 清：这个主机自己的 cookie 没了',
           (await jar.get({ domain: 'a.example.test' })).length, 0);
    await ses.clearStorageData({ storages: ['cookies'] });
    assert('只清 cookie：cookie 全没了', (await jar.get()).length, 0);
    assert('只清 cookie：localStorage 还在',
           await settled(partitioned.executeJavaScript('localStorage.getItem("acceptance-clear")')), '1');
    assert("写了 'shadercache'（iOS 上没有对应的东西）：不报错",
           await settled(ses.clearStorageData({ storages: ['shadercache'] })), undefined);
    assert('storages 里的名字写错：列出能用的',
           String(await settled(ses.clearStorageData({ storages: [/** @type {any} */ ('bogus')] }))).includes('expected one of'), true);
    assert('storages 不是数组',
           String(await settled(ses.clearStorageData({ storages: /** @type {any} */ ('cookies') }))).startsWith('REJECTED TypeError: clearStorageData: storages must be an array'), true);
    assert('origin 不合法',
           await settled(ses.clearStorageData({ origin: 'nonsense' })),
           'REJECTED TypeError: clearStorageData: the origin is invalid');
    await ses.clearStorageData();
    assert('全清：已经打开的网页里 localStorage 当场变空',
           await settled(partitioned.executeJavaScript('localStorage.getItem("acceptance-clear")')), null);
    await mem.clearStorageData();

    // ---- The web page really uses these cookies (needs the network) ----
    await jar.set({ url: 'https://httpbin.org/', name: 'fromapp', value: 'yes' });
    await jar.set({ url: 'https://httpbin.org/', name: 'secret', value: 'hidden', httpOnly: true });
    if (await outcome(partitioned.loadURL('https://httpbin.org/cookies')) === 'ok') {
      const sent = String(await settled(partitioned.executeJavaScript('document.body.innerText')));
      assert('网页的请求带上了 App 写的 cookie',
             sent.includes('"fromapp": "yes"') && sent.includes('"secret": "hidden"'), true);
      assert('网页的 document.cookie 看得到普通的，看不到 httpOnly 的',
             await settled(partitioned.executeJavaScript('document.cookie')), 'fromapp=yes');
      await jar.set({ url: 'https://httpbin.org/', name: 'live', value: '1' });
      // Cookies have to pass through the web page's process first, so reading right after writing
      // bets on timing (failed two of three times on a real device): wait at most 3 seconds
      let seenLive = false;
      for (let i = 0; i < 30 && !seenLive; i++) {
        seenLive = String(await settled(partitioned.executeJavaScript('document.cookie'))).includes('live=1');
        if (!seenLive) await sleep(100);
      }
      assert('网页开着的时候写的：不用刷新就看得到', seenLive, true);
      await partitioned.executeJavaScript('document.cookie = "frompage=1; max-age=600; path=/"; 1');
      await sleep(300);
      assert('网页自己写的，App 这边读得到', (await jar.get({ name: 'frompage' })).length, 1);
      if (await outcome(partitioned.loadURL('https://httpbin.org/cookies/set?fromserver=1')) === 'ok') {
        assert('服务器写的，App 这边读得到', (await jar.get({ name: 'fromserver' })).length, 1);
      }
      await partitioned.executeJavaScript('localStorage.setItem("acceptance-site", "1")');
      await ses.clearStorageData({ origin: 'https://httpbin.org', storages: ['localstorage'] });
      assert('按 origin 只清 localStorage：那个站点的没了',
             await settled(partitioned.executeJavaScript('localStorage.getItem("acceptance-site")')), null);
      assert('按 origin 只清 localStorage：cookie 还在', (await jar.get({ name: 'fromapp' })).length, 1);
    } else {
      console.log('  ! httpbin.org 连不上，「网页用上了这些 cookie」那几条未验证');
    }
    await ses.clearStorageData();
    partitioned.close();

    // ----- What the page can sense: size, dark / light, visibility, safe area -----
    //
    // A page that writes all of these into its title: width | dark / light | safe area top | safe
    // area bottom | resize count | visibilitychange log
    const senseURL = 'data:text/html;charset=utf-8,' + encodeURIComponent(
      '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1,' +
      'viewport-fit=cover"><title>-</title>' +
      '<div id="p" style="position:fixed;top:0;width:1px;height:env(safe-area-inset-top)"></div>' +
      '<div id="q" style="position:fixed;bottom:0;width:1px;height:env(safe-area-inset-bottom)"></div>' +
      '<script>const dark = matchMedia("(prefers-color-scheme: dark)"); let resizes = 0; const vis = [];' +
      'const show = () => { document.title = [innerWidth, dark.matches ? "dark" : "light", ' +
      'p.offsetHeight, q.offsetHeight, resizes, vis.join(">")].join("|"); };' +
      'addEventListener("resize", () => { resizes++; show(); });' +
      'dark.addEventListener("change", show);' +
      'document.addEventListener("visibilitychange", () => { vis.push(document.visibilityState); show(); });' +
      'show();</script>');
    const sensor = new WebView();
    const sensed = sensor.webContents;
    sensor.isHidden = true;    // Does not cover the UI. To the page a hidden view is still "visible"
    sensor.frame = new CGRect(16, 0, 200, 100);
    host.addSubview(sensor);
    await sensed.loadURL(senseURL);
    /** Wait until the title meets the condition, and return the six parts
     * @param {(parts: string[]) => boolean} ready */
    const sense = async (ready) => {
      for (let i = 0; i < 30 && !ready(sensed.getTitle().split('|')); i++) await sleep(100);
      return sensed.getTitle().split('|');
    };
    let parts = await sense((p) => p.length === 6);
    // parts are split from the page title by |, so they are all strings; convert to numbers before
    // comparing with numbers
    assert('网页的 innerWidth 等于视图的宽（pt）', Number(parts[0]), 200);
    assert('在安全区里面的网页，env(safe-area-inset-top) 是 0', Number(parts[2]), 0);
    const systemStyle = sensor.traitCollection.userInterfaceStyle;
    assert('网页的 prefers-color-scheme 跟视图的外观一致', parts[1], systemStyle);

    sensor.frame = new CGRect(16, 0, 300, 100);
    parts = await sense((p) => p[0] === '300');
    assert('改视图的宽：网页的 innerWidth 跟着变', Number(parts[0]), 300);
    assert('改视图的宽：网页收到 resize', Number(parts[4]) >= 1, true);

    const flippedStyle = systemStyle === 'dark' ? 'light' : 'dark';
    sensor.overrideUserInterfaceStyle = flippedStyle;
    parts = await sense((p) => p[1] === flippedStyle);
    assert('强制视图换外观：网页的 prefers-color-scheme 跟着变', parts[1], flippedStyle);
    sensor.overrideUserInterfaceStyle = 'unspecified';
    parts = await sense((p) => p[1] === systemStyle);

    sensor.isHidden = false;
    await sleep(300);
    sensor.isHidden = true;
    await sleep(300);
    assert('改 isHidden：网页收不到 visibilitychange', sensed.getTitle().split('|')[5], '');
    sensor.removeFromSuperview();
    parts = await sense((p) => p[5] === 'hidden');
    assert('从界面上拿掉：网页收到 visibilitychange，变成 hidden', parts[5], 'hidden');
    host.addSubview(sensor);
    parts = await sense((p) => p[5] === 'hidden>visible');
    assert('加回界面：网页收到 visibilitychange，变回 visible', parts[5], 'hidden>visible');

    // When it fills the whole window (extending under the notch and the home indicator), the page
    // can read the safe area values
    ctx.win.addSubview(sensor);
    sensor.frame = ctx.win.bounds;
    const insets = ctx.win.safeAreaInsets;
    parts = await sense((p) => Number(p[2]) > 0);
    console.log('  实测：铺满窗口的网页 env(safe-area-inset-top) = ' + parts[2] +
                'px，bottom = ' + parts[3] + 'px；窗口的安全区 top = ' + insets.top +
                ' pt，bottom = ' + insets.bottom + ' pt');
    assert('铺满窗口：env(safe-area-inset-top) 等于窗口安全区的 top', Number(parts[2]), insets.top);
    assert('铺满窗口：env(safe-area-inset-bottom) 等于窗口安全区的 bottom', Number(parts[3]), insets.bottom);
    sensor.removeFromSuperview();
    sensed.close();

    // ----- Pages not in the UI: preloading -----
    //
    // Two pages each write a counter and visibilityState into their title every 100 ms. One is not
    // added to the UI, the other is added but hidden. The system only slows down the first: whether
    // a page is "visible" depends on whether it is in a window, not on isHidden
    const ticker = pageURL('0',
      '<script>let n = 0; setInterval(() => { ' +
      'document.title = (++n) + "/" + document.visibilityState; }, 100);</script>');
    const detached = new WebView();
    const hidden = new WebView();
    hidden.isHidden = true;
    hidden.frame = new CGRect(0, 0, 10, 10);
    host.addSubview(hidden);
    await Promise.all([detached.webContents.loadURL(ticker), hidden.webContents.loadURL(ticker)]);
    assert('没加进界面的网页也加载得完', detached.webContents.getURL(), ticker);
    await sleep(3000);
    const [detachedTicks, detachedState] = detached.webContents.getTitle().split('/');
    const [hiddenTicks, hiddenState] = hidden.webContents.getTitle().split('/');
    console.log('  实测：跑 3 秒，100 毫秒的定时器：不在界面里 ' + detachedTicks + ' 次（' +
                detachedState + '），在界面里但隐藏 ' + hiddenTicks + ' 次（' + hiddenState + '）');
    assert('不在界面里的网页 visibilityState 是 hidden', detachedState, 'hidden');
    assert('不在界面里的网页，定时器被放慢了（3 秒不到 15 次）', Number(detachedTicks) < 15, true);
    assert('在界面里但隐藏的网页 visibilityState 是 visible', hiddenState, 'visible');
    assert('在界面里但隐藏的网页，定时器照常（3 秒至少 20 次）', Number(hiddenTicks) >= 20, true);
    hidden.removeFromSuperview();

    // ----- Destroy -----
    const doomed = hidden;
    const doomedContents = doomed.webContents;
    let destroyedEvents = 0;
    doomedContents.addEventListener('destroyed', () => { destroyedEvents++; });
    const cut = doomedContents.loadURL(urlA);
    doomedContents.close();
    assert('close() 之后 isDestroyed() 是 true', doomedContents.isDestroyed(), true);
    assert('close() 时还在加载的那次：拒绝，AbortError', await outcome(cut), 'AbortError');
    await sleep(100);
    assert('收到一次 destroyed', destroyedEvents, 1);
    assert('销毁之后调别的方法抛',
           thrown(() => doomedContents.getURL()), 'TypeError: Object has been destroyed');
    assert('销毁之后后退前进也抛',
           thrown(() => doomedContents.navigationHistory.canGoBack()),
           'TypeError: Object has been destroyed');
    assert('销毁之后 loadURL 拒绝，TypeError',
           await outcome(doomedContents.loadURL(urlA)), 'TypeError');
    assert('再 close() 一次是空操作', thrown(() => doomedContents.close()), '没抛');
    await sleep(100);
    assert('destroyed 不会来第二次', destroyedEvents, 1);
    assert('WebView 本身还是一个能用的视图',
           thrown(() => { doomed.frame = new CGRect(0, 0, 10, 10); doomed.alpha = 0.5; }), '没抛');
    assert('里面已经空了', doomed.subviews.length, 0);
    detached.webContents.close();

    // ----- The page on screen goes back to the first page, left for real touches -----
    await outcome(contents.loadURL(pageURL('WebView',
      '<p>这是屏幕上的一张网页，可以滚动、选字。</p>' +
      '<p><a href="https://example.com/">点这个链接去 example.com</a></p>' +
      '<p style="height:400px;background:linear-gradient(#e8f0ff,#fff)">往下滚</p>')));
    live = true;
    // From here on the page on screen has will-navigate attached: log it, and intercept when the
    // switch is on
    contents.addEventListener('will-navigate', (e) => {
      if (blocking) e.preventDefault();
      console.log('  · will-navigate ' + e.url.slice(0, 60) + '（' + e.navigationType + '）' +
                  (blocking ? '，拦住了' : ''));
    });
    console.log('  ✓ 屏幕上有一张网页、四个按钮和一个开关：点链接或按钮会打出加载事件，开关开着时点链接不会跳');
    console.log('--- WebView：以上断言跑完 ---');
  };
  // The asynchronous part of this step is long (it waits for several loads) and keeps running into
  // the middle of later steps. Hand over "done": steps that cover the whole screen (full-screen
  // modal pages) must wait for it; once the page is covered it stops updating, and the assertions
  // that change the width or wait for a load failure would not pass (this was hit in practice)
  return run().catch((err) => {
    console.log('  ✗ WebView 这一步中途抛了: ' + (err && err.stack || err));
    console.log('--- WebView：以上断言跑完 ---');
  });
}
