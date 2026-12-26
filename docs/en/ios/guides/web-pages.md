# Displaying web pages

This guide covers using native [`WKWebView`](../api/wk-web-view.md) to display web pages in your app: loading URLs, local HTML files, and HTML strings, observing navigation events, going back and forward, blocking navigations, and evaluating JavaScript inside a page.

For injecting user scripts and passing messages from web pages to the app, see [Messaging between a web page and the app](web-page-messaging.md). For sign-in state and cookies, see [Managing web page sign-in state](web-login.md).

## Recommended practices

- **Pin `WKWebView` to the safe area with constraints.** The safe area keeps web content clear of the status bar and home indicator.
- **Observe navigation through events.** `loadRequest()`, `loadFileURL()`, and `loadHTMLString()` start loads without returning a Promise; observe [`start` / `commit` / `finish` / `fail`](../api/wk-web-view.md#events).
- **Use `beforenavigate` to restrict navigations.** Call `event.preventDefault()` to cancel external links or handle custom schemes.
- **Prefer `https://`.** iOS blocks cleartext `http://` requests by default.

## Your first web page

Starting from a blank app, add a `WKWebView` filling the safe area and load a URL:

```js
application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const page = new UIViewController();
  page.view.backgroundColor = UIColor.systemBackgroundColor;
  win.rootViewController = page;
  win.makeKeyAndVisible();

  const web = new WKWebView();
  web.translatesAutoresizingMaskIntoConstraints = false;
  page.view.addSubview(web);
  const safe = page.view.safeAreaLayoutGuide;
  NSLayoutConstraint.activateConstraints([
    web.topAnchor.constraintEqualToAnchor(safe.topAnchor),
    web.bottomAnchor.constraintEqualToAnchor(safe.bottomAnchor),
    web.leadingAnchor.constraintEqualToAnchor(safe.leadingAnchor),
    web.trailingAnchor.constraintEqualToAnchor(safe.trailingAnchor),
  ]);

  web.addEventListener('commit', (event) => {
    console.log('committed', web.URL, 'status', event.statusCode);
  });
  web.addEventListener('titlechange', () => {
    console.log('title', web.title);
  });
  web.addEventListener('fail', (event) => {
    console.log('failed', event.errorCode, event.errorDescription, event.url);
  });

  web.loadRequest('https://example.com/');
});
```

## Loading local HTML and HTML strings

To load local HTML files packaged with your app assets, pass the readable directory via `allowingReadAccessToURL`:

```js
const webDir = 'file://' + application.fileSystem.assets + '/web/';
web.loadFileURL(webDir + 'index.html', { allowingReadAccessToURL: webDir });
```

You can also load an HTML string directly:

```js
web.loadHTMLString('<!doctype html><h1>Hello</h1>', { baseURL: webDir });
```

## Back, forward, and reload

```js
if (web.canGoBack) web.goBack();
if (web.canGoForward) web.goForward();
web.reload();
web.stopLoading();
```

## Blocking navigations

[`beforenavigate`](../api/wk-web-view.md#events) is synchronously cancelable. Calling `event.preventDefault()` instructs WebKit to cancel the main-frame navigation:

```js
web.addEventListener('beforenavigate', (event) => {
  if (!event.url.startsWith('https://my.app/')) {
    event.preventDefault();
  }
});
```

When a page calls `window.open()` or follows a `target="_blank"` link, `WKWebView` fires [`createwebview`](../api/wk-web-view.md#events) with a [`WKNavigationActionEvent`](../api/wk-navigation-action-event.md), giving you `event.url` to load in place or open in a new view controller.

## Running JavaScript in the page

```js
const title = await web.evaluateJavaScript('document.title');
console.log(title);
```

## Recovering from content process termination

Web pages run in an out-of-process WebContent process that the system may terminate under memory pressure, firing `terminate`:

```js
web.addEventListener('terminate', () => {
  web.reload();
});
```
