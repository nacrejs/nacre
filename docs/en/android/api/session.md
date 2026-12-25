---
type: reference
native: androidx.webkit.Profile
status: partial
---

# `Session`

**`Session`** represents a storage partition: the data a web page in a [`WebView`](web-view.md) leaves behind, such as cookies, `localStorage`, IndexedDB, and cache, is all stored in one partition. Through `Session`, the app can read and write the partition's cookies, and can also clear the data in the partition.

Each partition is a separate set of data. Web pages in the same partition share data: signing in on one web page leaves another web page in the same partition signed in too. Different partitions cannot see each other's data. Which partition a web page uses is specified with `webPreferences.partition` when the `WebView` is created, and cannot be changed afterward. For how to write a partition, see [Partitions](#partitions).

**Inheritance**: `Session` does not extend any class.

For how to write the sign-in state before opening a web page, clear data when signing out, and keep multiple accounts apart, see the guide [Managing a web page's sign-in state](../guides/web-login.md).

## Constructor

It cannot be created with `new`: `new Session()` throws `TypeError`, `Illegal constructor: Session is created by the system, not by new`.

`Session` has two entry points, and the same partition gives the same object from either entry point:

- [`session.defaultSession`](session/defaultsession.md) and [`session.fromPartition()`](session/frompartition.md) on the global object `session`. They can be used without creating a web page first.
- The web page's [`webContents.session`](web-contents/session.md): the partition this web page uses.

A `Session` object exists from its first use until the app's process ends. You can keep it anywhere, or get it again each time you use it.

## Static properties

The global object `session` doesn't need to be created and can be used at any time.

[`session.defaultSession`](session/defaultsession.md) <small>read-only</small>

The default partition. All web pages that don't write `partition` share it.

## Static methods

[`session.fromPartition()`](session/frompartition.md)

Gets a partition by its name. A partition name is written the same way as `webPreferences.partition`.

## Instance properties

| Property | Description |
| --- | --- |
| [`cookies`](session/cookies.md) <small>read-only</small> | This partition's cookies: [`get()`](session/cookies-get.md), [`set()`](session/cookies-set.md), [`remove()`](session/cookies-remove.md) |

## Instance methods

| Method | Description |
| --- | --- |
| [`isPersistent()`](session/ispersistent.md) | Whether this partition's data is still there after the app restarts. Always `true` |
| [`clearStorageData()`](session/clearstoragedata.md) | Clears the data in this partition; can clear only cookies, or only one site's |
| [`clearCache()`](session/clearcache.md) | Clears only the web pages' HTTP cache; cookies and data stored by web pages are left alone |

## Partitions

| Written as | Which set | Who uses it |
| --- | --- | --- |
| `session.defaultSession` | The default set | All web pages that don't write `partition` |
| `session.fromPartition('persist:name')` | The set for that name | Web pages whose `partition` is written with the same name |

- `session.fromPartition('')` and `session.fromPartition('persist:')` are both `session.defaultSession`.
- Partitions are all stored on the phone, and the data is still there after the app restarts.
- A partition name must have `persist:`. A name without it throws `DOMException`, with `name` `NotSupportedError`; see [`session.fromPartition()`](session/frompartition.md).
- Partitions other than the default set need the phone's Android System WebView to support multiple partitions; when it doesn't, `NotSupportedError` is likewise thrown.

> **Note**: The cookies in a partition belong only to web pages. When [`fetch`](fetch.md) sends a request it does not carry the cookies here, and does not store any here; clearing data here has nothing to do with `fetch` either.

## The WebView version on the phone

Reading cookies, deleting cookies, and clearing everything need the phone's Android System WebView to be recent enough. When it isn't, this call rejects with `DOMException`, with `name` `NotSupportedError`, and `message` says which one is missing:

| What you do | What `message` says when it's missing |
| --- | --- |
| Use a `persist:name` partition | `MULTI_PROFILE` |
| [`cookies.get()`](session/cookies-get.md), [`cookies.remove()`](session/cookies-remove.md), clearing cookies by site | `GET_COOKIE_INFO` |
| [`clearStorageData()`](session/clearstoragedata.md) without `storages` | `DELETE_BROWSING_DATA` |

Using only the default partition, and only writing cookies without reading them, is not affected. On a Pixel 6 (Android 17, WebView 157) all of these are available.

## Examples

### Writing the sign-in state before opening a web page

Starting from a blank app: write a cookie first, then open the web page, and the web page's request carries it.

```js
application.addEventListener('activitycreate', async (e) => {
  const web = new WebView();
  web.layout = { width: 'matchParent', height: 'matchParent' };
  e.activity.contentView = web;

  const cookies = session.defaultSession.cookies;
  await cookies.set({
    url: 'https://example.com/',
    name: 'token',
    value: 'abc123',
    httpOnly: true,
    expirationDate: Math.floor(Date.now() / 1000) + 7 * 24 * 3600,
  });
  await web.webContents.loadURL('https://example.com/');

  const list = await cookies.get({ url: 'https://example.com/' });
  console.log(list.map((c) => c.name + '=' + c.value).join('; '));
});
```

**Effect**

- The screen shows the web page from example.com. The request that loads it carries `token=abc123`.
- The console prints `token=abc123`.
- This cookie is set with `httpOnly`, so scripts in the web page can't see it when reading `document.cookie`.
- An expiration time is set (7 days later), and it is still there after the app restarts.

### Signing out

```js
await session.defaultSession.clearStorageData();
```

**Effect**: The default partition's cookies, cache, and data the web pages stored are all cleared. In a web page that is already open, reading `localStorage` finds nothing right away, and later requests carry no cookies.

## Corresponding Android API

| Android | JS |
| --- | --- |
| `CookieManager.getInstance()`, `WebStorage.getInstance()` | `session.defaultSession` |
| `ProfileStore.getOrCreateProfile(name)` (AndroidX `webkit`) | `session.fromPartition('persist:name')` |
| `WebViewCompat.getProfile(webView)` | `webView.webContents.session` |
| `profile.getCookieManager()` | `ses.cookies` |
| `WebStorageCompat.deleteBrowsingData()`, `deleteBrowsingDataForSite()`, `WebStorage.deleteAllData()`, `deleteOrigin()`, `CookieManager.removeAllCookies()` | `ses.clearStorageData()` |
| `webView.clearCache(true)` | `ses.clearCache()` |

The partition name is the `Profile`'s name (including the `persist:` prefix). The style follows Electron's `session`.

## See also

- [Managing a web page's sign-in state](../guides/web-login.md): writing sign-in cookies, signing out, multiple accounts, reading the cookies after a web page signs in
- [`WebView`](web-view.md): use `partition` to specify the partition when creating a web page
- [Storage partitions](web-view.md#storage-partitions)
