---
type: reference
native: "android.webkit.WebViewClient#onRenderProcessGone"
---

# `WebContents`：`isCrashed()` 方法

**`isCrashed()`** 方法返回显示这张网页的进程是不是已经没了。

## 语法

```
isCrashed()
```

### 参数

无。

### 返回值

布尔值。派发过 [`render-process-gone`](render-process-gone-event.md) 之后是 `true`，之后一直是 `true`。其余时候是 `false`，视图自由时也是 `false`。

是 `true` 时这张网页不能再用，加载这类动作当场抛 `InvalidStateError`，见[网页的进程没了](../web-contents.md#网页的进程没了)。

### 异常

无。网页销毁之后也能调。

## 示例

```js
/** @param {WebContents} contents */
function safeReload(contents) {
  if (contents.isDestroyed() || contents.isCrashed()) return false;
  contents.reload();
  return true;
}
```

**效果**：网页还能用时重新加载，返回 `true`；网页已经销毁或者进程没了时不调 `reload()`，返回 `false`。视图自由时 `reload()` 仍然会抛。

## 对应的 Android API

Java 没有对应的方法：`WebViewClient.onRenderProcessGone()` 被调过之后是 `true`。写法照 Electron 的 `contents.isCrashed()`。

## 参见

- [`render-process-gone`](render-process-gone-event.md)
