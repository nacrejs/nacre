---
type: reference
native: android.webkit.ConsoleMessage
---

# `WebViewConsoleMessageEvent`

[`WebView`](web-view.md) 上 [`consolemessage`](web-view.md#事件) 事件的事件对象，转发网页调用 `console` API 产生的日志。

**继承关系**：[`Event`](event.md) → `WebViewConsoleMessageEvent`

## 构造函数

```js
new WebViewConsoleMessageEvent(type, init?)
```

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `message` <small>只读</small> | 控制台输出文本 |
| `sourceId` <small>只读</small> | 发出日志的脚本 URL 或来源标识 |
| `lineNumber` <small>只读</small> | 发出日志的源码行号 |
| `messageLevel` <small>只读</small> | 日志级别：`'tip'`、`'log'`、`'warning'`、`'error'` 或 `'debug'` |

## 对应的 Android API

`android.webkit.ConsoleMessage`（对应 `WebChromeClient.onConsoleMessage()`）。

## 参见

- [`WebView`](web-view.md)
