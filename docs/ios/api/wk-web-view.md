---
type: reference
native: WKWebView
---

# `WKWebView`

**`WKWebView`** 表示一个原生 WebKit 网页视图。把它放进界面并用 [`loadRequest()`](#实例方法)、[`loadFileURL()`](#实例方法) 或 [`loadHTMLString()`](#实例方法) 加载内容，网页就在这个视图里显示和交互。

**继承关系**：`EventTarget` → `NSObject` → `UIResponder` → [`UIView`](ui-view.md) → `WKWebView`

怎么用 `WKWebView` 显示网页、拦截跳转和在网页里执行代码，见指南[显示网页](../guides/web-pages.md)。

## 构造函数

```js
new WKWebView(configuration?)
```

- `configuration`（可选）：[`WKWebViewConfiguration`](wk-web-view-configuration.md)。传其他非 `null` / 非 `undefined` 的值抛 `TypeError`。不传时使用默认配置。

## 实例属性

还继承 [`UIView`](ui-view.md) 的全部属性，比如 `frame`、`isHidden`、`translatesAutoresizingMaskIntoConstraints`。

| 属性 | 说明 |
| --- | --- |
| `configuration` <small>只读</small> | 视图使用的 [`WKWebViewConfiguration`](wk-web-view-configuration.md) |
| `URL` <small>只读</small> | 当前主文档的地址；还没加载时为 `null` |
| `title` <small>只读</small> | 当前网页的标题；还没设置时为空串或 `null` |
| `isLoading` <small>只读</small> | 当前是否正在加载网页内容 |
| `canGoBack` <small>只读</small> | 是否可以后退到上一条历史记录 |
| `canGoForward` <small>只读</small> | 是否可以前进到下一条历史记录 |
| `scrollView` <small>只读</small> | 网页内部承载滚动的 [`UIScrollView`](ui-scroll-view.md) |

`navigationDelegate` 和 `UIDelegate` 由运行时内部管理，不暴露给 JS；对应的回调通过事件暴露。

## 实例方法

还继承 [`UIView`](ui-view.md) 的全部方法。

| 方法 | 说明 |
| --- | --- |
| `loadRequest(request)` | 加载一个地址，接受字符串、[`URL`](url.md) 或 [`Request`](request.md) |
| `loadFileURL(url, options)` | 加载本地 HTML 文件。`options.allowingReadAccessToURL` 为必填（字符串或 `URL`），指定允许同时读取的目录或文件 |
| `loadHTMLString(string, options?)` | 直接加载一段 HTML 字符串；可用 `options.baseURL` 指定相对路径基准 |
| `goBack()` | 在浏览历史里后退一页 |
| `goForward()` | 在浏览历史里前进一页 |
| `reload()` | 重新加载当前页面 |
| `stopLoading()` | 停止当前加载；进行中的导航会触发 [`fail`](#事件) 事件 |
| `evaluateJavaScript(code)` | 在网页的当前页面上下文里执行一段 JS 字符串，返回 `Promise<unknown>`（`undefined` 兑现为 `undefined`；出错拒绝为 `Error`、`OperationError` 或参数无效时的 `TypeError`） |

## 事件

| 事件 | 事件类 | 什么时候派发 |
| --- | --- | --- |
| `beforenavigate` | [`WKNavigationActionEvent`](wk-navigation-action-event.md) | 主文档即将发起导航前**同步**派发，可通过 `event.preventDefault()` 取消这次跳转 |
| `start` | [`Event`](event.md) | 主文档开始临时加载 |
| `commit` | [`WKNavigationCommitEvent`](wk-navigation-commit-event.md) | 网页内容开始到达主文档，携带 HTTP `statusCode`（非 HTTP 加载为 `-1`） |
| `finish` | [`Event`](event.md) | 主文档加载完成 |
| `fail` | [`WKNavigationFailEvent`](wk-navigation-fail-event.md) | 临时加载或已提交的导航失败，携带 `errorCode`、`errorDescription`、`url` |
| `terminate` | [`Event`](event.md) | 网页内容进程被系统终止 |
| `createwebview` | [`WKNavigationActionEvent`](wk-navigation-action-event.md) | 网页请求打开新窗口（例如 `window.open()` 或 `target="_blank"`） |
| `titlechange` | [`Event`](event.md) | `title` 变化 |

## 示例

```js
application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const page = new UIViewController();
  win.rootViewController = page;
  win.makeKeyAndVisible();

  const web = new WKWebView();
  web.frame = page.view.bounds;
  page.view.addSubview(web);

  web.addEventListener('beforenavigate', (nav) => {
    if (!nav.url.startsWith('https://')) nav.preventDefault();
  });
  web.addEventListener('finish', () => {
    console.log('loaded:', web.title, web.URL);
  });

  web.loadRequest('https://example.com/');
});
```

## 对应的 iOS API

`WebKit.WKWebView`、`WKNavigationDelegate`、`WKUIDelegate`。

## 参见

- [`WKWebViewConfiguration`](wk-web-view-configuration.md)
- [`WKUserContentController`](wk-user-content-controller.md)
- [`WKWebsiteDataStore`](wk-website-data-store.md)
- [显示网页](../guides/web-pages.md)
