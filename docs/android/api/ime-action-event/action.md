---
type: reference
native: "android.widget.TextView.OnEditorActionListener#onEditorAction"
---

# `ImeActionEvent`：`action` 属性

**`action`** 属性是系统报的动作：用户按的是哪个动作键。

## 值

字符串，[`imeAction`](../edit-text/imeaction.md) 的取值之一：`'unspecified'`、`'none'`、`'go'`、`'search'`、`'send'`、`'next'`、`'done'`、`'previous'`。各个动作的含义见 `imeAction`。

- 只读。给它赋值抛 `TypeError`。
- 按屏幕键盘上的动作键时，是这个键的动作，也就是输入框的 `imeAction`。输入框有焦点时改了 `imeAction`，按下去报的是新的值。
- 按硬件键盘的回车键时：多行的输入框上是 `'unspecified'`；单行的输入框上是输入框的 `imeAction`。
- 用 [`new`](constructor.md) 创建时没给，是 `'unspecified'`。

## 示例

```js
const query = new EditText();
query.isMultiline = false;
query.imeAction = 'search';
query.addEventListener('imeaction', (e) => {
  if (e.action === 'search') {
    e.preventDefault();
    query.blur();
  }
});
```

**效果**：放进页面后，用户按键盘上的「搜索」键，键盘收起，输入框失去焦点。

## 对应的 Android API

`OnEditorActionListener.onEditorAction()` 的参数 `actionId`：`EditorInfo.IME_ACTION_SEARCH` 是 `'search'`，其余同理。硬件回车在多行的输入框上 Java 给的是 `EditorInfo.IME_NULL`，这里是 `'unspecified'`。

## 参见

- [`imeAction`](../edit-text/imeaction.md)：输入框的动作键
- [`ImeActionEvent`](../ime-action-event.md)
