---
type: reference
native: WKWebsiteDataStore
---

# `WKWebsiteDataStore`

**`WKWebsiteDataStore`** 表示网页使用的存储分区：cookie、`localStorage`、IndexedDB、缓存等都存放在一个 `WKWebsiteDataStore` 里。多个共享同一个 `WKWebsiteDataStore` 的 [`WKWebView`](wk-web-view.md) 共用登录状态和站点数据；用不同的实例可以隔离开（比如无痕浏览或多账号隔离）。

怎么在网页里写登录 cookie、切账号和清缓存，见指南[管理网页的登录状态](../guides/web-login.md)。

**继承关系**：`EventTarget` → `NSObject` → `WKWebsiteDataStore`

## 构造函数

不能直接用 `new` 创建（`new WKWebsiteDataStore()` 抛 `TypeError`）。通过下面的静态成员取得实例：

| 静态成员 | 说明 |
| --- | --- |
| `WKWebsiteDataStore.defaultDataStore` <small>只读</small> | 默认持久化存储分区 |
| `WKWebsiteDataStore.nonPersistentDataStore()` | 创建一个仅存内存的临时存储分区，销毁后数据不落盘 |
| `WKWebsiteDataStore.dataStoreForIdentifier(identifier)` | 按 UUID 字符串获取或创建一个独立的持久化存储分区；UUID 格式不合法抛 `TypeError` |
| `WKWebsiteDataStore.allWebsiteDataTypes()` | 返回当前系统支持的全部站点数据类型名数组 |

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `isPersistent` <small>只读</small> | 是否为持久化存储分区 |
| `httpCookieStore` <small>只读</small> | 该分区的 [`WKHTTPCookieStore`](wk-http-cookie-store.md) |
| `identifier` <small>只读</small> | 该持久化分区的 UUID 字符串；默认或临时分区为 `null` |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `removeDataOfTypes(dataTypes, options?)` | 清理 `dataTypes` 指定的站点数据；`options.modifiedSince` 可指定起始 `Date`（省略时从纪元起全部清除），返回 `Promise<void>` |

## 示例

```js
const store = WKWebsiteDataStore.nonPersistentDataStore();
const cfg = new WKWebViewConfiguration();
cfg.websiteDataStore = store;

await store.removeDataOfTypes(WKWebsiteDataStore.allWebsiteDataTypes(), {
  modifiedSince: new Date(0),
});
```

## 对应的 iOS API

`WebKit.WKWebsiteDataStore`。

## 参见

- [`WKHTTPCookieStore`](wk-http-cookie-store.md)
- [`NSHTTPCookie`](ns-http-cookie.md)
- [管理网页的登录状态](../guides/web-login.md)
