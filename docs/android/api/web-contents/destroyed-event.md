---
type: reference
---

# `WebContents`：`destroyed` 事件

**`destroyed`** 事件在网页被销毁之后派发。

## 语法

```
contents.addEventListener('destroyed', (event) => {})
```

## 事件对象

[`Event`](../event.md)，除 `type`、`target` 以外不带字段。不能取消。

## 什么时候派发

- 调 [`close()`](close.md) 之后，在 `close()` 返回之后的下一轮派发一次。调 `close()` 的那一刻 `isDestroyed()` 已经是 `true`。
- `WebView` 用过的那个页面销毁时，网页跟着销毁，也派发一次。

每张网页最多派发一次。已经销毁时再调 `close()` 不再派发。

## 示例

```js
/** @param {WebView} web */
function removeWhenDestroyed(web) {
  web.webContents.addEventListener('destroyed', () => {
    const parent = web.parent;
    if (parent instanceof ViewGroup) parent.removeView(web);
  });
}
```

**效果**：网页销毁之后，空了的 `WebView` 从它的父视图里拿掉。

## 对应的 Android API

Java 没有对应的回调。事件名照 Electron 的 `destroyed`。

## 参见

- [`close()`](close.md)
- [`isDestroyed()`](isdestroyed.md)
