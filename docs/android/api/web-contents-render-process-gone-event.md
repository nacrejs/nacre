---
type: reference
native: android.webkit.RenderProcessGoneDetail
---

# `WebContentsRenderProcessGoneEvent`

**`WebContentsRenderProcessGoneEvent`** 表示显示网页的进程没了。

[`WebContents`](web-contents.md) 的 [`render-process-gone`](web-contents/render-process-gone-event.md) 事件是它。之后这张网页不能再用，要继续显示就新建一个 `WebView`。

**继承关系**：[`Event`](event.md) → `WebContentsRenderProcessGoneEvent`

## 构造函数

[`WebContentsRenderProcessGoneEvent()`](web-contents-render-process-gone-event/constructor.md)

创建一个 `WebContentsRenderProcessGoneEvent`。运行时派发 `render-process-gone` 时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`Event`](event.md) 的属性，最常用的是 `type` 和 `target`。

| 属性 | 说明 |
| --- | --- |
| [`reason`](web-contents-render-process-gone-event/reason.md) <small>只读</small> | `'crashed'` 或 `'killed'` |

这个属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它。见[带字段的事件](event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`WebContents`](web-contents.md) | [`render-process-gone`](web-contents/render-process-gone-event.md) |

不能取消。

## 示例

```js
/** @param {WebContents} contents */
function logGone(contents) {
  contents.addEventListener('render-process-gone', (e) => {
    console.log(e.reason === 'killed' ? '系统收回了内存' : '网页崩溃了');
  });
}
```

**效果**：网页的进程没了时，控制台输出是哪一种原因。

## 对应的 Android API

`android.webkit.RenderProcessGoneDetail`，`WebViewClient.onRenderProcessGone()` 收到的那个：`didCrash()` 是 `true` 时 `reason` 是 `'crashed'`，否则是 `'killed'`。

## 参见

- [`render-process-gone`](web-contents/render-process-gone-event.md)：什么时候派发
- [网页的进程没了](web-contents.md#网页的进程没了)
