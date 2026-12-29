/// <reference types="@nacrejs/types" />
// Web pages on iOS: pure-native WKWebView, WKUserScript, WKUserContentController,
// WKHTTPCookieStore, beforenavigate, and evaluateJavaScript.

// Loaded via loadHTMLString with SITE as baseURL so the page and cookies share https://example.com.
const ORIGIN = 'https://example.com';
const SITE = ORIGIN + '/';
const fs = application.fileSystem;

application.addEventListener('sceneconnect', (e) => {
  const { row, log, mountWebView } = layoutPage(e.scene);

  // 1. Configure WKUserContentController with a startup script and message handler
  const ucc = new WKUserContentController();
  const bridgeScript = new WKUserScript(
    'window.nacreApp = { post: (payload) => window.webkit.messageHandlers.app.postMessage(payload) };',
    { injectionTime: 'atDocumentStart', forMainFrameOnly: true }
  );
  ucc.addUserScript(bridgeScript);
  ucc.addScriptMessageHandler('app');

  const cfg = new WKWebViewConfiguration();
  cfg.userContentController = ucc;
  cfg.websiteDataStore = WKWebsiteDataStore.nonPersistentDataStore();
  const dataStore = cfg.websiteDataStore;
  const cookies = dataStore.httpCookieStore;

  const web = new WKWebView(cfg);

  // 2. Page -> App (WKScriptMessageHandler) & App -> Page (evaluateJavaScript)
  ucc.addEventListener('scriptmessage', (ev) => {
    if (ev.webView !== web || !(web.URL || '').startsWith(SITE)) return;
    const body = ev.body;
    if (body !== null && typeof body === 'object' && /** @type {Record<string, unknown>} */ (body).action === 'device-info') {
      log('the page asked which device this is');
      const device = UIDevice.currentDevice;
      const info = { model: device.model, system: device.systemName + ' ' + device.systemVersion };
      web.evaluateJavaScript(`window.onDeviceInfo?.(${JSON.stringify(info)})`)
        .catch((error) => log('evaluateJavaScript failed: ' + error));
      return;
    }
    log(`message (${ev.name}): ${JSON.stringify(body)}`);
  });

  // 3. Block untrusted navigations synchronously
  web.addEventListener('beforenavigate', (ev) => {
    if (ev.url.includes('blocked.invalid')) {
      ev.preventDefault();
      log('blocked navigation to ' + ev.url);
    }
  });

  let readyLogged = false;
  web.addEventListener('finish', () => {
    if (!readyLogged) {
      readyLogged = true;
      console.log('web example ready');
    }
  });

  // 4. App -> Page: evaluateJavaScript
  let notes = 0;
  row([['Send to page', async () => {
    notes += 1;
    const text = 'Note #' + notes + ' from native code';
    await web.evaluateJavaScript(`window.onNativeNote?.(${JSON.stringify(text)})`);
    log('sent note #' + notes);
  }]]);

  // 5. Session cookies shared between native code and the page
  let sets = 0;
  row([
    ['Set cookie', async () => {
      sets += 1;
      await cookies.setCookie(new NSHTTPCookie({
        name: 'from_app',
        value: String(sets),
        domain: 'example.com',
        path: '/',
        secure: true,
      }));
      log('set from_app=' + sets);
      await web.evaluateJavaScript('window.onCookiesChanged?.()');
    }],
    ['List', async () => {
      const list = await cookies.getAllCookies();
      log(list.length === 0 ? 'no cookies' : list.map((c) => c.name + '=' + c.value).join('; '));
    }],
    ['Clear', async () => {
      const list = await cookies.getAllCookies();
      for (const c of list) await cookies.deleteCookie(c);
      await dataStore.removeDataOfTypes(WKWebsiteDataStore.allWebsiteDataTypes(), { modifiedSince: new Date(0) });
      log('cleared the cookies of ' + ORIGIN);
      await web.evaluateJavaScript('window.onCookiesChanged?.()');
    }],
  ]);

  // 6. Attach the WKWebView below the controls and load assets/web/index.html
  mountWebView(web);
  fs.readText(fs.assets + '/web/index.html')
    .then((html) => web.loadHTMLString(html, { baseURL: SITE }))
    .catch((error) => log('could not load the page: ' + error));
});

// ---- Page layout ----
/** @param {UIWindowScene} scene */
function layoutPage(scene) {
  const win = new UIWindow(scene);
  const page = new UIViewController();
  page.view.backgroundColor = UIColor.systemBackgroundColor;
  win.rootViewController = page;
  win.makeKeyAndVisible();

  const column = new UIStackView();
  column.axis = 'vertical';
  column.spacing = 10;
  column.translatesAutoresizingMaskIntoConstraints = false;
  page.view.addSubview(column);

  const title = new UILabel();
  title.text = 'Web page';
  title.font = UIFont.systemFontOfSize(28, { weight: 'bold' });
  column.addArrangedSubview(title);

  const logView = new UITextView();
  logView.isEditable = false;
  logView.font = UIFont.monospacedSystemFontOfSize(12);
  logView.textColor = UIColor.secondaryLabelColor;
  logView.backgroundColor = UIColor.secondarySystemBackgroundColor;
  logView.layer.cornerRadius = 10;
  logView.heightAnchor.constraintEqualToConstant(80).isActive = true;
  /** @type {string[]} */
  const lines = [];
  /** @param {string} text */
  const log = (text) => {
    lines.unshift(text);
    logView.text = lines.slice(0, 4).join('\n');
    console.log(text);
  };

  /** @param {[string, () => unknown][]} items */
  const row = (items) => {
    const bar = new UIStackView();
    bar.spacing = 8;
    bar.distribution = 'fillEqually';
    for (const [text, onClick] of items) {
      const button = UIButton.buttonWithType('system');
      button.setTitle(text, { forState: ['normal'] });
      button.backgroundColor = UIColor.tertiarySystemFillColor;
      button.layer.cornerRadius = 10;
      button.heightAnchor.constraintEqualToConstant(40).isActive = true;
      button.addEventListener('click', () => {
        Promise.resolve(onClick()).catch((error) => log('failed: ' + error));
      });
      bar.addArrangedSubview(button);
    }
    column.addArrangedSubview(bar);
  };

  /** @param {WKWebView} web */
  const mountWebView = (web) => {
    column.addArrangedSubview(logView);
    web.translatesAutoresizingMaskIntoConstraints = false;
    page.view.addSubview(web);
    const safe = page.view.safeAreaLayoutGuide;
    NSLayoutConstraint.activateConstraints([
      column.topAnchor.constraintEqualToAnchor(safe.topAnchor, { constant: 8 }),
      column.leadingAnchor.constraintEqualToAnchor(safe.leadingAnchor, { constant: 16 }),
      column.trailingAnchor.constraintEqualToAnchor(safe.trailingAnchor, { constant: -16 }),
      web.topAnchor.constraintEqualToAnchor(column.bottomAnchor, { constant: 12 }),
      web.leadingAnchor.constraintEqualToAnchor(safe.leadingAnchor),
      web.trailingAnchor.constraintEqualToAnchor(safe.trailingAnchor),
      web.bottomAnchor.constraintEqualToAnchor(safe.bottomAnchor),
    ]);
  };
  return { row, log, mountWebView };
}
