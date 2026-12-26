// Native WKWebView createwebview (WKUIDelegate webView:createWebViewWithConfiguration:...) tests.

/** @param {import("../main.js").StepContext} ctx */
export async function stepWebNewWindow(ctx) {
  const { assert } = ctx;
  console.log('--- WKWebView：createwebview 事件 ---');

  assert('WKNavigationActionEvent 存在', typeof WKNavigationActionEvent, 'function');
  const constructed = new WKNavigationActionEvent('createwebview', {
    url: 'https://example.com/custom',
    isMainFrame: true,
    navigationType: 'linkActivated',
  });
  assert('WKNavigationActionEvent 是 Event', constructed instanceof Event, true);
  assert('WKNavigationActionEvent.url', constructed.url, 'https://example.com/custom');
  assert('WKNavigationActionEvent.isMainFrame', constructed.isMainFrame, true);
  assert('WKNavigationActionEvent.navigationType', constructed.navigationType, 'linkActivated');

  const host = ctx.section('WKWebView：createwebview', 40);
  const web = new WKWebView();
  web.frame = new CGRect(0, 0, 120, 40);
  web.isHidden = true;
  host.addSubview(web);

  const startUrl = 'data:text/html;charset=utf-8,' + encodeURIComponent(
    '<!doctype html><title>opener</title>' +
    '<a id="lnk" target="_blank" href="https://example.com/from-link">open</a>',
  );
  await new Promise((resolve) => {
    const done = () => { web.removeEventListener('finish', done); resolve(undefined); };
    web.addEventListener('finish', done);
    web.loadRequest(startUrl);
  });

  /** @type {WKNavigationActionEvent[]} */
  const events = [];
  /** @param {WKNavigationActionEvent} e */
  const onCreate = (e) => { events.push(e); };
  web.addEventListener('createwebview', onCreate);

  await web.evaluateJavaScript("window.open('https://example.com/from-js', 'childTab'); void 0;");
  await new Promise((r) => setTimeout(r, 150));
  assert('window.open：收到一次 createwebview', events.length, 1);
  if (events.length >= 1) {
    const e = events[0];
    assert('createwebview：是 WKNavigationActionEvent', e instanceof WKNavigationActionEvent, true);
    assert('createwebview：不可取消', e.cancelable, false);
    assert('createwebview：拿到 url', e.url, 'https://example.com/from-js');
    assert('createwebview：来自主文档 isMainFrame = true', e.isMainFrame, true);
    assert('createwebview：navigationType 是字符串', typeof e.navigationType, 'string');
  }
  assert('window.open：当前网页没跳转走', web.URL, startUrl);

  web.removeEventListener('createwebview', onCreate);
  await web.evaluateJavaScript("window.open('https://example.com/after-remove', '_blank'); void 0;");
  await new Promise((r) => setTimeout(r, 100));
  assert('摘掉监听器后不再收到 createwebview', events.length, 1);

  web.removeFromSuperview();
}
