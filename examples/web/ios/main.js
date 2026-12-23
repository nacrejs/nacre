/// <reference types="@nacrejs/types" />
// Web pages on iOS: WebView with a preload script, two-way IPC and shared session cookies.

// Loaded as a data: URL with SITE as base URL so the page and native cookies share https://example.com.
const ORIGIN = 'https://example.com';
const SITE = ORIGIN + '/';
const fs = application.fileSystem;

application.addEventListener('sceneconnect', (e) => {
  const { row, log, mountWebView } = layoutPage(e.scene);

  // 1. Create the WebView with a preload script that exposes `app` to the page
  const web = new WebView({ webPreferences: { preload: fs.assets + '/web/preload.js' } });
  const contents = web.webContents;
  const cookies = contents.session.cookies;

  // 2. Page -> App (request / response): handle ipcRenderer.invoke('device-info')
  contents.ipc.handle('device-info', (event) => {
    if (!event.sender.getURL().startsWith(SITE)) throw new Error('not allowed');
    log('the page asked which device this is');
    const device = UIDevice.currentDevice;
    return { model: device.model, system: device.systemName + ' ' + device.systemVersion };
  });

  // 3. App -> Page: push messages to ipcRenderer.on('note')
  let notes = 0;
  row([['Send to page', () => {
    notes += 1;
    contents.send('note', 'Note #' + notes + ' from native code');
    log('sent note #' + notes);
  }]]);

  // 4. Session cookies shared between native code and the page
  let sets = 0;
  row([
    ['Set cookie', async () => {
      sets += 1;
      await cookies.set({ url: SITE, name: 'from_app', value: String(sets) });
      log('set from_app=' + sets);
      contents.send('cookies-changed');
    }],
    ['List', async () => {
      const list = await cookies.get({ url: SITE });
      log(list.length === 0 ? 'no cookies' : list.map((c) => c.name + '=' + c.value).join('; '));
    }],
    ['Clear', async () => {
      await contents.session.clearStorageData({ origin: ORIGIN, storages: ['cookies'] });
      log('cleared the cookies of ' + ORIGIN);
      contents.send('cookies-changed');
    }],
  ]);

  // 5. Attach the WebView below the controls and load assets/web/index.html
  mountWebView(web);
  fs.readText(fs.assets + '/web/index.html')
    .then((html) => contents.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html),
                                     { baseURLForDataURL: SITE }))
    .then(() => console.log('web example ready'), (error) => log('could not load the page: ' + error));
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

  /** @param {WebView} web */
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
