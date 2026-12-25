---
type: reference
native: android.webkit.WebView
status: partial
---

# `WebContents`

**`WebContents`** represents the web page inside a [`WebView`](web-view.md). Loading URLs, going back and forward, listening to the loading process, running scripts in the page, exchanging messages with the page, and finding text in the page all happen on it.

`WebView` handles the view itself, and `WebContents` handles the web page:

| What you want to do | Which to use | Example |
| --- | --- | --- |
| Change position and size | `WebView` | `web.layout = { width: 'matchParent', height: 400 }` |
| Show, hide, opacity | `WebView` | `web.visibility = 'gone'` |
| Load a URL, go back and forward | `WebContents` | `web.webContents.loadURL(…)` |
| Listen to the loading process | `WebContents` | `web.webContents.addEventListener(…)` |

The web page exists only once the `WebView` is put in an activity: while the view is free, actions such as loading and running scripts throw `InvalidStateError` on the spot, and the read methods return the "nothing loaded yet" values. See [Before the view is in an activity](#before-the-view-is-in-an-activity).

**Inheritance**: [`EventTarget`](event-target.md) → `WebContents`

For how to use it to display a web page, handle load failures, and restrict navigation, see the guide [Displaying web pages](../guides/web-pages.md); for exchanging messages with the web page, see [Messaging between a web page and the app](../guides/web-page-messaging.md).

## Constructor

It cannot be created with `new`: `new WebContents()` throws `TypeError: Illegal constructor: WebContents is created by the system, not by new`. It is created together with the `WebView` and obtained from [`webView.webContents`](web-view/webcontents.md).

## Instance properties

| Property | Description |
| --- | --- |
| [`navigationHistory`](web-contents/navigationhistory.md) <small>read-only</small> | Going back and forward, going to a page in the history, clearing the history |
| [`ipc`](web-contents/ipc.md) <small>read-only</small> | Answers requests the web page sends with `ipcRenderer.invoke()` |
| [`session`](web-contents/session.md) <small>read-only</small> | Which storage partition this web page's data is stored in |

## Instance methods

Loading and navigation:

| Method | Description |
| --- | --- |
| [`loadURL()`](web-contents/loadurl.md) | Loads a URL. Can carry request headers, or submit a form with POST |
| [`loadFile()`](web-contents/loadfile.md) | Loads a local web page file |
| [`stop()`](web-contents/stop.md) | Stops the loading in progress |
| [`reload()`](web-contents/reload.md) | Reloads the current URL |

Reading the web page's state:

| Method | Description |
| --- | --- |
| [`getURL()`](web-contents/geturl.md) | The URL of the current web page |
| [`getTitle()`](web-contents/gettitle.md) | The title of the current web page |
| [`isLoading()`](web-contents/isloading.md) | Whether it is loading |
| [`isCrashed()`](web-contents/iscrashed.md) | Whether the web page's process is gone |

User-Agent:

| Method | Description |
| --- | --- |
| [`setUserAgent()`](web-contents/setuseragent.md) | Sets the User-Agent used by the web page's requests and `navigator.userAgent` |
| [`getUserAgent()`](web-contents/getuseragent.md) | The User-Agent in use |

Finding text in the web page:

| Method | Description |
| --- | --- |
| [`findInPage()`](web-contents/findinpage.md) | Finds a piece of text and highlights it; the results come in `found-in-page` |
| [`stopFindInPage()`](web-contents/stopfindinpage.md) | Ends the find and removes the highlight |

Exchanging data with the web page:

| Method | Description |
| --- | --- |
| [`executeJavaScript()`](web-contents/executejavascript.md) | Runs a piece of code in the web page and gets the result back |
| [`send()`](web-contents/send.md) | Sends a message to the web page's preload script |

Destroying:

| Method | Description |
| --- | --- |
| [`close()`](web-contents/close.md) | Destroys this web page |
| [`isDestroyed()`](web-contents/isdestroyed.md) | Whether it has been destroyed |

Also `addEventListener()`, `removeEventListener()`, and `dispatchEvent()`, inherited from `EventTarget`.

## Events

Listen with `addEventListener()`; you can add listeners while the view is free. Writing an event name wrong does not report an error: it is treated as a custom event that the web page will never trigger, so check against the table below when you write it.

| Event | When it is dispatched |
| --- | --- |
| [`will-navigate`](web-contents/will-navigate-event.md) | The web page itself is about to go to another URL, and has not started going. Can be canceled |
| [`did-start-loading`](web-contents/did-start-loading-event.md) | Loading starts |
| [`did-navigate`](web-contents/did-navigate-event.md) | The web page has changed to a new document |
| [`did-finish-load`](web-contents/did-finish-load-event.md) | Loading finishes |
| [`did-fail-load`](web-contents/did-fail-load-event.md) | Loading fails |
| [`did-stop-loading`](web-contents/did-stop-loading-event.md) | Loading is no longer in progress. Dispatched on success, failure, and when stopped |
| [`page-title-updated`](web-contents/page-title-updated-event.md) | The title changed |
| [`console-message`](web-contents/console-message-event.md) | The web page called a `console` method, or an exception was not caught |
| [`found-in-page`](web-contents/found-in-page-event.md) | Delivers the results of `findInPage()` |
| [`ipc-message`](web-contents/ipc-message-event.md) | The web page's preload script called `ipcRenderer.send()` |
| [`preload-error`](web-contents/preload-error-event.md) | The preload script threw an exception while running |
| [`render-process-gone`](web-contents/render-process-gone-event.md) | The process that displays the web page is gone |
| [`destroyed`](web-contents/destroyed-event.md) | The web page was destroyed by `close()`, or destroyed together with the activity |

`will-navigate` is the only event that can be canceled, and it is dispatched at the moment the system asks. The other events are dispatched after the thing has already happened; `cancelable` is `false`, and calling `preventDefault()` has no effect.

For one successful load, the four loading events come in the order `did-start-loading` → `did-navigate` → `did-finish-load` → `did-stop-loading`. These events also come when the user taps a link in the web page to go to another page, when the app calls `reload()`, and on going back and forward.

## Before the view is in an activity

A free `WebView` has no web page:

| Member | When free |
| --- | --- |
| `loadURL()`, `loadFile()`, `executeJavaScript()`, `send()`, `stop()`, `reload()`, `findInPage()`, `stopFindInPage()`, and `goBack()`, `goForward()`, `goToOffset()`, `goToIndex()`, `clear()` of `navigationHistory` | Throw `DOMException` on the spot, with `name` `InvalidStateError`: `Failed to execute 'loadURL': the view is not attached to an activity`, where the quoted name is the method name |
| `getURL()`, `getTitle()` | `''` |
| `isLoading()`, and `canGoBack()`, `canGoForward()`, `canGoToOffset()` of `navigationHistory` | `false` |
| `navigationHistory.getActiveIndex()`, `navigationHistory.getEntryAtIndex()` | `null` |
| `navigationHistory.length()` | `0` |
| `navigationHistory.getAllEntries()` | An empty array |
| `setUserAgent()`, `getUserAgent()` | As usual. The User-Agent set is used by the first load after the view is put in an activity |
| `isCrashed()`, `isDestroyed()`, `close()`, `session`, `ipc`, `navigationHistory`, listening to events | As usual |

## After destruction

After [`close()`](web-contents/close.md) is called, or after the activity the `WebView` is in is destroyed, this web page can no longer be used:

- `isDestroyed()` is `true`.
- Except for `isDestroyed()`, `isCrashed()`, and `close()`, the other methods, and the methods of `navigationHistory`, all throw `DOMException` on the spot, with `name` `InvalidStateError`: `Failed to execute 'getURL' on 'WebContents': the web contents is destroyed`, where the quoted name is the method name.
- A `loadURL()`, `loadFile()`, or `executeJavaScript()` that has not finished when `close()` is called has its `Promise` rejected with `AbortError`.
- The `WebView` itself is still in its original position, just empty inside. When it's no longer needed, take it off the tree like any other view.

Destruction can't be undone; to show a web page again, create a new `WebView`.

## When the web page's process is gone

The web page runs in a separate process. When this process crashes, or is ended by the system to reclaim memory, the app keeps running and [`render-process-gone`](web-contents/render-process-gone-event.md) is dispatched on `webContents`. After that:

- `isCrashed()` is `true`.
- Loading, running scripts, sending messages, finding, `stop()`, `reload()`, going back and forward, and clearing the history all throw `InvalidStateError` on the spot: `Failed to execute 'reload' on 'WebContents': the web page's process is gone; create a new WebView`, where the quoted name is the method name.
- A `loadURL()` or `executeJavaScript()` that has not finished has its `Promise` rejected with `AbortError`.

This web page can't be recovered. To keep displaying, take this `WebView` off the tree, create a new one, put it back, and load again.

## How values are passed

The result of `executeJavaScript()`, the arguments of messages the web page sends, and the result `ipcRenderer.invoke()` gets are all passed as JSON.

| Value | After it is passed |
| --- | --- |
| Numbers, strings, booleans, `null`, arrays, plain objects | As is. The order of an object's members is the same as in the web page |
| `undefined` | As a single value it is still `undefined`; as a member of an object it is gone; in an array it becomes `null` |
| Dates | A string, such as `'1970-01-01T00:00:00.000Z'` |
| `NaN`, `Infinity` | `null` |
| `Map` | An empty object `{}` |
| Functions | When a message the web page sends contains a function, the web page throws `TypeError` on the spot; when the result of `executeJavaScript()` is a function, it rejects with `TypeError` |
| DOM nodes | When the result of `executeJavaScript()` is a DOM node, it rejects with `TypeError` |

The arguments the app sends to the web page with [`send()`](web-contents/send.md) are not converted by this table: they are checked before sending, and can only be `null`, strings, finite numbers, booleans, arrays, and plain objects; values such as dates, `Map`, `NaN`, and functions throw `DataCloneError` on the spot.

## Local web pages

When [`loadFile()`](web-contents/loadfile.md) loads a web page under the project's `assets/`, the URL starts with `file:///android_asset/app/`. Style sheets the page references by relative path, scripts in subdirectories, and images in the parent directory all load, and the `?` and `#` in the URL can be read in the page. Web page files the app itself wrote on the phone are loaded with an absolute path.

## Examples

```js
application.addEventListener('activitycreate', async (e) => {
  const web = new WebView();
  e.activity.contentView = web;

  const contents = web.webContents;
  contents.addEventListener('did-fail-load', (event) => {
    console.log('Load failed', event.errorCode, event.validatedURL);
  });
  try {
    await contents.loadURL('https://example.com/');
    console.log(contents.getURL(), contents.isLoading());
  } catch (err) {
    console.log('Did not load', err.name);
  }
});
```

**Result**

- When loading succeeds, the screen shows the web page and the console prints `https://example.com/ false`.
- When loading fails, it first prints `Load failed`, the error code, and the URL, then prints `Did not load NetworkError`.

## Corresponding Android API

`WebContents` is not a Java class. In Java, loading, navigation, and callbacks are all on `android.webkit.WebView`; in JS they are put on `webContents`, and the member names and event names follow Electron's `webContents`.

| Java (`android.webkit.WebView`) | JS |
| --- | --- |
| `webView.loadUrl(url)` | `contents.loadURL(url)`, returns a `Promise` |
| `webView.loadUrl(url, headers)`, `postUrl(url, body)`, `loadDataWithBaseURL(…)` | `contents.loadURL(url, { extraHeaders, httpReferrer, postData, baseURLForDataURL })` |
| `webView.loadUrl("file:///android_asset/…")` | `contents.loadFile(path)` |
| `webView.getUrl()` / `getTitle()` | `contents.getURL()` / `getTitle()` |
| `webView.stopLoading()` / `reload()` | `contents.stop()` / `reload()` |
| `webView.canGoBack()` / `goBack()` | `contents.navigationHistory.canGoBack()` / `goBack()` |
| `webView.canGoBackOrForward(steps)` / `goBackOrForward(steps)` | `contents.navigationHistory.canGoToOffset(offset)` / `goToOffset(offset)` |
| `webView.copyBackForwardList()` | The `contents.navigationHistory.getAllEntries()`, `getActiveIndex()` group |
| `webView.clearHistory()` | `contents.navigationHistory.clear()` |
| `webView.findAllAsync(text)` / `findNext(forward)` | `contents.findInPage(text, { findNext, forward })` |
| `webView.clearMatches()` | `contents.stopFindInPage('clearSelection')` |
| `webView.setFindListener(listener)` | The `found-in-page` event |
| `webView.getSettings().setUserAgentString(ua)` | `contents.setUserAgent(ua)` |
| `webView.evaluateJavascript(code, callback)` | `contents.executeJavaScript(code)`, returns a `Promise`, and waits for the expression's `Promise` |
| `WebViewClient.shouldOverrideUrlLoading()` | The `will-navigate` event; returning `true` corresponds to `e.preventDefault()` |
| `WebViewClient.onPageStarted()` | The `did-start-loading` and `did-navigate` events |
| `WebViewClient.onPageFinished()` | The `did-finish-load` and `did-stop-loading` events |
| `WebViewClient.onReceivedError()` | The `did-fail-load` event |
| `WebViewClient.onReceivedHttpError()` | `httpResponseCode` of the `did-navigate` event |
| `WebViewClient.onRenderProcessGone()` | The `render-process-gone` event |
| `WebChromeClient.onReceivedTitle()` | The `page-title-updated` event |
| `WebChromeClient.onConsoleMessage()` | The `console-message` event |

## See also

- [`WebView`](web-view.md): the view that holds this web page, plus the notes on preload scripts and storage partitions
- [Displaying web pages](../guides/web-pages.md): the complete way to load, handle failures, and restrict navigation
- [Messaging between a web page and the app](../guides/web-page-messaging.md)
- [`Session`](session.md): read and write the web page's cookies, clear data
