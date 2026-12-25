---
type: reference
native: "androidx.webkit.WebStorageCompat#deleteBrowsingData"
---

# `Session`: `clearStorageData()` method

The **`clearStorageData()`** method clears the data in this partition: cookies, cache, and the data web pages stored (`localStorage`, IndexedDB, and so on). It can clear only cookies, or only one site's.

## Syntax

```
clearStorageData()
clearStorageData({ origin, storages })
```

### Parameters

**`options.origin`**

Optional, a string, converted with `String()`, such as `'https://example.com'`. If given, only this site's data is cleared. When `storages` is omitted or clearing `'cookies'`, only the host name is used (scheme and port are ignored); when clearing web storage such as `'indexdb'`, the port is kept.

**`options.storages`**

Optional, an array of strings (or another iterable): which kinds to clear. If omitted, everything is cleared. The names you can write:

| Name | What it clears |
| --- | --- |
| `'cookies'` | Cookies |
| `'localstorage'`, `'indexdb'`, `'cachestorage'`, `'filesystem'`, `'serviceworkers'` | Data web pages stored. Without `origin`, the system can't separate these kinds and clears them together; with `origin`, `'localstorage'` cannot be included (it rejects with `NotSupportedError`; to clear a site's `localStorage`, omit `storages`) |
| `'shadercache'` | Clears nothing; the name is accepted only so that it doesn't report an error |

When the whole options is `null` or `undefined` it is the same as an empty object; a member whose value is `undefined` counts as not given.

### Return value

A `Promise` that fulfills with `undefined`. What each combination clears and when it fulfills:

| Written as | What it clears | When it fulfills |
| --- | --- | --- |
| No `storages`, no `origin` | All of this partition's cookies, cache, and data web pages stored | Once cleared. Reading `localStorage` right away in a web page that is already open finds nothing |
| No `storages`, `origin` given | This site's cookies, cache, and data web pages stored (including `localStorage` and origins with a port). The scope is counted by registrable domain: `a.example.com` also clears `example.com` and its other subdomains | Once cleared |
| `storages` contains `'cookies'`, no `origin` | All of this partition's cookies | Once cleared |
| `storages` contains `'cookies'`, `origin` given | The cookies that requests sent to this host (`https` and `http`) would carry, including ones written on a parent domain. Other sites' are untouched | Once cleared |
| `storages` contains the kinds web pages store, no `origin` | All the data web pages stored in this partition | May not be finished yet: reading right away in a web page that is already open still gives the old value, and within a second it becomes unreadable; after a reload it is unreadable |
| `storages` contains the other kinds web pages store (except `'localstorage'`), `origin` given | Data for the two origins `https://` and `http://` (preserving any port, such as `http://127.0.0.1:47831`) | Same as above |

When `storages` is an empty array, nothing is cleared.

### Exceptions

None are thrown on the spot; the `Promise` is rejected:

**`TypeError`**

- `storages` is not an array: `clearStorageData: storages must be an array, got "cookies"`, ending with the value passed in.
- `storages` contains a name that isn't recognized: `clearStorageData: storages has no value "bogus"; expected one of: cookies / localstorage / indexdb / serviceworkers / cachestorage / filesystem / shadercache`.
- `origin` is not a valid URL, or has no host name: `clearStorageData: the origin is invalid`.

**`DOMException`**

`name` is `NotSupportedError`:

- Both `origin` and `'localstorage'` are given: `clearStorageData: clearing localStorage by origin is not supported on Android; omit storages to clear all site data`. To clear a site's `localStorage`, omit `storages` (which clears its cookies and cache as well).
- No `storages`, and the Android System WebView on the phone is too old: `clearStorageData: clearing everything needs a newer Android System WebView (DELETE_BROWSING_DATA)`.
- `storages` contains `'cookies'` and `origin` is given, and the WebView is too old: `clearStorageData: reading cookies needs a newer Android System WebView (GET_COOKIE_INFO)`.

## Examples

### Signing out

```js
/** @param {WebContents} contents */
async function logout(contents) {
  await contents.session.clearStorageData();
  contents.reload();
}
```

**Effect**: All of the cookies, cache, and data web pages stored in this web page's partition are cleared, the web page reloads, and this time the request carries no cookies.

### Clearing only one site's cookies

```js
const ses = session.fromPartition('persist:shop');
await ses.clearStorageData({ origin: 'https://a.example.com', storages: ['cookies'] });
```

**Effect**: The cookies in the `persist:shop` partition that requests sent to `a.example.com` would carry are deleted; other sites' cookies and all the data web pages stored are still there.

## Corresponding Android API

| Written as | Android |
| --- | --- |
| No `storages` | `WebStorageCompat.deleteBrowsingData()` in AndroidX `webkit`; with `origin` given it is `deleteBrowsingDataForSite()`. Needs the phone's WebView to support `WebViewFeature.DELETE_BROWSING_DATA` |
| `'cookies'`, no `origin` | `CookieManager.removeAllCookies()` |
| `'cookies'`, `origin` given | Read them with `CookieManagerCompat.getCookieInfo()`, then overwrite each with an already expired one using `CookieManager.setCookie()` |
| The kinds web pages store | `WebStorage.deleteAllData()`; with `origin` given it is `WebStorage.deleteOrigin()`, once each for `https://` and `http://` |

The default partition uses the system's singletons; other partitions use `Profile.getCookieManager()` and `Profile.getWebStorage()`. The style follows Electron's `ses.clearStorageData()`.

## See also

- [Signing out](../../guides/web-login.md#signing-out)
- [`cookies.remove()`](cookies-remove.md): delete just one
- [`Session`](../session.md)
