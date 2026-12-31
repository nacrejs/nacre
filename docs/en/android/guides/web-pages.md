# Displaying web pages

This guide shows how to display web content with Android's native [`WebView`](../api/web-view.md) and [`WebSettings`](../api/web-settings.md): creating and mounting a `WebView`, enabling JavaScript and DOM storage, loading URLs or HTML strings, listening to lifecycle events, intercepting navigation, navigating history, and running JavaScript in the page.

For bidirectional messaging via `WebMessage` and `WebMessagePort`, see [Exchanging messages between a web page and the app](web-page-messaging.md). For cookies and sign-in state, see [Managing a web page's sign-in state](web-login.md).

## Recommended practices

- **Create with `new WebView(activity)` and attach via `activity.setContentView(...)` or a parent container.** Call `web.destroy()` when no longer needed or before the activity is destroyed. When filling remaining space inside a container such as a vertical `LinearLayout`, assign explicit dimensions or `LinearLayoutParams(LayoutParams.MATCH_PARENT, 0, 1)`; when using `WRAP_CONTENT` height, native `WebView` does not automatically re-measure after page layout, so call `web.requestLayout()` after `pagefinished`; for transparent pages, call `web.setBackgroundColor(0)`.
- **Opt in explicitly via `WebSettings`.** JavaScript (`javaScriptEnabled`) and DOM storage (`domStorageEnabled`) default to `false`; enable them on `web.settings` when needed. To inject scripts before page scripts run, use [`WebViewCompat`](../api/web-view-compat.md).
- **Intercept navigation with `overrideurlloading`.** Call `event.preventDefault()` synchronously on `overrideurlloading` to block external links or custom schemes.
- **Treat data from web content as untrusted input.** Validate URLs in `overrideurlloading` and results passed back to `evaluateJavascript()`.

## First web page

```js
application.addEventListener('activitycreate', (e) => {
  const act = e.activity;
  const web = new WebView(act);
  web.layoutParams = new LayoutParams(-1, -1);
  act.setContentView(web);

  web.settings.javaScriptEnabled = true;
  web.settings.domStorageEnabled = true;

  web.addEventListener('pagestarted', (ev) => {
    console.log('started', ev.url);
  });
  web.addEventListener('pagefinished', (ev) => {
    console.log('finished', ev.url, web.title);
  });
  web.addEventListener('receivederror', (ev) => {
    console.log('error', ev.errorCode, ev.description, ev.request.url);
  });

  web.loadUrl('https://example.com/');
});
```

## Loading local or dynamic HTML

Load raw HTML with `loadData()` or provide a base origin with `loadDataWithBaseURL()`:

```js
web.loadData('<!doctype html><h1>Hello</h1>', 'text/html', 'utf-8');

web.loadDataWithBaseURL(
  'https://my.app/',
  '<!doctype html><h1>With Base URL</h1>',
  'text/html',
  'utf-8',
  'https://my.app/local',
);
```

## History navigation

```js
if (web.canGoBack()) web.goBack();
if (web.canGoForward()) web.goForward();
web.reload();
web.stopLoading();

const list = web.copyBackForwardList();
console.log('index:', list.currentIndex, 'size:', list.size, 'title:', list.currentItem?.title);
```

## Intercepting links and handling HTTP errors

[`overrideurlloading`](../api/web-view.md#events) is dispatched synchronously and can be canceled via `event.preventDefault()`. [`receivedhttperror`](../api/web-view.md#events) fires when a server responds with HTTP status `>= 400`:

```js
web.addEventListener('overrideurlloading', (event) => {
  if (!event.url.startsWith('https://my.app/')) {
    event.preventDefault();
  }
});

web.addEventListener('receivedhttperror', (event) => {
  console.log('HTTP error', event.statusCode, event.request.url);
});
```

## Evaluating JavaScript in the page

`evaluateJavascript(script, callback?)` executes asynchronously and passes the JSON-encoded return value string to the callback:

```js
web.evaluateJavascript('document.title', (jsonResult) => {
  console.log('page title:', JSON.parse(jsonResult));
});
```

## Handling renderer process termination

When the renderer process crashes or is killed by the system, `renderprocessgone` is dispatched synchronously. Call `event.preventDefault()` to indicate the app handled it cleanly:

```js
web.addEventListener('renderprocessgone', (event) => {
  event.preventDefault();
  console.log('renderer gone, didCrash =', event.didCrash);
  web.destroy();
});
```
