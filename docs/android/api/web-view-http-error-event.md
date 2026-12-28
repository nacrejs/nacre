---
type: reference
native: android.webkit.WebResourceResponse
---

# `WebViewHttpErrorEvent`

[`WebView`](web-view.md) 上 [`receivedhttperror`](web-view.md#事件) 事件的事件对象，表示 HTTP 请求收到了状态码大于等于 400 的响应。

**继承关系**：[`Event`](event.md) → `WebViewHttpErrorEvent`

## 构造函数

```js
new WebViewHttpErrorEvent(type, init?)
```

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `request` <small>只读</small> | 关联的请求信息对象 |
| `statusCode` <small>只读</small> | HTTP 响应状态码（大于等于 400） |
| `reasonPhrase` <small>只读</small> | HTTP 响应原因短语 |

## 对应的 Android API

`android.webkit.WebResourceResponse`（对应 `WebViewClient.onReceivedHttpError()`）。

## 参见

- [`WebView`](web-view.md)
- [`WebViewErrorEvent`](web-view-error-event.md)
