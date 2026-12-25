---
type: reference
native: WKWebsiteDataStore
---

# `WKWebsiteDataStore`

**`WKWebsiteDataStore`** represents a storage partition for web pages: cookies, `localStorage`, IndexedDB, caches, and other website data live inside a `WKWebsiteDataStore`. Multiple [`WKWebView`](wk-web-view.md) instances using the same store share cookies and site data, while separate stores isolate them (for private browsing or multi-account isolation).

For managing sign-in state, switching accounts, and clearing storage, see [Managing web page sign-in state](../guides/web-login.md).

**Inheritance**: `EventTarget` → `NSObject` → `WKWebsiteDataStore`

## Constructor

Cannot be constructed with `new` (`new WKWebsiteDataStore()` throws `TypeError`). Obtain an instance through the static members below:

| Static member | Description |
| --- | --- |
| `WKWebsiteDataStore.defaultDataStore` <small>read-only</small> | The default persistent data store |
| `WKWebsiteDataStore.nonPersistentDataStore()` | Creates an in-memory, non-persistent data store |
| `WKWebsiteDataStore.dataStoreForIdentifier(identifier)` | Returns or creates a persistent store identified by a UUID string; invalid UUID throws `TypeError` |
| `WKWebsiteDataStore.allWebsiteDataTypes()` | Returns an array of all supported website data type strings |

## Instance properties

| Property | Description |
| --- | --- |
| `isPersistent` <small>read-only</small> | Whether the store persists data to disk |
| `httpCookieStore` <small>read-only</small> | The [`WKHTTPCookieStore`](wk-http-cookie-store.md) for this data store |
| `identifier` <small>read-only</small> | The UUID string for an identifier-backed store, or `null` for the default and non-persistent stores |

## Instance methods

| Method | Description |
| --- | --- |
| `removeDataOfTypes(dataTypes, options?)` | Removes website data of `dataTypes`; `options.modifiedSince` sets the cutoff `Date` (defaults to epoch), returning `Promise<void>` |

## Examples

```js
const store = WKWebsiteDataStore.nonPersistentDataStore();
const cfg = new WKWebViewConfiguration();
cfg.websiteDataStore = store;

await store.removeDataOfTypes(WKWebsiteDataStore.allWebsiteDataTypes(), {
  modifiedSince: new Date(0),
});
```

## Corresponding iOS API

`WebKit.WKWebsiteDataStore`.

## See also

- [`WKHTTPCookieStore`](wk-http-cookie-store.md)
- [`NSHTTPCookie`](ns-http-cookie.md)
- [Managing web page sign-in state](../guides/web-login.md)
