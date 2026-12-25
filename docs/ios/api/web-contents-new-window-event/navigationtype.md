---
type: reference
native: WebContentsNewWindowEvent.navigationType
---

# `WebContentsNewWindowEvent`：`navigationType` 属性

**`navigationType`** 属性说明这次打开新窗口的请求是怎么引起的。

## 值

字符串，下面之一：

- 只读。给它赋值抛 `TypeError`。
- `'linkActivated'`：点了链接（比如 `<a target="_blank">`）。
- `'formSubmitted'`：提交了目标为新窗口的表单。
- `'backForward'`：后退或前进相关操作。
- `'reload'`：刷新相关操作。
- `'formResubmitted'`：重新提交表单。
- `'other'`：其余的，最常见的是脚本调 `window.open()`。
- 用 [`new`](constructor.md) 创建时没给，是 `'other'`。

## 示例

```js
const contents = new WebView().webContents;
contents.addEventListener('new-window', (e) => {
  console.log(e.navigationType, e.url);
});
```

**效果**：输出这次请求的原因和地址。

## 对应的 iOS API

`navigationAction.navigationType`。

## 参见

- [`WebContentsNewWindowEvent`](../web-contents-new-window-event.md)
