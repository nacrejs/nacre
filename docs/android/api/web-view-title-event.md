---
type: reference
---

# `WebViewTitleEvent`

[`WebView`](web-view.md) 上 [`receivedtitle`](web-view.md#事件) 事件的事件对象，表示网页标题发生变化。

**继承关系**：[`Event`](event.md) → `WebViewTitleEvent`

## 构造函数

```js
new WebViewTitleEvent(type, init?)
```

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `title` <small>只读</small> | 新的页面标题字符串 |

## 对应的 Android API

`WebChromeClient.onReceivedTitle()`。

## 参见

- [`WebView`](web-view.md)
