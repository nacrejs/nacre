---
type: reference
native: android.webkit.CookieManager
---

# `CookieManager`

**`CookieManager`** manages the shared cookie store used by all [`WebView`](web-view.md) instances in the app. Obtain the singleton with `CookieManager.getInstance()`.

See [Managing a web page's sign-in state](../guides/web-login.md) for pre-populating sign-in cookies and clearing state on sign-out.

## Constructor

Cannot be constructed with `new` (`TypeError`). Obtain the singleton via `CookieManager.getInstance()`.

## Static methods

| Method | Description |
| --- | --- |
| `getInstance()` | Returns the singleton `CookieManager` instance |

## Instance methods

| Method | Description |
| --- | --- |
| `acceptCookie()` | Returns whether cookies are enabled |
| `setAcceptCookie(accept)` | Enables or disables cookies globally |
| `acceptThirdPartyCookies(webview)` | Returns whether `webview` accepts third-party cookies |
| `setAcceptThirdPartyCookies(webview, accept)` | Enables or disables third-party cookies for `webview` |
| `setCookie(url, value, callback?)` | Sets a `Set-Cookie` formatted value for `url`; optionally invokes `callback(accepted)` |
| `getCookie(url)` | Returns the `Cookie` header string for `url`, or `null` if none |
| `removeSessionCookies(callback?)` | Asynchronously removes session cookies, calling `callback(removed)` |
| `removeAllCookies(callback?)` | Asynchronously removes all cookies, calling `callback(removed)` |
| `hasCookies()` | Returns whether any cookies are stored |
| `flush()` | Flushes in-memory cookie changes to persistent storage |

## Examples

```js
const cm = CookieManager.getInstance();
cm.setAcceptCookie(true);
cm.setCookie('https://example.com', 'token=abc123; Path=/; Secure', (ok) => {
  if (ok) {
    cm.flush();
    console.log(cm.getCookie('https://example.com'));
  }
});
```

## Corresponding Android API

`android.webkit.CookieManager`.

## See also

- [`WebStorage`](web-storage.md)
- [Managing a web page's sign-in state](../guides/web-login.md)
