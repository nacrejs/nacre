---
type: reference
native: WKNavigationActionEvent
---

# `WKNavigationActionEvent`

**`WKNavigationActionEvent`** 表示网页即将发起一次主文档导航（[`beforenavigate`](wk-web-view.md#事件)）或请求打开新窗口（[`createwebview`](wk-web-view.md#事件)）的事件。

**继承关系**：[`Event`](event.md) → `WKNavigationActionEvent`

## 构造函数

```js
new WKNavigationActionEvent(type, init?)
```

通常由运行时派发事件时创建。

## 实例属性

还继承 [`Event`](event.md) 的属性。以下属性均为只读：

| 属性 | 类型 | 说明 |
| --- | --- | --- |
| `url` | `string` | 目标网址 |
| `isMainFrame` | `boolean` | 是否涉及主文档 |
| `navigationType` | `'linkActivated' \| 'formSubmitted' \| 'backForward' \| 'reload' \| 'formResubmitted' \| 'other'` | 触发这次导航的操作类型（对应 `WKNavigationType`） |

在 `beforenavigate` 事件中 `cancelable` 为 `true`，调用 `event.preventDefault()` 会返回 `WKNavigationActionPolicyCancel` 拦截这次跳转；在 `createwebview` 事件中 `cancelable` 为 `false`。

## 示例

```js
web.addEventListener('beforenavigate', (e) => {
  if (e.url.startsWith('https://blocked.example/')) {
    e.preventDefault();
  }
});
```

## 对应的 iOS API

`WebKit.WKNavigationAction`、`WebKit.WKNavigationType`。

## 参见

- [`WKWebView`](wk-web-view.md)
- [显示网页](../guides/web-pages.md)
