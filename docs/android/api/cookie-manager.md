---
type: reference
native: android.webkit.CookieManager
---

# `CookieManager`

**`CookieManager`** 管理 App 内所有 [`WebView`](web-view.md) 共享的系统 cookie 存储。通过静态方法 `CookieManager.getInstance()` 获取全局单例。

怎么用它预先注入登录态、退出登录时清掉 cookie，见指南[管理网页的登录状态](../guides/web-login.md)。

## 构造函数

不能用 `new` 创建，调用 `new CookieManager()` 抛 `TypeError`。通过 `CookieManager.getInstance()` 获取。

## 静态方法

| 方法 | 说明 |
| --- | --- |
| `getInstance()` | 返回全局唯一的 `CookieManager` 实例 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `acceptCookie()` | 返回是否允许保存和发送 cookie |
| `setAcceptCookie(accept)` | 全局开启或关闭 cookie |
| `acceptThirdPartyCookies(webview)` | 返回指定 `WebView` 是否接受第三方 cookie |
| `setAcceptThirdPartyCookies(webview, accept)` | 为指定 `WebView` 开关第三方 cookie |
| `setCookie(url, value, callback?)` | 为 `url` 设置一条 `Set-Cookie` 格式字符串；可选传入回调 `(accepted) => void` |
| `getCookie(url)` | 返回发往 `url` 的请求将携带的 `Cookie` 请求头字符串；没有时返回 `null` |
| `removeSessionCookies(callback?)` | 异步清除所有会话 cookie，完成后调 `callback(removed)` |
| `removeAllCookies(callback?)` | 异步清除所有 cookie，完成后调 `callback(removed)` |
| `hasCookies()` | 返回当前是否存在至少一条已存储 cookie |
| `flush()` | 将内存中的 cookie 更改立即刷盘持久化 |

## 示例

```js
const cm = CookieManager.getInstance();
cm.setAcceptCookie(true);
cm.setCookie('https://example.com', 'token=abc123; Path=/; Secure', (ok) => {
  if (ok) {
    cm.flush();
    console.log(cm.getCookie('https://example.com'));
  }
});
```

## 对应的 Android API

`android.webkit.CookieManager`。

## 参见

- [`WebStorage`](web-storage.md)
- [管理网页的登录状态](../guides/web-login.md)
