# `WKWebView` 与 WebKit 相关类

macOS 直接暴露 WebKit 原生类，不添加兼容层包装：

- `WKWebView`（继承 `NSView`）
- `WKWebViewConfiguration`、`WKWebpagePreferences`
- `WKUserContentController`、`WKUserScript`、`WKScriptMessageEvent`
- `WKWebsiteDataStore`、`WKHTTPCookieStore`、`NSHTTPCookie`

## `WKWebView` 成员

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `new WKWebView(configuration?)` | 构造函数 | 可传入共享配置的 `WKWebViewConfiguration` |
| `URL` / `title` / `isLoading` / `estimatedProgress` | 只读属性 | 当前加载地址、网页标题与加载进度 |
| `canGoBack` / `canGoForward` / `goBack()` / `goForward()` / `reload()` / `stopLoading()` | 导航控制 | 历史栈控制与重新加载 |
| `allowsMagnification` / `magnification` / `pageZoom` / `allowsBackForwardNavigationGestures` / `customUserAgent` / `isInspectable` | 读写属性 | 缩放、触控板手势、UA 与 Safari 检查器开关 |
| `loadRequest(request)` | 方法 | 加载 URL 字符串、`URL` 或带请求头/方法的 `Request` |
| `loadFileURL(url, { allowingReadAccessToURL })` | 方法 | 加载本地文件 URL 及可读目录范围 |
| `loadHTMLString(html, { baseURL? })` | 方法 | 加载内联 HTML 字符串 |
| `evaluateJavaScript(script)` | `Promise<unknown>` | 在页面主框架执行 JS 并返回可序列化的结果 |

## 导航与消息事件

- `WKWebView`：
  - `beforenavigate`（`WKNavigationActionEvent`，同步可 `preventDefault()` 拦截跳转）
  - `start`、`commit`（`WKNavigationCommitEvent.statusCode`）、`finish`、`fail`（`WKNavigationFailEvent`）、`terminate`、`createwebview`、`titlechange`
- `WKUserContentController`：
  - `scriptmessage`（`WKScriptMessageEvent`：含 `name`、`body`、`webView`、`isMainFrame`）
- `WKHTTPCookieStore`：
  - `change`（Cookie 变化广播）
