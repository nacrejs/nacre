---
type: reference
native: "webView:createWebViewWithConfiguration:forNavigationAction:windowFeatures:"
---

# `WebContents`：`new-window` 事件

**`new-window`** 事件在网页请求打开一个新窗口时派发，例如点带 `target="_blank"` 的链接，或者脚本调用 `window.open()`。

`WebView` 不会自己新建窗口，也不会跳转当前页面；由监听器拿到 `url` 自己决定怎么处理（例如在当前页 `loadURL()`、弹出一个新页面、或者用系统浏览器打开）。

## 语法

```
contents.addEventListener('new-window', (event) => {})
```

## 事件对象

[`WebContentsNewWindowEvent`](../web-contents-new-window-event.md)，除 `type`、`target` 以外带三个只读字段：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| [`url`](../web-contents-new-window-event/url.md) | 字符串 | 请求打开的地址 |
| [`isMainFrame`](../web-contents-new-window-event/ismainframe.md) | 布尔 | 发起这次请求的框架是不是主框架。在 `<iframe>` 里发起时是 `false` |
| [`navigationType`](../web-contents-new-window-event/navigationtype.md) | 字符串 | 这次请求是怎么引起的，取值见 [`navigationType`](../web-contents-new-window-event/navigationtype.md) |

不能取消：`cancelable` 是 `false`。系统总是让原页面留在原地，不管有没有监听器、监听器里做了什么。

## 什么时候派发

- 网页里用户点了带 `target="_blank"` 或指向新目标框架（`target="other"`）的链接。
- 网页脚本在允许弹窗的上下文里调用 `window.open(url)` 或 `window.open(url, '_blank')`。
- 回调不是在系统回调的那一刻同步执行，而是稍后执行，见[运行时怎么工作](../how-it-works.md)。

`url` 是网页给的，属于不可信的输入，按它做事之前先检查。

## 示例

```js
const contents = new WebView().webContents;
contents.addEventListener('new-window', (e) => {
  if (e.url.startsWith('https://')) {
    contents.loadURL(e.url);
  }
});
```

**效果**：网页调用 `window.open('https://example.com')` 时，不在系统里丢掉请求，而是在当前 `WebView` 里加载 `https://example.com`。

## 对应的 iOS API

`WKUIDelegate` 的 `webView:createWebViewWithConfiguration:forNavigationAction:windowFeatures:`。原生返回 `nil` 让当前网页不动，同时把请求里的地址和来源信息放进这个事件。

## 参见

- [`will-navigate`](will-navigate-event.md)：当前窗口自己的跳转
- [`WebContentsNewWindowEvent`](../web-contents-new-window-event.md)
