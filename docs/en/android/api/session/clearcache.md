---
type: reference
native: "android.webkit.WebView#clearCache"
---

# `Session`: `clearCache()` method

The **`clearCache()`** method clears the web pages' HTTP cache: the copies of files the web pages have loaded, in memory and stored on the phone. Cookies and data stored by web pages (`localStorage`, IndexedDB, and so on) are left alone.

## Syntax

```
clearCache()
```

### Parameters

None.

### Return value

A `Promise` that fulfills with `undefined` once clearing is done.

No `WebView` needs to be created first: it can be called directly on `session.defaultSession` and on a partition from `session.fromPartition()`.

### Exceptions

None.

## Description

> **Note**: What gets cleared may be more than this partition's cache. Android's documentation describes the web pages' HTTP cache as shared by the whole app, so calling `clearCache()` on one partition may clear the cache of other partitions too.

To clear cookies and data stored by web pages along with it, use [`clearStorageData()`](clearstoragedata.md).

## Examples

```js
await session.defaultSession.clearCache();
console.log('Cache cleared');
```

**Effect**: The console prints `Cache cleared`. The next time a web page loads, files that were cached before are fetched from the server again.

## Corresponding Android API

`WebView.clearCache(true)`. Java can only call it on a `WebView`, and the argument `true` means also clearing the files stored on the phone; here it is called on a partition, needs no web page, and always clears the files stored on the phone too. The name follows Electron's `ses.clearCache()`.

## See also

- [`clearStorageData()`](clearstoragedata.md): clear cookies, cache, and data stored by web pages
- [`Session`](../session.md)
