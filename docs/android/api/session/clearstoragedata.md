---
type: reference
native: "androidx.webkit.WebStorageCompat#deleteBrowsingData"
---

# `Session`：`clearStorageData()` 方法

**`clearStorageData()`** 方法清掉这个分区里的数据：cookie、缓存、网页存的数据（`localStorage`、IndexedDB 这些）。可以只清 cookie，也可以只清某一个站点的。

## 语法

```
clearStorageData()
clearStorageData({ origin, storages })
```

### 参数

**`options.origin`**

可选，字符串，按 `String()` 转换，比如 `'https://example.com'`。给了就只清这个站点的。不传 `storages` 和清 `'cookies'` 时只看主机名（忽略协议和端口）；写 `'indexdb'` 等网页存的数据时保留端口。

**`options.storages`**

可选，字符串的数组（或者别的可迭代对象），要清哪几类。不给就全清。能写的名字：

| 名字 | 清什么 |
| --- | --- |
| `'cookies'` | cookie |
| `'localstorage'`、`'indexdb'`、`'cachestorage'`、`'filesystem'`、`'serviceworkers'` | 网页存的数据。不给 `origin` 时这几类系统分不开，写了其中任何一个都会一起清；给了 `origin` 时不能带 `'localstorage'`（会以 `NotSupportedError` 拒绝，按站点清 `localStorage` 要不传 `storages`） |
| `'shadercache'` | 什么都不清，认这个名字只是不报错 |

整个 options 是 `null` 或 `undefined` 时等于空对象；值是 `undefined` 的成员当作没给。

### 返回值

一个 `Promise`，兑现成 `undefined`。各种组合清的范围和什么时候兑现：

| 写法 | 清什么 | 兑现的时候 |
| --- | --- | --- |
| 不给 `storages`，不给 `origin` | 这个分区的 cookie、缓存和网页存的数据全部 | 清完了。已经打开的网页里马上读 `localStorage` 就读不到 |
| 不给 `storages`，给了 `origin` | 这个站点的 cookie、缓存和网页存的数据（含 `localStorage`、带端口的来源）。范围按可注册的域名算：`a.example.com` 会连 `example.com` 和它下面别的子域名的一起清 | 清完了 |
| `storages` 里有 `'cookies'`，不给 `origin` | 这个分区的全部 cookie | 清完了 |
| `storages` 里有 `'cookies'`，给了 `origin` | 发往这个主机（`https` 和 `http`）的请求会带上的 cookie，包括写在上级域名上的。别的站点的不动 | 清完了 |
| `storages` 里有网页存的那几类，不给 `origin` | 这个分区里网页存的全部数据 | 可能还没清完：已经打开的网页里马上读还是旧值，一秒之内变成读不到；重新加载之后读不到 |
| `storages` 里有网页存的其余几类（不含 `'localstorage'`），给了 `origin` | `https://` 和 `http://`（含端口，比如 `http://127.0.0.1:47831`）这两个来源的数据 | 同上 |

`storages` 是空数组时什么都不清。

### 异常

不当场抛，都是 `Promise` 被拒绝：

**`TypeError`**

- `storages` 不是数组：`clearStorageData: storages must be an array, got "cookies"`，最后是传进来的值。
- `storages` 里有不认识的名字：`clearStorageData: storages has no value "bogus"; expected one of: cookies / localstorage / indexdb / serviceworkers / cachestorage / filesystem / shadercache`。
- `origin` 不是合法的地址，或者没有主机名：`clearStorageData: the origin is invalid`。

**`DOMException`**

`name` 是 `NotSupportedError`：

- 同时给了 `origin` 和 `'localstorage'`：`clearStorageData: clearing localStorage by origin is not supported on Android; omit storages to clear all site data`。按站点清 `localStorage` 要不传 `storages`（会连同 cookie 和缓存一起清）。
- 不给 `storages`，手机上的 Android System WebView 太旧：`clearStorageData: clearing everything needs a newer Android System WebView (DELETE_BROWSING_DATA)`。
- `storages` 里有 `'cookies'` 又给了 `origin`，WebView 太旧：`clearStorageData: reading cookies needs a newer Android System WebView (GET_COOKIE_INFO)`。

## 示例

### 退出登录

```js
/** @param {WebContents} contents */
async function logout(contents) {
  await contents.session.clearStorageData();
  contents.reload();
}
```

**效果**：这张网页所在分区的 cookie、缓存和网页存的数据全部清掉，网页重新加载，这一次的请求不带 cookie。

### 只清一个站点的 cookie

```js
const ses = session.fromPartition('persist:shop');
await ses.clearStorageData({ origin: 'https://a.example.com', storages: ['cookies'] });
```

**效果**：`persist:shop` 分区里发往 `a.example.com` 的请求会带上的 cookie 删掉了，别的站点的 cookie、所有网页存的数据都还在。

## 对应的 Android API

| 写法 | Android |
| --- | --- |
| 不给 `storages` | AndroidX `webkit` 的 `WebStorageCompat.deleteBrowsingData()`；给了 `origin` 是 `deleteBrowsingDataForSite()`。要手机上的 WebView 支持 `WebViewFeature.DELETE_BROWSING_DATA` |
| `'cookies'`，不给 `origin` | `CookieManager.removeAllCookies()` |
| `'cookies'`，给了 `origin` | 用 `CookieManagerCompat.getCookieInfo()` 读出来，再用 `CookieManager.setCookie()` 写一条已经过期的盖掉 |
| 网页存的那几类 | `WebStorage.deleteAllData()`；给了 `origin` 是 `WebStorage.deleteOrigin()`，`https://` 和 `http://` 各一次 |

默认分区用系统的单例，别的分区用 `Profile.getCookieManager()` 和 `Profile.getWebStorage()`。写法照 Electron 的 `ses.clearStorageData()`。

## 参见

- [退出登录](../../guides/web-login.md#退出登录)
- [`cookies.remove()`](cookies-remove.md)：只删一条
- [`Session`](../session.md)
