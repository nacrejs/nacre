---
type: reference
native: android.widget.TextView.OnEditorActionListener
---

# `EditorActionEvent`

**`EditorActionEvent`** 是 [`TextView`](text-view.md) 与 [`EditText`](edit-text.md) 上 `editoraction` 事件的事件对象。用户按下软键盘动作键时**同步**派发；调用 `event.preventDefault()` 会让底层 `OnEditorActionListener.onEditorAction` 返回 `true`，表示 App 已消费该动作。

**继承关系**：[`Event`](event.md) → `EditorActionEvent`

## 构造函数

```js
new EditorActionEvent(type, init?)
```

- `type`：事件名（例如 `'editoraction'`）。
- `init`：可选事件初始化对象，支持 `EventInit` 字段和 `action`（默认 `'unspecified'`）。

## 实例属性

还继承 [`Event`](event.md) 的属性。

| 属性 | 说明 |
| --- | --- |
| `action` <small>只读</small> | 动作名：`'done'`、`'go'`、`'next'`、`'none'`、`'previous'`、`'search'`、`'send'` 或 `'unspecified'` |

## 示例

```js
edit.addEventListener('editoraction', (e) => {
  if (e.action === 'search') {
    e.preventDefault();
    activity.hideSoftInput(edit);
  }
});
```

## 对应的 Android API

`android.widget.TextView.OnEditorActionListener` 与 `android.view.inputmethod.EditorInfo`。

## 参见

- [`EditText`](edit-text.md)
- [`TextView`](text-view.md)
- [`EditorInfo`](editor-info.md)
- [`InputEvent`](input-event.md)
- [`Event`](event.md)
