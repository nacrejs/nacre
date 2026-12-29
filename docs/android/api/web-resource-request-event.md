---
type: reference
native: android.webkit.WebResourceRequest
---

# `WebResourceRequestEvent`

[`WebView`](web-view.md) 上 [`overrideurlloading`](web-view.md#事件) 事件的事件对象，描述即将发起的导航请求。调用 `event.preventDefault()` 会阻止 WebView 加载该地址。

**继承关系**：[`Event`](event.md) → `WebResourceRequestEvent`

## 构造函数

```js
new WebResourceRequestEvent(type, init?)
```

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `url` <small>只读</small> | 目标请求的 URL 字符串 |
| `method` <small>只读</small> | HTTP 请求方法（例如 `'GET'`、`'POST'`） |
| `isForMainFrame` <small>只读</small> | 是否针对主框架发起的导航 |
| `isRedirect` <small>只读</small> | 该请求是否为服务端重定向产生的请求 |
| `hasGesture` <small>只读</small> | 是否由用户手势触发 |
| `requestHeaders` <small>只读</small> | 只读的请求头键值对象 `Record<string, string>` |

## 对应的 Android API

`android.webkit.WebResourceRequest`（对应 `WebViewClient.shouldOverrideUrlLoading()`）。

## 参见

- [`WebView`](web-view.md)
