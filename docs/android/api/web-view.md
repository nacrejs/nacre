---
type: reference
native: android.webkit.WebView
---

# `WebView`

**`WebView`** 表示 Android 原生系统网页视图。把它放进 `Activity` 的视图树后，可以用 [`loadUrl()`](#实例方法)、[`loadData()`](#实例方法) 或 [`loadDataWithBaseURL()`](#实例方法) 加载网页内容，并通过事件接收页面生命周期、报错、标题、进度与控制台输出。

**继承关系**：[`EventTarget`](event-target.md) → [`View`](view.md) → [`ViewGroup`](view-group.md) → `WebView`

怎么显示网页、拦截跳转和在网页里执行脚本，见指南[显示网页](../guides/web-pages.md)。网页与 App 双向通信，见[让网页和 App 互发消息](../guides/web-page-messaging.md)。登录态与 cookie 管理，见[管理网页的登录状态](../guides/web-login.md)。

## 构造函数

```js
new WebView(activity)
```

- `activity`：[`Activity`](activity.md)。必传，传其他值或省略抛 `TypeError`。

## 静态方法

| 方法 | 说明 |
| --- | --- |
| `getCurrentWebViewPackage()` | 返回当前系统 WebView 包信息 `{ packageName, versionName }`；不可用时返回 `null` |
| `setWebContentsDebuggingEnabled(enabled)` | 开启或关闭 Chrome DevTools 远程调试（整个进程生效） |
| `clearClientCertPreferences(onCleared?)` | 清除客户端证书选择偏好；可选传入完成回调 `() => void` |

## 实例属性

还继承 [`ViewGroup`](view-group.md) 与 [`View`](view.md) 的全部属性，例如 `layoutParams`、`visibility`。

| 属性 | 说明 |
| --- | --- |
| `settings` <small>只读</small> | 关联的 [`WebSettings`](web-settings.md) 设置对象 |
| `url` <small>只读</small> | 当前页面的 URL；尚未加载时为 `null` |
| `originalUrl` <small>只读</small> | 当前页面的原始请求 URL；尚未加载时为 `null` |
| `title` <small>只读</small> | 当前页面的标题；未设置时为 `null` |
| `progress` <small>只读</small> | 当前页面加载进度，0 到 100 的整数 |
| `contentHeight` <small>只读</small> | 网页内容的高度（原生像素） |
| `favicon` <small>只读</small> | 当前页面的图标 [`Bitmap`](bitmap.md)；没有时为 `null` |

`WebViewClient` 与 `WebChromeClient` 由运行时内部挂载并管理，对应的回调通过事件暴露。

## 实例方法

还继承 [`ViewGroup`](view-group.md) 与 [`View`](view.md) 的全部方法。

| 方法 | 说明 |
| --- | --- |
| `destroy()` | 停止加载并销毁底层 WebView；建议在不再使用或页面销毁前调用，重复调用安全 |
| `loadUrl(url, additionalHttpHeaders?)` | 加载指定 URL，可选传入额外 HTTP 请求头对象 `Record<string, string>` |
| `postUrl(url, postData)` | 以 `POST` 方式加载 URL，`postData` 为 `Blob`、`ArrayBuffer` 或视图（如 `Uint8Array`） |
| `loadData(data, mimeType?, encoding?)` | 直接加载一段字符串内容（如 `'text/html'`、`'utf-8'`） |
| `loadDataWithBaseURL(baseUrl, data, mimeType?, encoding?, historyUrl?)` | 指定基准 URL 和历史记录 URL 后加载字符串内容 |
| `reload()` | 重新加载当前页面 |
| `stopLoading()` | 停止当前加载 |
| `canGoBack()` | 返回是否可以后退 |
| `canGoForward()` | 返回是否可以前进 |
| `canGoBackOrForward(steps)` | 返回是否能前进或后退指定步数 |
| `goBack()` | 后退一页 |
| `goForward()` | 前进一页 |
| `goBackOrForward(steps)` | 按步数前进或后退历史记录（负数为后退） |
| `clearCache(includeDiskFiles)` | 清理内存缓存；`includeDiskFiles` 为 `true` 时同时清磁盘缓存 |
| `clearFormData()` | 清除自动填充的表单数据 |
| `clearHistory()` | 清除内部后退/前进历史记录 |
| `clearMatches()` | 清除 `findAllAsync()` 产生的页面高亮查找结果 |
| `clearSslPreferences()` | 清除 SSL 证书错误偏好缓存 |
| `copyBackForwardList()` | 返回当前后退/前进历史列表的 [`WebBackForwardList`](web-back-forward-list.md) 快照 |
| `onPause()` | 暂停 WebView 内部的挂起逻辑与动画 |
| `onResume()` | 恢复此前通过 `onPause()` 暂停的状态 |
| `pauseTimers()` | 全局暂停所有 WebView 的布局、解析与 JS 定时器 |
| `resumeTimers()` | 恢复由 `pauseTimers()` 暂停的定时器 |
| `pageUp(top)` | 向上翻半页；`top` 为 `true` 时直接滚到顶部，返回是否实际滚动 |
| `pageDown(bottom)` | 向下翻半页；`bottom` 为 `true` 时直接滚到底部，返回是否实际滚动 |
| `flingScroll(vx, vy)` | 按指定初速度（像素/秒）触发惯性滚动 |
| `zoomIn()` | 放大网页内容，返回是否还能继续改变 |
| `zoomOut()` | 缩小网页内容，返回是否还能继续改变 |
| `zoomBy(zoomFactor)` | 按给定倍率缩放当前网页 |
| `findAllAsync(find)` | 异步高亮查找页面内的文本 |
| `findNext(forward)` | 在查找结果中跳到下一个（`true`）或上一个（`false`）匹配项 |
| `evaluateJavascript(script, resultCallback?)` | 在当前页面上下文异步执行 JS，结果通过 `resultCallback(jsonResult)` 返回 JSON 编码字符串 |
| `createWebMessageChannel()` | 创建一对互通的 [`WebMessagePort`](web-message-port.md)（返回二元组 `[port1, port2]`） |
| `postWebMessage(message, targetOrigin)` | 向页面投递 [`WebMessage`](web-message.md)，可附带转移 `WebMessagePort` |

## 事件

| 事件 | 事件类 | 什么时候派发 |
| --- | --- | --- |
| `overrideurlloading` | [`WebResourceRequestEvent`](web-resource-request-event.md) | 网页请求加载新地址时**同步**派发，调 `event.preventDefault()` 可拦截此次跳转 |
| `pagestarted` | [`WebViewPageEvent`](web-view-page-event.md) | 主文档开始加载 |
| `pagecommitvisible` | [`WebViewPageEvent`](web-view-page-event.md) | 新页面首帧可视内容已提交渲染 |
| `pagefinished` | [`WebViewPageEvent`](web-view-page-event.md) | 主文档加载完成 |
| `receivederror` | [`WebViewErrorEvent`](web-view-error-event.md) | 主文档或资源请求发生底层网络/加载错误 |
| `receivedhttperror` | [`WebViewHttpErrorEvent`](web-view-http-error-event.md) | 服务器返回大于等于 400 的 HTTP 错误状态码 |
| `renderprocessgone` | [`WebViewRenderProcessGoneEvent`](web-view-render-process-gone-event.md) | 渲染进程崩溃或被系统回收时**同步**派发，调 `event.preventDefault()` 表示 App 已处理 |
| `receivedtitle` | [`WebViewTitleEvent`](web-view-title-event.md) | 页面标题发生变化 |
| `progresschanged` | [`WebViewProgressEvent`](web-view-progress-event.md) | 页面加载进度变化（0–100） |
| `consolemessage` | [`WebViewConsoleMessageEvent`](web-view-console-message-event.md) | 网页向控制台输出日志 |
| `createwindow` | [`WebViewCreateWindowEvent`](web-view-create-window-event.md) | 网页请求打开新窗口（需配合 `settings.supportMultipleWindows`） |
| `closewindow` | [`Event`](event.md) | 网页请求关闭当前窗口 |

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const act = e.activity;
  const web = new WebView(act);
  web.layoutParams = new LayoutParams(-1, -1);
  act.setContentView(web);

  web.settings.javaScriptEnabled = true;

  web.addEventListener('overrideurlloading', (ev) => {
    if (!ev.url.startsWith('https://')) ev.preventDefault();
  });
  web.addEventListener('pagefinished', () => {
    web.evaluateJavascript('document.title', (res) => {
      console.log('title JSON:', res);
    });
  });

  web.loadUrl('https://example.com/');
});
```

## 对应的 Android API

`android.webkit.WebView`、`android.webkit.WebViewClient`、`android.webkit.WebChromeClient`。

## 参见

- [`WebSettings`](web-settings.md)
- [`CookieManager`](cookie-manager.md)
- [`WebStorage`](web-storage.md)
- [`WebMessage`](web-message.md)
- [`WebMessagePort`](web-message-port.md)
- [显示网页](../guides/web-pages.md)
