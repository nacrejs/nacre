# Displaying web pages

This guide covers using [`WebView`](../api/web-view.md) to display web pages in your app: loading addresses and local files, handling load failures, going back and forward, restricting where a page can go, reading the content of a page, and destroying a page and recovering after its process is gone. Loading, events, and back and forward live on [`WebContents`](../api/web-contents.md).

For a web page calling into the app and the app notifying the page, see the separate guide [Messaging between a web page and the app](web-page-messaging.md). For a page's cookies and sign-in state, see [Managing a web page's sign-in state](web-login.md).

## Recommended approach

- **Put the `WebView` in an activity first, then load.** An activity is a window the system creates for the app. A `WebView` is created without belonging to any activity, and loading at that point throws `InvalidStateError` immediately. Build the UI in the `activitycreate` event; see [Handling activities and their lifecycle](activities.md).
- **To get the result of a load you started yourself, use the Promise returned by `loadURL()`.** To also handle loads caused by the user tapping links, listen for events.
- **Use `will-navigate` to restrict where the page can go.** This matters especially for a `WebView` with a preload script: once the page navigates to another site, that site's scripts get the message channel too.
- **Use `https://`.** Plain-text `http://` addresses load only for hosts listed in `cleartextDomains` in `nacre.config.json`; see [Loading plain-text http addresses](#loading-plain-text-http-addresses).
- **Call `close()` on pages you no longer use.** Displaying a web page takes much more memory than an ordinary view.
- **When the page's process is gone, switch to a new `WebView`.** The old page can't be used again, and `reload()` throws too.

## Your first web page

Starting from a blank app, display a web page that fills the area inside the system bars, and log the loading progress to the console.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';

  // 1. Create a WebView, make it fill its parent, and put it in the activity
  const web = new WebView();
  web.layout = { width: 'matchParent', height: 'matchParent' };
  root.addView(web);
  activity.contentView = root;

  // Content fills the whole screen by default. Pad it in by the heights of the status bar and navigation bar
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top;
    root.paddingBottom = insets.systemBars.bottom;
  });

  // 2. Everything about the page is on webContents
  const contents = web.webContents;
  contents.addEventListener('did-navigate', (event) => {
    console.log('Navigated to', event.url);
  });
  contents.addEventListener('page-title-updated', (event) => {
    console.log('Title', event.title);
  });
  contents.addEventListener('did-fail-load', (event) => {
    console.log('Load failed', event.errorCode, event.validatedURL);
  });

  // 3. Load. The returned Promise fulfills when loading finishes
  contents.loadURL('https://example.com/').then(() => {
    console.log('Loaded', contents.getURL());
  }, () => {});
});
```

**Effect**

- The example.com web page appears on screen. Its top edge is below the status bar, and its bottom edge is above the navigation bar.
- The console logs `Navigated to https://example.com/`, `Loaded https://example.com/`, and `Title Example Domain`. The title line may appear after the "Loaded" line.
- When loading fails, it logs `Load failed`, the error code, and the address. For example, when the domain name can't be resolved, the error code is `-2`.

The three steps are: create the `WebView` and put it in the activity, listen for events on `webContents`, and load. The sections below reuse `activity`, `web`, and `contents` from here and assume `web` is already in the activity. To try a section on its own, write the lines below first, then continue with that section's code:

```js
const activity = application.activities[0];
const web = new WebView();
if (activity !== undefined) activity.contentView = web;
const contents = web.webContents;
```

## Knowing how far loading has gotten

```js
contents.addEventListener('did-start-loading', () => console.log('Started loading'));
contents.addEventListener('did-navigate', (e) => console.log('Navigated to', e.url));
contents.addEventListener('did-finish-load', () => console.log('Loaded'));
contents.addEventListener('did-stop-loading', () => console.log('Stopped loading'));
await contents.loadURL('https://example.com/');
console.log('Promise fulfilled', contents.isLoading());
```

**Effect**

- Each of the four events fires once, in the order `did-start-loading` → `did-navigate` → `did-finish-load` → `did-stop-loading`.
- All four events fire before the Promise fulfills, and the last line logged is `Promise fulfilled false`.
- These four events also fire when the user taps a link in the page to go elsewhere, when the app calls `reload()`, and on back and forward.
- When only the part of the address after `#` changes, the page doesn't reload, none of the four events fires, and `loadURL()` still fulfills.

To show a loading indicator, use the pair [`did-start-loading`](../api/web-contents/did-start-loading-event.md) and [`did-stop-loading`](../api/web-contents/did-stop-loading-event.md): `did-stop-loading` fires whether loading succeeded, failed, or was stopped.

## Handling load failures

When loading fails, the Promise returned by `loadURL()` is rejected, and a [`did-fail-load`](../api/web-contents/did-fail-load-event.md) event is dispatched, the event first. The rejection is a `DOMException` whose `name` is `'NetworkError'`; the system's error code is on its `cause.code`, the same number as the event's `errorCode`. Use the Promise when you only care about the load you started yourself; to also handle load failures caused by the user tapping links, listen for the event.

```js
try {
  await contents.loadURL('https://no-such-host.invalid/');
} catch (err) {
  console.log(err.name, err.cause ? err.cause.code : null);
}
```

**Effect**

- The console logs `NetworkError -2`. `-2` means the domain name can't be resolved.
- The page stays on the previous page and no error page is shown. To tell the user that loading failed, show a message yourself.
- A `did-fail-load` is dispatched at the same time, with `errorCode` `-2` and `validatedURL` `https://no-such-host.invalid/`. After that `did-stop-loading` fires, and `did-finish-load` doesn't.

You can also just listen for the event without handling the Promise: a failure doesn't produce an extra unhandled rejection.

When a load is displaced by another load (you call `loadURL()` again before the previous one finishes) or stopped by `stop()`, the Promise is rejected with `AbortError`.

A 404 or 500 from the server is **not a failure**: the error page loads as usual and the Promise fulfills. Read the status code from `httpResponseCode` on the [`did-navigate`](../api/web-contents/did-navigate-event.md) event:

```js
contents.addEventListener('did-navigate', (e) => {
  if (e.httpResponseCode !== null) console.log('The server returned', e.httpResponseCode);
});
```

**Effect**: When you load an address that returns 404, the console logs `The server returned 404`. For a page that returns normally, `httpResponseCode` is `null` and nothing is logged.

## Displaying the page title

```js
const heading = new TextView();
contents.addEventListener('page-title-updated', (e) => {
  heading.text = e.title;
});
```

**Effect**: After being put in the activity, `heading` shows the page's title, and follows it when the title changes.

> **Note**: Don't read `getTitle()` in `did-finish-load` or right after `loadURL()` fulfills. The title may arrive after "loaded", so the new title may not be readable yet. To get the title, listen for [`page-title-updated`](../api/web-contents/page-title-updated-event.md).

## Going back, forward, and refreshing

```js
const history = contents.navigationHistory;
if (history.canGoBack()) history.goBack();
```

**Effect**: When there is a previous page, the page goes back to it and a round of loading events is dispatched. When there is none, nothing happens.

To go forward, use `history.goForward()`; to refresh, use `contents.reload()`. None of these three dispatches `will-navigate` or returns a Promise: to know when loading finishes, listen for `did-stop-loading`.

To make Android's back key and back gesture go back in the page first:

```js
activity.handlesBack = true;
activity.addEventListener('back', () => {
  if (contents.navigationHistory.canGoBack()) contents.navigationHistory.goBack();
});
```

**Effect**: When the user presses the back key or makes the back gesture, the page goes back if it can. After reaching the first page, back does nothing; to close the app or return to the previous screen at that point, write that in the listener yourself. For how to write back key handling, see [Handling the back key and back gesture](back.md).

## Stopping a load in progress

```js
const loading = contents.loadURL('https://example.com/large-page');
setTimeout(() => contents.stop(), 300);
loading.catch((err) => console.log(err.name));
```

**Effect**: If loading hasn't finished at 300 milliseconds, loading stops and the console logs `AbortError`.

## Only letting the page go to your own domain

Links, forms, and scripts in a page can all make it navigate away. [`will-navigate`](../api/web-contents/will-navigate-event.md) is dispatched when the page itself is about to navigate and hasn't started yet; call `preventDefault()` to stop the navigation.

```js
contents.addEventListener('will-navigate', (e) => {
  const target = new URL(e.url);
  if (target.protocol !== 'https:' || target.hostname !== 'my.app') {
    e.preventDefault();
    console.log('Blocked', e.url);
  }
});
```

**Effect**

- The page is about to go to `https://other.site/`: the console logs `Blocked https://other.site/`, the page stays where it is, and no loading event is dispatched.
- Going to an address under `https://my.app/`: navigation proceeds as usual.

`will-navigate` only covers whole-page navigations the page starts itself. It isn't dispatched for the app calling `loadURL()`, `loadFile()`, `reload()`, or back and forward, for a page script calling `history.back()`, for navigations inside an `<iframe>`, or for changes to only the part after `#`.

When comparing addresses, parse them with [`URL`](../api/url.md) and compare the protocol and hostname. If you must compare only a string prefix, include the `/` after the hostname in the prefix (`'https://my.app/'`); otherwise `https://my.app.evil.example/` matches too.

## Handling phone and custom protocol links

Links such as `tel:` and `mailto:` in a page, and links with your own app's custom protocol (for example `myapp://`), also dispatch `will-navigate`, with `e.url` given as is. Intercept them and hand them to the system or handle them yourself:

```js
contents.addEventListener('will-navigate', (e) => {
  const scheme = new URL(e.url).protocol;
  if (scheme === 'tel:' || scheme === 'mailto:') {
    e.preventDefault();
    application.openURL(e.url);
  } else if (scheme === 'myapp:') {
    e.preventDefault();
    console.log('The page wants the app to open', e.url);
  }
});
```

**Effect**

- Tapping a `tel:10086` link: the page stays where it is, `did-fail-load` isn't dispatched, and the address is handed to the system.
- Tapping a `myapp://order/42` link: the page stays where it is and the console logs `The page wants the app to open myapp://order/42`.

## Checking first before deciding whether to allow

Whether to allow is decided at the moment the listener **returns**; calling `preventDefault()` after an `await` has no effect. To check asynchronously (for example, asking a server whether this address may be opened), block first and load yourself after the check:

```js
/** @param {string} url */
async function isAllowed(url) {
  const response = await fetch('https://my.app/api/allow?url=' + encodeURIComponent(url));
  return response.ok;
}

contents.addEventListener('will-navigate', (e) => {
  e.preventDefault();
  const url = e.url;
  isAllowed(url).then((ok) => {
    if (ok) contents.loadURL(url);
  }, () => {});
});
```

**Effect**: Every time the page wants to navigate, it first stays where it is. If the server says yes, the page goes there; otherwise it stays. A `loadURL()` the app calls itself no longer dispatches `will-navigate`, so it isn't blocked again.

## Loading web pages bundled in the app

Put the page under the project's `assets/`, bundled with the app, and load it with [`loadFile()`](../api/web-contents/loadfile.md). A relative path is counted from `assets/`:

```js
await contents.loadFile('web/help.html', { query: { topic: 'fees' }, hash: 'refund' });
console.log(contents.getURL());
```

**Effect**: When the project has `assets/web/help.html`, the page is displayed without going online. The console logs `file:///android_asset/app/web/help.html?topic=fees#refund`. Style sheets, scripts, and images the page references by relative path load, and the part after `?` and `#` can be read in the page.

When `assets/` doesn't have the file, the Promise is rejected with `NetworkError`.

## Loading a page the app wrote itself

For page files the app downloads or generates, first write them into a directory of [`application.fileSystem`](../api/file-system.md), then load them by absolute path:

```js
const fs = application.fileSystem;
const path = fs.files + '/pages/notice.html';
await fs.makeDirectory(fs.files + '/pages');
await fs.writeText(path, '<!doctype html><title>Notice</title><h1>Notice</h1>');
await contents.loadFile(path);
console.log(contents.getTitle(), contents.getURL() === 'file://' + path);
```

**Effect**: The page shows "Notice", and the console logs `Notice true`.

To display just a small piece of HTML, you can also skip writing a file and use a `data:` address: `contents.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html))`.

## Reading the content of a page

[`executeJavaScript()`](../api/web-contents/executejavascript.md) runs a piece of code in the page and brings the result back. When the code is an expression whose result is a Promise, it waits for it:

```js
const title = await contents.executeJavaScript('document.title');
const links = await contents.executeJavaScript('[...document.links].map((a) => a.href)');
console.log(title, Array.isArray(links) ? links.length : 0);
```

**Effect**: The console logs the page's title and the number of links in the page.

- The result comes back as JSON: numbers, strings, booleans, `null`, arrays, and plain objects arrive as they are; dates become strings; when the result is a function or a DOM node, the Promise is rejected with `TypeError`. For all the rules, see [How values are passed](../api/web-contents.md#how-values-are-passed).
- When the page throws an exception or the code has a syntax error, the Promise is rejected.
- The result comes from the page and is untrusted input. Check its type before using it, as above where `links` is first checked to be an array.

You can also use it to change the page:

```js
await contents.executeJavaScript('document.body.style.background = "#fff8e1"');
```

**Effect**: The page's background turns light yellow.

## Loading plain-text http addresses

Android blocks plain-text `http://` addresses by default. To load them, write the hostnames in `cleartextDomains` in the project's `nacre.config.json`:

```json
{
  "cleartextDomains": ["192.168.1.20", "intranet.example.com"]
}
```

**Effect**: After regenerating the project and recompiling, the `WebView` can load `http://` addresses on these two hosts. `http://` addresses on other hosts are still blocked and fail to load.

For details of the syntax, see [Configuring the app](project-config.md).

## Sharing or isolating sign-in state across several pages

When creating a `WebView`, specify the storage partition with `webPreferences.partition`. Pages in the same partition share cookies and `localStorage`; pages in different partitions can't see each other's:

```js
const shopA = new WebView({ webPreferences: { partition: 'persist:account-a' } });
const shopB = new WebView({ webPreferences: { partition: 'persist:account-b' } });
console.log(shopA.webContents.session === shopB.webContents.session);
```

**Result**: The console logs `false`. The two pages each sign in to their own account without affecting each other.

A partition name must start with `persist:` and can't be changed after creation. To read and write the cookies in a partition and clear its data, see [Managing a web page's sign-in state](web-login.md).

## Destroying a web page

```js
contents.addEventListener('destroyed', () => console.log('Page destroyed'));
contents.close();
const parent = web.parent;
if (parent instanceof ViewGroup) parent.removeView(web);
console.log(contents.isDestroyed());
```

**Effect**: The console logs `Page destroyed` and `true`, and the `WebView` is removed from the UI. After that, apart from `isDestroyed()`, `isCrashed()`, and `close()`, the methods of `contents` throw `InvalidStateError` immediately. Any `loadURL()` or `executeJavaScript()` still in progress is rejected with `AbortError`.

`close()` only destroys the page; the `WebView` stays in its original position, empty, so remove it from the tree yourself. When the activity is destroyed, the pages in it are destroyed along with it.

## Recovering after the page's process is gone

A web page runs in a separate process. When that process crashes, or is ended by the system to reclaim memory, the app keeps running and [`render-process-gone`](../api/web-contents/render-process-gone-event.md) is dispatched on `webContents`. After that the page can't be used again: `reload()` and `loadURL()` both throw `InvalidStateError` immediately. To keep displaying, switch to a new `WebView`:

```js
/** @param {WebView} oldWeb @param {string} url */
function replaceWhenGone(oldWeb, url) {
  oldWeb.webContents.addEventListener('render-process-gone', (e) => {
    console.log('The page process is gone', e.reason);
    const parent = oldWeb.parent;
    if (!(parent instanceof ViewGroup)) return;
    const index = parent.children.indexOf(oldWeb);
    const fresh = new WebView();
    fresh.layout = { width: 'matchParent', height: 'matchParent' };
    parent.removeView(oldWeb);
    parent.addView(fresh, { index });
    fresh.webContents.loadURL(url).catch(() => {});
    replaceWhenGone(fresh, url);
  });
}
```

**Effect**: When the page's process is gone, the console logs the reason (`'crashed'` or `'killed'`), the old `WebView` is removed, and a new one takes its place and loads that address again. If the new `WebView` needs the original partition and preload script, write the same `webPreferences` when creating it.

## See also

- [`WebView`](../api/web-view.md): putting it in an activity, untrusted web content, WebView versions on phones
- [`WebContents`](../api/web-contents.md): loading, events, running scripts
- [Messaging between a web page and the app](web-page-messaging.md)
- [Managing a web page's sign-in state](web-login.md)
- [Handling the back key and back gesture](back.md)
