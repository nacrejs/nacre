---
type: reference
---

# `WebViewProgressEvent`

[`WebView`](web-view.md) 上 [`progresschanged`](web-view.md#事件) 事件的事件对象，表示当前页面加载进度（0 到 100）。

**继承关系**：[`Event`](event.md) → `WebViewProgressEvent`

## 构造函数

```js
new WebViewProgressEvent(type, init?)
```

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `progress` <small>只读</small> | 加载进度整数，范围 0 到 100 |

## 对应的 Android API

`WebChromeClient.onProgressChanged()`。

## 参见

- [`WebView`](web-view.md)
