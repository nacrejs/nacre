# 管理网页的登录状态

这一篇讲怎么用原生 [`CookieManager`](../api/cookie-manager.md) 与 [`WebStorage`](../api/web-storage.md) 管理 [`WebView`](../api/web-view.md) 的登录态：在加载页面前写入 cookie、读取网页登录后的 cookie、以及退出登录时清理 cookie 和本地存储。

## 推荐的做法

- **在 `loadUrl()` 之前先写入登录 cookie。** 确保在 `CookieManager` 完成写回之后再发起首屏加载，网页首次请求就能带上凭证。
- **使用完毕或退出时调用 `flush()` 确保持久化。**
- **退出登录时同时清掉 cookie 与 Web Storage。** 只删登录 cookie 不会自动清空页面留在 `localStorage` 或 IndexedDB 里的数据。

## 写入与读取 cookie

```js
const cm = CookieManager.getInstance();
cm.setAcceptCookie(true);
cm.setAcceptThirdPartyCookies(web, false);

cm.setCookie('https://my.app/', 'token=abc123; Path=/; Secure; HttpOnly', (accepted) => {
  if (!accepted) return;
  cm.flush();
  web.loadUrl('https://my.app/');
});
```

页面跳转后读取当前 cookie：

```js
web.addEventListener('pagefinished', (ev) => {
  const header = CookieManager.getInstance().getCookie(ev.url);
  console.log('当前 cookie:', header);
});
```

## 退出登录与清理存储

```js
const cm = CookieManager.getInstance();
cm.removeAllCookies(() => {
  cm.flush();
  WebStorage.getInstance().deleteOrigin('https://my.app');
  web.clearCache(true);
  web.clearHistory();
  web.reload();
});
```
