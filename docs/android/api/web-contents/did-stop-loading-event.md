---
type: reference
native: "android.webkit.WebViewClient#onPageFinished"
---

# `WebContents`：`did-stop-loading` 事件

**`did-stop-loading`** 事件在网页不再加载时派发：加载完、加载失败、被停掉都会派发。

## 语法

```
contents.addEventListener('did-stop-loading', (event) => {})
```

## 事件对象

[`Event`](../event.md)，除 `type`、`target` 以外不带字段。不能取消。

## 什么时候派发

和 [`did-start-loading`](did-start-loading-event.md) 成对，每次加载结束时派发一次：

| 这一次加载 | 前面派发了什么 |
| --- | --- |
| 加载完 | [`did-finish-load`](did-finish-load-event.md) |
| 加载失败 | [`did-fail-load`](did-fail-load-event.md) |
| 被 [`stop()`](stop.md) 停掉 | 都没有 |

派发之后 [`isLoading()`](isloading.md) 是 `false`。要显示和隐藏加载指示，用这个事件和 `did-start-loading`；要区分成功和失败，用 `did-finish-load` 和 `did-fail-load`。

## 示例

```js
/** @param {WebContents} contents */
function logStops(contents) {
  contents.addEventListener('did-stop-loading', () => {
    console.log('不再加载', contents.getURL());
  });
}
```

**效果**：每次加载结束，控制台输出一次当前的地址。加载失败时地址是原来那一页的。

## 对应的 Android API

`WebViewClient.onPageFinished()`，或者主文档的 `onReceivedError()`。事件名照 Electron 的 `did-stop-loading`。

## 参见

- [`did-start-loading`](did-start-loading-event.md)
- [`did-finish-load`](did-finish-load-event.md)
