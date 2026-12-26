---
type: reference
native: WKHTTPCookieStore
---

# `WKHTTPCookieStore`

**`WKHTTPCookieStore`** 表示一个 [`WKWebsiteDataStore`](wk-website-data-store.md) 里的全部 HTTP cookie，从 `store.httpCookieStore` 读出。读写使用的是 [`NSHTTPCookie`](ns-http-cookie.md)。

**继承关系**：`EventTarget` → `NSObject` → `WKHTTPCookieStore`

## 构造函数

不能直接用 `new` 创建（`new WKHTTPCookieStore()` 抛 `TypeError`）。通过 [`WKWebsiteDataStore.httpCookieStore`](wk-website-data-store.md) 获取。

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `getAllCookies()` | 异步读取该存储里的全部 cookie，返回 `Promise<NSHTTPCookie[]>` |
| `setCookie(cookie)` | 写入一条 [`NSHTTPCookie`](ns-http-cookie.md)，返回 `Promise<void>`；参数不是 `NSHTTPCookie` 时 reject `TypeError` |
| `deleteCookie(cookie)` | 删除一条 [`NSHTTPCookie`](ns-http-cookie.md)，返回 `Promise<void>`；参数不是 `NSHTTPCookie` 时 reject `TypeError` |

## 事件

| 事件 | 事件类 | 什么时候派发 |
| --- | --- | --- |
| `change` | [`Event`](event.md) | 储存里的 cookie 发生变化时派发 |

## 示例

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

## 对应的 iOS API

`WebKit.WKHTTPCookieStore`、`WKHTTPCookieStoreObserver`。

## 参见

- [`NSHTTPCookie`](ns-http-cookie.md)
- [`WKWebsiteDataStore`](wk-website-data-store.md)
- [管理网页的登录状态](../guides/web-login.md)
