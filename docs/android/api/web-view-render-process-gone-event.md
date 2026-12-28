---
type: reference
native: android.webkit.RenderProcessGoneDetail
---

# `WebViewRenderProcessGoneEvent`

[`WebView`](web-view.md) 上 [`renderprocessgone`](web-view.md#事件) 事件的事件对象。当底层 WebView 渲染进程崩溃或被系统杀死时同步派发；调用 `event.preventDefault()` 向系统表明 App 已接管处理（避免整进程被系统中止）。

**继承关系**：[`Event`](event.md) → `WebViewRenderProcessGoneEvent`

## 构造函数

```js
new WebViewRenderProcessGoneEvent(type, init?)
```

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `didCrash` <small>只读</small> | `true` 表示渲染进程崩溃，`false` 表示被系统低内存等策略终止 |
| `rendererPriorityAtExit` <small>只读</small> | 退出时的渲染进程优先级：`'waived'`、`'bound'` 或 `'important'` |

## 对应的 Android API

`android.webkit.RenderProcessGoneDetail`（对应 `WebViewClient.onRenderProcessGone()`）。

## 参见

- [`WebView`](web-view.md)
