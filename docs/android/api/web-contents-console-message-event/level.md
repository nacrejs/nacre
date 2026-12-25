---
type: reference
native: "android.webkit.ConsoleMessage#messageLevel"
---

# `WebContentsConsoleMessageEvent`：`level` 属性

**`level`** 属性是这条消息的级别。

## 值

字符串，下面四个之一：

| 值 | 网页里 |
| --- | --- |
| `'info'` | `console.log()`、`console.info()`。`console.debug()` 在 Pixel 6，Android 17 上也是它 |
| `'warning'` | `console.warn()` |
| `'error'` | `console.error()`，以及网页里没被捕获的异常 |
| `'debug'` | 系统报成调试级别的消息 |

- 只读。给它赋值抛 `TypeError`。
- 用 [`new`](constructor.md) 创建时没给，是 `'info'`。

## 示例

```js
/** @param {WebContents} contents */
function collectErrors(contents) {
  /** @type {string[]} */
  const errors = [];
  contents.addEventListener('console-message', (e) => {
    if (e.level === 'error') errors.push(e.message);
  });
  return errors;
}
```

**效果**：返回的数组里攒着网页输出的错误和没被捕获的异常的说明。

## 对应的 Android API

`ConsoleMessage.messageLevel()`：`WARNING` 是 `'warning'`，`ERROR` 是 `'error'`，`DEBUG` 是 `'debug'`，其余（`LOG`、`TIP`）是 `'info'`。

## 参见

- [`WebContentsConsoleMessageEvent`](../web-contents-console-message-event.md)
- [`console-message`](../web-contents/console-message-event.md)
