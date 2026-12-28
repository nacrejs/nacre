---
type: reference
native: android.webkit.WebStorage
---

# `WebStorage`

**`WebStorage`** manages per-origin offline storage (`localStorage`, IndexedDB, etc.) used by [`WebView`](web-view.md). Obtain the singleton with `WebStorage.getInstance()`.

## Constructor

Cannot be constructed with `new` (`TypeError`).

## Static methods

| Method | Description |
| --- | --- |
| `getInstance()` | Returns the singleton `WebStorage` instance |

## Instance methods

| Method | Description |
| --- | --- |
| `getOrigins(callback)` | Asynchronously retrieves origins with stored data as `Record<string, { origin, quota, usage }>` |
| `getQuotaForOrigin(origin, callback)` | Asynchronously retrieves the storage quota in bytes for `origin` |
| `getUsageForOrigin(origin, callback)` | Asynchronously retrieves the current storage usage in bytes for `origin` |
| `deleteOrigin(origin)` | Clears storage data for `origin` |
| `deleteAllData()` | Clears all Web Storage data across all origins |

## Examples

```js
const storage = WebStorage.getInstance();
storage.getOrigins((origins) => {
  for (const origin of Object.keys(origins)) {
    console.log(origin, origins[origin].usage, '/', origins[origin].quota);
  }
});
```

## Corresponding Android API

`android.webkit.WebStorage`.

## See also

- [`CookieManager`](cookie-manager.md)
- [Managing a web page's sign-in state](../guides/web-login.md)
