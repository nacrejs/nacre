---
type: reference
native: android.webkit.WebResourceError
---

# `WebViewErrorEvent`

[`WebView`](web-view.md) 上 [`receivederror`](web-view.md#事件) 事件的事件对象，表示加载资源时发生了底层错误。

**继承关系**：[`Event`](event.md) → `WebViewErrorEvent`

## 构造函数

```js
new WebViewErrorEvent(type, init?)
```

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `request` <small>只读</small> | 出错请求的信息对象（`url`、`method`、`isForMainFrame`、`isRedirect`、`hasGesture`、`requestHeaders`） |
| `errorCode` <small>只读</small> | `WebViewClient` 错误码整数 |
| `description` <small>只读</small> | 系统提供的错误描述文字 |

## 对应的 Android API

`android.webkit.WebResourceError`（对应 `WebViewClient.onReceivedError()`）。

## 参见

- [`WebView`](web-view.md)
- [`WebViewHttpErrorEvent`](web-view-http-error-event.md)
