---
type: reference
native: "android.webkit.WebView#loadUrl"
---

# `WebContents`: `loadURL()` method

The **`loadURL()`** method makes the web page load an address. It can carry request headers and a `Referer`, submit a form with POST, or give a `data:` address a base address. The returned `Promise` fulfills when loading finishes.

## Syntax

```
loadURL(url)
loadURL(url, { extraHeaders, httpReferrer, postData, baseURLForDataURL })
```

### Parameters

**`url`**

The address to load, a string. It must include a scheme, such as `https:`, `http:`, `file:`, or `data:`. It is converted with `String()`.

To display a string of HTML, write it as a `data:` address: `'data:text/html;charset=utf-8,' + encodeURIComponent(html)`.

A cleartext `http://` address can be loaded only for hosts listed in `cleartextDomains` in `nacre.config.json`; see [Configuring the app](../../guides/project-config.md).

**`options`**

Optional, an object. When the whole options object is `null` or `undefined`, it is treated as an empty object; a member whose value is `undefined` is treated as not given. When an option is wrong, the returned `Promise` is rejected and no load is started; see [Exceptions](#exceptions).

**`options.extraHeaders`**

Optional. A string, converted with `String()`. Request headers added to the request of this load, one `'Name: value'` per line, with lines separated by `'\n'` (`'\r\n'` works too); empty lines are skipped, and whitespace around the name and the value is removed. For example `'X-Token: abc\nAccept-Language: zh-CN'`.

**`options.httpReferrer`**

Optional. A string, converted with `String()`; it must be a complete address. It is sent as the `Referer` request header. When `extraHeaders` also has a `Referer`, `httpReferrer` wins.

Whether it is sent, and how much of it, follows the page's default referrer policy (`strict-origin-when-cross-origin`), and so does a `Referer` written in `extraHeaders`:

- Same origin as the address being loaded: sent as it is.
- Another origin: only the origin is sent; for example, `http://example.com/from` is sent as `http://example.com/`.
- From an `https://` address to an `http://` one: not sent.

**`options.postData`**

Optional. An array (or another iterable), where each item is `{ type: 'rawData', bytes }` and `bytes` is an `ArrayBuffer`, a typed array (such as `Uint8Array`), or a `DataView`. When given, this request is sent with POST, and the request body is the bytes of the items joined in order; an empty array sends an empty request body.

`Content-Type` is always `application/x-www-form-urlencoded`, so write the request body in form format, such as `a=1&b=2`. Android takes only the address and the request body when sending a POST, so `postData` has two limits:

- It can't be given together with `extraHeaders` or `httpReferrer`.
- Each item can only be `'rawData'`, not `'file'`.

**`options.baseURLForDataURL`**

Optional. A string, converted with `String()`; it must be a complete address. It only takes effect for a `data:` address and is ignored for other addresses:

- Relative paths in the web page resolve against it, and the web page's `document.baseURI` is it. End a directory with `/`.
- After loading, [`getURL()`](geturl.md) reads it, not the `data:` address.
- The content of the `data:` address is read as UTF-8.

### Return value

`Promise<void>`.

| Case | Result |
| --- | --- |
| Loading finishes | Fulfills with the value `undefined`. By the time it fulfills, all the events of this load have been dispatched |
| The address differs from the current one only in the part after `#` (for example from `page.html` to `page.html#part`) | Fulfills as soon as the address in the web page is switched (`location.hash` is already the new value by then). The web page doesn't reload, its variables and state stay, and no loading events are dispatched |
| The server returns 404, 500, and so on | Fulfills. The error page loads as usual. The status code is on `httpResponseCode` of the [`did-navigate`](did-navigate-event.md) event |
| The address isn't a complete address (no scheme, empty string) | Rejects with a `TypeError`: `loadURL: the url is invalid`. No load is started |
| An option is wrong | Rejects with a `TypeError` or a `DOMException` (`name` is `'NotSupportedError'`), and no load is started. For the exact messages see [Exceptions](#exceptions) |
| The web page's main document fails to load (host name can't be resolved, no network, can't connect) | Rejects with a `DOMException` whose `name` is `'NetworkError'` |
| Stopped by [`stop()`](stop.md) | Rejects with a `DOMException` whose `name` is `'AbortError'` |
| Superseded by another load (two `loadURL()` calls in a row) | The earlier one rejects with a `DOMException` whose `name` is `'AbortError'`; the later one fulfills as usual |
| Destroyed by [`close()`](close.md) midway through loading | Rejects with a `DOMException` whose `name` is `'AbortError'` |
| The activity was destroyed midway through loading | Rejects with a `DOMException` whose `name` is `'AbortError'` |
| The web page's process went away midway through loading | Rejects with a `DOMException` whose `name` is `'AbortError'` |

The `cause` of a `NetworkError` is an `Error` that carries the system's original values:

- `cause.name`: `'WebResourceError'`.
- `cause.code`: the system's error code, the same number as `errorCode` of [`did-fail-load`](did-fail-load-event.md), for example `-2` when the host name can't be resolved.
- `cause.message`: the description the system gives; only suitable for logging.

On failure, [`did-fail-load`](did-fail-load-event.md) is dispatched at the same time, carrying the same information as the rejected error.

It's fine not to handle this `Promise` and only listen for events: a failure doesn't produce an extra unhandled rejection.

### Exceptions

**`DOMException`**

`name` is `InvalidStateError`, thrown immediately without returning a `Promise`:

- The `WebView` hasn't been put in an activity yet: `Failed to execute 'loadURL': the view is not attached to an activity`.
- The web page is already destroyed: `Failed to execute 'loadURL' on 'WebContents': the web contents is destroyed`.
- The web page's process is gone: `Failed to execute 'loadURL' on 'WebContents': the web page's process is gone; create a new WebView`.

When an option is wrong, nothing is thrown on the spot; the returned `Promise` is rejected:

**`TypeError`**

- options is not an object: `loadURL: parameter 2 is not of type 'object'.`
- A line in `extraHeaders` isn't `Name: value`: `loadURL: extraHeaders: "X-Token" is not a "Name: value" line`, with that line inside the quotes.
- `httpReferrer` isn't a complete address: `loadURL: httpReferrer is not a valid URL: "from"`, with the value passed in inside the quotes.
- `baseURLForDataURL` isn't a complete address: `loadURL: baseURLForDataURL is not a valid URL: "docs/"`, with the value passed in inside the quotes.
- `baseURLForDataURL` is given and the `data:` address has no comma: `loadURL: the data: URL has no comma`.
- `postData` isn't an array: `loadURL: postData must be an array, got "a=1"`, ending with the value passed in.
- An item of `postData` isn't an object: `loadURL: postData: each item must be an object, got 1`.
- `type` is wrong: `loadURL: postData: type has no value "blob"; expected one of: "rawData", "file"`.
- `bytes` isn't binary data: `loadURL: postData: bytes must be an ArrayBuffer or a typed array, got "a=1"`.

**`DOMException`**

`name` is `NotSupportedError`:

- `postData` is given together with `extraHeaders`: `loadURL: postData cannot be sent with extraHeaders on Android`.
- `postData` is given together with `httpReferrer`: `loadURL: postData cannot be sent with httpReferrer on Android`.
- `postData` has an item with `type: 'file'`: `loadURL: postData of type 'file' is not supported on Android`.

## Description

During loading, `did-start-loading`, `did-navigate`, `did-finish-load`, and `did-stop-loading` are dispatched in turn. [`isLoading()`](isloading.md) is `true` from `did-start-loading` on, and is still `false` during the short time after the call before the system starts loading.

A load started by the app calling `loadURL()` doesn't dispatch [`will-navigate`](will-navigate-event.md).

When a load fails, the web page stays on the previous page, [`getURL()`](geturl.md) is still the previous address, and no error page is shown.

## Examples

### Waiting for loading to finish

```js
application.addEventListener('activitycreate', async (e) => {
  const web = new WebView();
  e.activity.contentView = web;
  await web.webContents.loadURL('https://example.com/');
  console.log('Loaded', web.webContents.getURL());
});
```

**Result**: The console prints `Loaded https://example.com/`.

### Handling a load failure

```js
/** @param {WebContents} contents */
async function open(contents) {
  try {
    await contents.loadURL('https://no-such-host.invalid/');
  } catch (err) {
    const code = err.cause instanceof Error ? /** @type {any} */ (err.cause).code : null;
    console.log(err.name, code);
  }
}
```

**Result**

- Calling `open()` on a web page that has been put in an activity, the console prints `NetworkError -2`.
- The web page stays on the previous page.
- One `did-fail-load` is dispatched at the same time, with `errorCode` `-2` and `validatedURL` `https://no-such-host.invalid/`.

### Displaying a piece of HTML

```js
/** @param {WebContents} contents */
async function showHTML(contents) {
  const html = '<!doctype html><meta name="viewport" content="width=device-width">' +
    '<title>Terms</title><h3>Terms of service</h3><p>...</p>';
  await contents.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
  console.log(contents.getTitle());
}
```

**Result**: The web page displays this HTML, and the console prints `Terms`.

### Adding request headers

```js
/** @param {WebContents} contents */
async function openWithToken(contents) {
  await contents.loadURL('https://example.com/account', {
    extraHeaders: 'X-Token: abc123\nAccept-Language: zh-CN',
    httpReferrer: 'https://example.com/',
  });
}
```

**Effect**: The request that loads `https://example.com/account` carries three request headers: `X-Token: abc123`, `Accept-Language: zh-CN`, and `Referer: https://example.com/`.

### Submitting a form with POST

```js
/** @param {WebContents} contents */
async function submitForm(contents) {
  const body = new TextEncoder().encode('user=ann&lang=zh');
  await contents.loadURL('https://example.com/login', {
    postData: [{ type: 'rawData', bytes: body }],
  });
}
```

**Effect**: The web page requests `https://example.com/login` with POST, the request body is `user=ann&lang=zh`, and `Content-Type` is `application/x-www-form-urlencoded`. The web page displays what the server returns.

### Giving a piece of HTML a base address

```js
/** @param {WebContents} contents */
async function showWithBase(contents) {
  const html = '<!doctype html><title>Help</title><img src="logo.png">';
  await contents.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html), {
    baseURLForDataURL: 'https://example.com/assets/',
  });
  console.log(contents.getURL());
}
```

**Result**: The web page displays this HTML, `document.baseURI` is `https://example.com/assets/`, and the `logo.png` of `<img>` resolves against it to `https://example.com/assets/logo.png`. The console prints `https://example.com/assets/`.

## Corresponding Android API

| Written as | Android |
| --- | --- |
| No options | `WebView.loadUrl(String)` |
| `extraHeaders`, `httpReferrer` | `WebView.loadUrl(String, Map<String, String>)`, with `httpReferrer` as `Referer` in the map |
| `postData` | `WebView.postUrl(String, byte[])`. Java takes only the address and the request body, so no request headers can be sent |
| `baseURLForDataURL` | `WebView.loadDataWithBaseURL(baseUrl, data, mimeType, null, historyUrl)`, where `data` is the content of the `data:` address and `historyUrl` is also the base address |

Java has no return value and the result is learned from `WebViewClient` callbacks; in JS it returns a `Promise`, and the callbacks become events on `webContents`. The names and shape of the options follow Electron's `contents.loadURL()`.

## See also

- [`loadFile()`](loadfile.md): load a local web page file
- [`did-fail-load`](did-fail-load-event.md): the error code
- [Handling load failures](../../guides/web-pages.md#handling-load-failures)
