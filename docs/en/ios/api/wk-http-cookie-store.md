---
type: reference
native: WKHTTPCookieStore
---

# `WKHTTPCookieStore`

**`WKHTTPCookieStore`** manages the HTTP cookies inside a [`WKWebsiteDataStore`](wk-website-data-store.md), accessed via `store.httpCookieStore`. Each entry is an [`NSHTTPCookie`](ns-http-cookie.md).

**Inheritance**: `EventTarget` → `NSObject` → `WKHTTPCookieStore`

## Constructor

Cannot be constructed with `new` (`new WKHTTPCookieStore()` throws `TypeError`). Obtain an instance from [`WKWebsiteDataStore.httpCookieStore`](wk-website-data-store.md).

## Instance methods

| Method | Description |
| --- | --- |
| `getAllCookies()` | Reads all cookies in this store asynchronously, returning `Promise<NSHTTPCookie[]>` |
| `setCookie(cookie)` | Sets an [`NSHTTPCookie`](ns-http-cookie.md), returning `Promise<void>`; rejects with `TypeError` if `cookie` is not an `NSHTTPCookie` |
| `deleteCookie(cookie)` | Deletes an [`NSHTTPCookie`](ns-http-cookie.md), returning `Promise<void>`; rejects with `TypeError` if `cookie` is not an `NSHTTPCookie` |

## Events

| Event | Event class | When it fires |
| --- | --- | --- |
| `change` | [`Event`](event.md) | Fires when cookies in the store change |

## Examples

```js
const jar = WKWebsiteDataStore.defaultDataStore.httpCookieStore;
jar.addEventListener('change', () => {
  console.log('cookies changed');
});

await jar.setCookie(new NSHTTPCookie({
  name: 'token',
  value: 'abc123',
  domain: 'example.com',
  path: '/',
  secure: true,
}));
const all = await jar.getAllCookies();
console.log(all.map((c) => c.name));
```

## Corresponding iOS API

`WebKit.WKHTTPCookieStore`, `WKHTTPCookieStoreObserver`.

## See also

- [`NSHTTPCookie`](ns-http-cookie.md)
- [`WKWebsiteDataStore`](wk-website-data-store.md)
- [Managing web page sign-in state](../guides/web-login.md)
