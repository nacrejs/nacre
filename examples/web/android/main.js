/// <reference types="@nacrejs/types/android" />
// Web pages on Android: pure-native WebView, WebSettings, CookieManager, WebStorage,
// WebMessagePort channel, evaluateJavascript, and overrideurlloading.

// Loaded via loadDataWithBaseURL with SITE as baseUrl so the page and cookies share https://example.com.
const ORIGIN = 'https://example.com';
const SITE = ORIGIN + '/';
const fs = application.fileSystem;

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const { row, log, mountWebView } = layoutPage(activity);

  // 1. Create the WebView and configure WebSettings
  const web = new WebView(activity);
  const settings = web.settings;
  settings.javaScriptEnabled = true;
  settings.domStorageEnabled = true;

  const cookies = CookieManager.getInstance();
  cookies.setAcceptCookie(true);
  cookies.setAcceptThirdPartyCookies(web, true);
  const storage = WebStorage.getInstance();

  // 2. Two-way messaging via WebMessageChannel once page loading finishes
  /** @type {WebMessagePort | null} */
  let pagePort = null;
  let readyLogged = false;

  web.addEventListener('pagefinished', () => {
    if (pagePort) pagePort.close();
    const [nativePort, remotePort] = web.createWebMessageChannel();
    pagePort = nativePort;
    nativePort.addEventListener('message', (ev) => {
      if (ev.data === 'device-info') {
        if (!(web.url || '').startsWith(SITE)) return;
        log('the page asked which device this is');
        const info = { model: Build.MANUFACTURER + ' ' + Build.MODEL, system: 'Android ' + Build.VERSION.RELEASE };
        nativePort.postMessage(new WebMessage(JSON.stringify({ type: 'device-info', data: info })));
      } else if (ev.data !== null) {
        log('from page: ' + ev.data);
      }
    });
    web.postWebMessage(new WebMessage('init', [remotePort]), ORIGIN);

    if (!readyLogged) {
      readyLogged = true;
      console.log('web example ready');
    }
  });

  // 3. Block untrusted navigations synchronously via overrideurlloading
  web.addEventListener('overrideurlloading', (ev) => {
    if (ev.url.includes('blocked.invalid')) {
      ev.preventDefault();
      log('blocked navigation to ' + ev.url);
    }
  });

  // 4. App -> Page: evaluateJavascript
  let notes = 0;
  row([['Send to page', () => {
    notes += 1;
    const text = 'Note #' + notes + ' from native code';
    web.evaluateJavascript(`window.onNativeNote?.(${JSON.stringify(text)})`, () => {
      log('sent note #' + notes);
    });
  }]]);

  // 5. Session cookies and origin storage shared between native code and the page
  let sets = 0;
  row([
    ['Set cookie', () => {
      sets += 1;
      cookies.setCookie(SITE, `from_app=${sets}; Path=/`, (accepted) => {
        cookies.flush();
        log(`set from_app=${sets} (${accepted ? 'ok' : 'rejected'})`);
        web.evaluateJavascript('window.onCookiesChanged?.()');
      });
    }],
    ['List', () => {
      const header = cookies.getCookie(SITE);
      log(header ? header : 'no cookies');
    }],
    ['Clear', () => {
      storage.deleteOrigin(ORIGIN);
      cookies.removeAllCookies(() => {
        cookies.flush();
        log('cleared cookies and storage of ' + ORIGIN);
        web.evaluateJavascript('window.onCookiesChanged?.()');
      });
    }],
  ]);

  // 6. Attach the WebView to the activity before loading assets/web/index.html
  mountWebView(web);
  fs.readText(fs.assets + '/web/index.html')
    .then((html) => web.loadDataWithBaseURL(SITE, html, 'text/html', 'utf-8', SITE))
    .catch((error) => log('could not load the page: ' + error));
});

// ---- Page layout ----
/** @param {Activity} activity */
function layoutPage(activity) {
  /** @param {number} n */
  const dp = (n) => Math.round(n * activity.density);

  const root = new LinearLayout(activity);
  root.orientation = 'vertical';
  root.background = new ColorDrawable(Color.WHITE);

  const panel = new LinearLayout(activity);
  panel.orientation = 'vertical';
  panel.setPadding(dp(16), 0, dp(16), 0);
  root.addView(panel, new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));

  const title = new TextView(activity);
  title.text = 'Web page';
  title.textSize = dp(26);
  title.setTextColor(0xff1c1c1e);
  title.typeface = Typeface.create(null, { weight: 700 });
  panel.addView(title);

  const logView = new TextView(activity);
  logView.textSize = dp(12);
  logView.setTextColor(0xff5f6368);
  logView.typeface = Typeface.MONOSPACE;
  logView.minLines = 4;
  logView.maxLines = 4;
  const logLp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
  logLp.setMargins(0, dp(12), 0, dp(12));
  logView.layoutParams = logLp;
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
    const bar = new LinearLayout(activity);
    bar.orientation = 'horizontal';
    const barLp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, dp(44));
    barLp.setMargins(0, dp(8), 0, 0);
    items.forEach(([text, onClick], index) => {
      const button = new TextView(activity);
      button.text = text;
      button.textSize = dp(15);
      button.setTextColor(0xff0a64d6);
      button.gravity = Gravity.CENTER;
      const fill = new GradientDrawable();
      fill.setColor(0xffeef0f5);
      fill.setCornerRadius(dp(10));
      button.background = fill;
      const btnLp = new LinearLayoutParams(0, LayoutParams.MATCH_PARENT, 1);
      btnLp.setMargins(index === 0 ? 0 : dp(8), 0, 0, 0);
      button.addEventListener('click', () => {
        Promise.resolve(onClick()).catch((error) => log('failed: ' + error));
      });
      bar.addView(button, btnLp);
    });
    panel.addView(bar, barLp);
  };

  /** @param {WebView} web */
  const mountWebView = (web) => {
    panel.addView(logView);
    root.addView(web, new LinearLayoutParams(LayoutParams.MATCH_PARENT, 0, 1));
    /** @param {WindowInsets} wi */
    const applyInsets = (wi) => {
      const bars = wi.getInsets(WindowInsetsType.systemBars());
      root.setPadding(bars.left, bars.top + dp(8), bars.right, bars.bottom);
    };
    root.addEventListener('insetschange', (ev) => applyInsets(ev.insets));
    activity.setContentView(root);
    if (root.rootWindowInsets) applyInsets(root.rootWindowInsets);
    root.requestApplyInsets();
  };
  return { row, log, mountWebView };
}
