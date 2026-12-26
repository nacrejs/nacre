# 管理网页的登录状态

这一篇讲怎么用原生 [`WKWebsiteDataStore`](../api/wk-website-data-store.md)、[`WKHTTPCookieStore`](../api/wk-http-cookie-store.md) 和 [`NSHTTPCookie`](../api/ns-http-cookie.md) 管理 [`WKWebView`](../api/wk-web-view.md) 的登录状态：提前写入 cookie、读取已保存的 cookie、监听变化、退出登录时清数据，以及按账号或无痕模式隔离存储分区。

## 推荐的做法

- **打开网页前先写入 cookie。** 把 cookie 放进 `store.httpCookieStore` 之后再调用 `web.loadRequest()`，网页的首次请求就会带上它。
- **退出登录时清除全部站点数据。** 用 `store.removeDataOfTypes(WKWebsiteDataStore.allWebsiteDataTypes())` 同时清理 cookie、`localStorage`、IndexedDB 和缓存。
- **按需求选择存储分区。** 默认持久分区是 `WKWebsiteDataStore.defaultDataStore`；临时无痕模式用 `WKWebsiteDataStore.nonPersistentDataStore()`；多账号各自独立持久化时用 `WKWebsiteDataStore.dataStoreForIdentifier(uuid)`。

## 写入与读取 cookie

```js
const jar = WKWebsiteDataStore.defaultDataStore.httpCookieStore;
await jar.setCookie(new NSHTTPCookie({
  name: 'token',
  value: 'abc123',
  domain: 'example.com',
  path: '/',
  secure: true,
  expiresDate: new Date(Date.now() + 7 * 24 * 3600 * 1000),
}));

const cookies = await jar.getAllCookies();
console.log(cookies.map((c) => c.name + '=' + c.value));
```

## 监听 cookie 变化与删除单条 cookie

```js
jar.addEventListener('change', () => {
  console.log('cookie store updated');
});

const list = await jar.getAllCookies();
for (const c of list) {
  if (c.name === 'token') await jar.deleteCookie(c);
}
```

## 隔离存储分区与清理数据

无痕模式或按账号隔离时，把对应的 `WKWebsiteDataStore` 赋给 `WKWebViewConfiguration.websiteDataStore`：

```js
const config = new WKWebViewConfiguration();
config.websiteDataStore = WKWebsiteDataStore.nonPersistentDataStore();
const privateWeb = new WKWebView(config);

// Or persistent per-account storage (requires a valid UUID string):
const accountConfig = new WKWebViewConfiguration();
accountConfig.websiteDataStore = WKWebsiteDataStore.dataStoreForIdentifier(
  '11111111-2222-4333-8444-555555555555',
);
const accountWeb = new WKWebView(accountConfig);

// Clear all site data on logout:
await accountWeb.configuration.websiteDataStore.removeDataOfTypes(
  WKWebsiteDataStore.allWebsiteDataTypes(),
  { modifiedSince: new Date(0) },
);
accountWeb.reload();
```
