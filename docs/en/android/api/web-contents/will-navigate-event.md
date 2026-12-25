---
type: reference
native: "android.webkit.WebViewClient#shouldOverrideUrlLoading"
---

# `WebContents`: `will-navigate` event

The **`will-navigate`** event is dispatched when the web page itself is about to navigate to another address, before the navigation starts. If a listener calls `preventDefault()`, this navigation doesn't happen.

## Syntax

```
contents.addEventListener('will-navigate', (event) => {})
```

## Event object

[`WebContentsWillNavigateEvent`](../web-contents-will-navigate-event.md), which has three fields besides `type` and `target`:

| Field | Type | Meaning |
| --- | --- | --- |
| [`url`](../web-contents-will-navigate-event/url.md) | string | The address it is going to |
| [`hasGesture`](../web-contents-will-navigate-event/hasgesture.md) | boolean | Whether this navigation was caused by a user tap |
| [`isMainFrame`](../web-contents-will-navigate-event/ismainframe.md) | boolean | Always `true`. Navigation inside an `<iframe>` doesn't dispatch this event |

**It can be canceled**: `cancelable` is `true`. After `preventDefault()` is called, the web page stays where it is, no loading events are dispatched, and `isLoading()` is still `false`. If a listener throws an exception, it counts as not having blocked, and the navigation happens as usual.

The event is dispatched at the moment the system asks "should it navigate", and whether to allow it is decided at the moment the listener **returns**. Calling `preventDefault()` after an `await` has no effect. When you need an asynchronous check, block first, and call [`loadURL()`](loadurl.md) yourself once the check is done; see [Checking something before deciding whether to allow navigation](../../guides/web-pages.md#checking-first-before-deciding-whether-to-allow).

## When it is dispatched

It is dispatched only for navigation of **the main document that the web page itself started**.

| Case | Dispatched? |
| --- | --- |
| The user taps a link | Yes |
| A script in the web page changes `location` | Yes |
| A form is submitted (`GET`), with `url` carrying the form's values | Yes |
| A script in the web page calls `location.reload()`, with `url` being the current address | Yes |
| A `tel:` link or a custom-scheme link (such as `myapp://`), with `url` given as is | Yes |
| A script in the web page calls `history.back()` / `forward()` | No |
| The app calls `loadURL()`, `loadFile()`, `reload()`, `navigationHistory.goBack()` / `goForward()` / `goToOffset()` / `goToIndex()` | No |
| Only the part after `#` changes | No |
| Navigation inside an `<iframe>` | No |
| A server redirect (301, 302) | No. It is dispatched once, for the address before the redirect |

`url` comes from the web page and is untrusted input; check it before acting on it.

## Examples

### Allowing navigation only to your own domain

```js
/** @param {WebContents} contents */
function stayOnSite(contents) {
  contents.addEventListener('will-navigate', (e) => {
    if (!e.url.startsWith('https://my.app/')) {
      e.preventDefault();
      console.log('Blocked', e.url);
    }
  });
}
```

**Effect**

- The web page tries to navigate to `https://other.site/`: the console prints `Blocked https://other.site/`, the web page stays where it is, and no loading event is dispatched.
- It navigates to an address under `https://my.app/`: the navigation happens as usual.

### Handling phone links

```js
/** @param {WebContents} contents */
function handleTel(contents) {
  contents.addEventListener('will-navigate', (e) => {
    if (e.url.startsWith('tel:')) {
      e.preventDefault();
      application.openURL(e.url);
    }
  });
}
```

**Effect**: When a `tel:10086` link is tapped, `e.url` is `tel:10086`, the web page stays where it is, and `did-fail-load` isn't dispatched. The address is handed to the system, and the system opens the dialer.

## Corresponding Android API

`WebViewClient.shouldOverrideUrlLoading(WebView, WebResourceRequest)`: returning `true` corresponds to `e.preventDefault()`. `e.url` is `request.getUrl()`, and `e.hasGesture` is `request.hasGesture()`. The event name follows Electron's `will-navigate`.

## See also

- [`WebContentsWillNavigateEvent`](../web-contents-will-navigate-event.md)
- [Allowing the web page to navigate only within your own domain](../../guides/web-pages.md#only-letting-the-page-go-to-your-own-domain)
- [Handling phone and custom-scheme links](../../guides/web-pages.md#handling-phone-and-custom-protocol-links)
