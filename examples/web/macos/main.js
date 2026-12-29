/// <reference types="@nacrejs/types/macos" />
// WebView on macOS: pure native WKWebView, WKUserScript, WKUserContentController, WKHTTPCookieStore,
// and synchronous navigation cancellation via beforenavigate.

application.terminatesAfterLastWindowClosed = true;

const SITE = 'https://example.com/';

application.addEventListener('applicationdidfinishlaunching', async () => {
  const win = new NSWindow(
    new CGRect(0, 0, 720, 520),
    { styleMask: ['titled', 'closable', 'miniaturizable', 'resizable'], backing: 'buffered', defer: false }
  );
  win.title = 'WKWebView Example';
  const root = /** @type {NSView} */ (win.contentView);

  // 1. Configure WKUserContentController with a preload script + message handler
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
  const cookies = cfg.websiteDataStore.httpCookieStore;

  const status = new NSTextField();
  status.isEditable = false;
  status.isBordered = false;
  status.drawsBackground = false;
  status.textColor = NSColor.secondaryLabelColor;
  status.stringValue = 'Ready.';

  ucc.addEventListener('scriptmessage', (e) => {
    status.stringValue = `Message from web (${e.name}): ${JSON.stringify(e.body)}`;
  });

  const webView = new WKWebView(cfg);
  webView.allowsMagnification = true;

  // Block untrusted navigations synchronously
  webView.addEventListener('beforenavigate', (e) => {
    if (e.url.includes('blocked.invalid')) {
      e.preventDefault();
      status.stringValue = 'Blocked navigation to ' + e.url;
    }
  });

  let readyLogged = false;
  webView.addEventListener('finish', () => {
    if (!readyLogged) {
      readyLogged = true;
      console.log('web example ready');
    }
  });

  // 2. Native toolbar buttons calling into JS and WKHTTPCookieStore
  let notes = 0;
  const sendBtn = new NSButton();
  sendBtn.title = 'Send Note to Page';
  sendBtn.bezelStyle = 'push';
  sendBtn.addEventListener('action', async () => {
    notes += 1;
    await webView.evaluateJavaScript(`window.onNativeNote(${JSON.stringify('Note #' + notes + ' from AppKit')})`);
    status.stringValue = 'Sent note #' + notes + ' via evaluateJavaScript';
  });

  const cookieBtn = new NSButton();
  cookieBtn.title = 'Set Cookie';
  cookieBtn.bezelStyle = 'push';
  cookieBtn.addEventListener('action', async () => {
    await cookies.setCookie(new NSHTTPCookie({
      name: 'from_macos_app',
      value: String(Date.now() % 10000),
      domain: 'example.com',
      path: '/',
      secure: true,
    }));
    status.stringValue = 'Set cookie on example.com; click "Read document.cookie" in page';
  });

  const toolbar = new NSStackView();
  toolbar.translatesAutoresizingMaskIntoConstraints = false;
  toolbar.orientation = 'horizontal';
  toolbar.spacing = 10;
  toolbar.edgeInsets = new NSEdgeInsets(12, 16, 12, 16);
  toolbar.addArrangedSubview(sendBtn);
  toolbar.addArrangedSubview(cookieBtn);
  toolbar.addArrangedSubview(status);

  webView.translatesAutoresizingMaskIntoConstraints = false;
  root.addSubview(toolbar);
  root.addSubview(webView);

  NSLayoutConstraint.activateConstraints([
    toolbar.topAnchor.constraintEqualToAnchor(root.topAnchor),
    toolbar.leadingAnchor.constraintEqualToAnchor(root.leadingAnchor),
    toolbar.trailingAnchor.constraintEqualToAnchor(root.trailingAnchor),
    webView.topAnchor.constraintEqualToAnchor(toolbar.bottomAnchor),
    webView.leadingAnchor.constraintEqualToAnchor(root.leadingAnchor),
    webView.trailingAnchor.constraintEqualToAnchor(root.trailingAnchor),
    webView.bottomAnchor.constraintEqualToAnchor(root.bottomAnchor),
  ]);

  win.center();
  win.makeKeyAndOrderFront(null);

  const html = await application.fileSystem.readText(application.fileSystem.assets + '/web/index.html');
  webView.loadHTMLString(html, { baseURL: SITE });
});
