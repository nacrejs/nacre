---
type: reference
---

# `WebViewCreateWindowEvent`

[`WebView`](web-view.md) 上 [`createwindow`](web-view.md#事件) 事件的事件对象，表示网页请求打开新窗口（需先打开 `settings.supportMultipleWindows`）。

**继承关系**：[`Event`](event.md) → `WebViewCreateWindowEvent`

## 构造函数

```js
new WebViewCreateWindowEvent(type, init?)
```

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `isDialog` <small>只读</small> | 新窗口请求是否表现为对话框 |
| `isUserGesture` <small>只读</small> | 请求是否由用户手势触发 |

## 对应的 Android API

`WebChromeClient.onCreateWindow()`。

## 参见

- [`WebView`](web-view.md)
- [`WebSettings`](web-settings.md)
