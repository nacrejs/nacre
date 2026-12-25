---
type: reference
native: androidx.webkit.Profile
status: partial
---

# `Session`

**`Session`** 表示一个存储分区：[`WebView`](web-view.md) 里的网页留下的 cookie、`localStorage`、IndexedDB、缓存这些数据都存在某一个分区里。通过 `Session`，App 可以读写这个分区的 cookie，也可以把分区里的数据清掉。

每个分区是独立的一份数据。同一个分区里的网页共享数据：在一张网页里登录，同分区的另一张网页也是登录状态。不同分区之间互相看不到数据。网页用哪个分区，在建 `WebView` 时用 `webPreferences.partition` 指定，之后不能改。分区的写法见[分区](#分区)。

**继承关系**：`Session` 不继承任何类。

怎么在打开网页之前写好登录状态、退出登录时清数据、多个账号分开存，见指南[管理网页的登录状态](../guides/web-login.md)。

## 构造函数

不能用 `new` 创建：`new Session()` 抛 `TypeError`，`Illegal constructor: Session is created by the system, not by new`。

`Session` 有两个入口，同一个分区从哪个入口拿到的都是同一个对象：

- 全局对象 `session` 上的 [`session.defaultSession`](session/defaultsession.md) 和 [`session.fromPartition()`](session/frompartition.md)。不需要先建网页就可以用。
- 网页的 [`webContents.session`](web-contents/session.md)：这张网页使用的那个分区。

`Session` 对象从第一次用到起一直存在到 App 的进程结束，可以保存在任何地方，也可以每次用的时候重新取。

## 静态属性

全局对象 `session` 不用建，任何时候都能用。

[`session.defaultSession`](session/defaultsession.md) <small>只读</small>

默认分区。所有没写 `partition` 的网页共用它。

## 静态方法

[`session.fromPartition()`](session/frompartition.md)

按分区名拿到一个分区。分区名和 `webPreferences.partition` 是同一种写法。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| [`cookies`](session/cookies.md) <small>只读</small> | 这个分区的 cookie：[`get()`](session/cookies-get.md)、[`set()`](session/cookies-set.md)、[`remove()`](session/cookies-remove.md) |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| [`isPersistent()`](session/ispersistent.md) | 这个分区的数据在 App 重启之后还在不在。总是 `true` |
| [`clearStorageData()`](session/clearstoragedata.md) | 清掉这个分区里的数据，可以只清 cookie、只清某一个站点的 |
| [`clearCache()`](session/clearcache.md) | 只清网页的 HTTP 缓存，cookie 和网页存的数据不动 |

## 分区

| 写法 | 是哪一份 | 谁在用 |
| --- | --- | --- |
| `session.defaultSession` | 默认的那一份 | 所有没写 `partition` 的网页 |
| `session.fromPartition('persist:名字')` | 名字对应的那一份 | `partition` 写了同一个名字的网页 |

- `session.fromPartition('')` 和 `session.fromPartition('persist:')` 都是 `session.defaultSession`。
- 分区都存在手机上，App 重启之后数据还在。
- 分区名必须带 `persist:`。不带的抛 `DOMException`，`name` 是 `NotSupportedError`，见 [`session.fromPartition()`](session/frompartition.md)。
- 默认的那一份以外的分区要手机上的 Android System WebView 支持多个分区；不支持时同样抛 `NotSupportedError`。

> **注意**：分区里的 cookie 只属于网页。[`fetch`](fetch.md) 发请求时不带这里的 cookie，也不往这里存；在这里清数据也和 `fetch` 无关。

## 手机上的 WebView 版本

读 cookie、删 cookie、全部清掉这几样要手机上的 Android System WebView 足够新。不够新时这一次调用以 `DOMException` 拒绝，`name` 是 `NotSupportedError`，`message` 里写着缺的是哪一样：

| 做什么 | 缺的时候 `message` 里写的 |
| --- | --- |
| 用 `persist:名字` 的分区 | `MULTI_PROFILE` |
| [`cookies.get()`](session/cookies-get.md)、[`cookies.remove()`](session/cookies-remove.md)、按站点清 cookie | `GET_COOKIE_INFO` |
| 不给 `storages` 的 [`clearStorageData()`](session/clearstoragedata.md) | `DELETE_BROWSING_DATA` |

只用默认分区、只写 cookie、不读的，不受影响。Pixel 6（Android 17，WebView 157）上这几样都有。

## 示例

### 打开网页之前写好登录状态

从空白 App 开始：先写一条 cookie，再打开网页，网页的请求就带着它。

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

**效果**

- 屏幕上显示 example.com 的网页。加载它的请求带着 `token=abc123`。
- 控制台输出 `token=abc123`。
- 这条 cookie 设了 `httpOnly`，网页里的脚本读 `document.cookie` 看不到它。
- 设了过期时间（7 天后），App 重启之后它还在。

### 退出登录

```js
await session.defaultSession.clearStorageData();
```

**效果**：默认分区的 cookie、缓存和网页存的数据全部清掉。已经打开的网页里读 `localStorage` 当场就读不到了，再发请求也不带 cookie。

## 对应的 Android API

| Android | JS |
| --- | --- |
| `CookieManager.getInstance()`、`WebStorage.getInstance()` | `session.defaultSession` |
| `ProfileStore.getOrCreateProfile(name)`（AndroidX `webkit`） | `session.fromPartition('persist:name')` |
| `WebViewCompat.getProfile(webView)` | `webView.webContents.session` |
| `profile.getCookieManager()` | `ses.cookies` |
| `WebStorageCompat.deleteBrowsingData()`、`deleteBrowsingDataForSite()`、`WebStorage.deleteAllData()`、`deleteOrigin()`、`CookieManager.removeAllCookies()` | `ses.clearStorageData()` |
| `webView.clearCache(true)` | `ses.clearCache()` |

分区名就是 `Profile` 的名字（连同 `persist:` 前缀）。写法照 Electron 的 `session`。

## 参见

- [管理网页的登录状态](../guides/web-login.md)：写登录 cookie、退出登录、多账号、读网页登录后的 cookie
- [`WebView`](web-view.md)：建网页时用 `partition` 指定分区
- [存储分区](web-view.md#存储分区)
