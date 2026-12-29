---
type: reference
native: android.text.TextWatcher
---

# `InputEvent`

**`InputEvent`** 是 [`TextView`](text-view.md) 与 [`EditText`](edit-text.md) 上 `input` 事件的事件对象，在文本变更后由 `TextWatcher.afterTextChanged()` **同步**派发（不可取消）。

**继承关系**：[`Event`](event.md) → `InputEvent`

## 构造函数

```js
new InputEvent(type, init?)
```

- `type`：事件名（例如 `'input'`）。
- `init`：可选事件初始化对象，支持 `EventInit` 字段和 `text`（默认 `''`）。

## 实例属性

还继承 [`Event`](event.md) 的属性。

| 属性 | 说明 |
| --- | --- |
| `text` <small>只读</small> | 变更后的当前文本字符串 |

## 示例

```js
edit.addEventListener('input', (e) => {
  console.log(e instanceof InputEvent, e.text);
});
```

## 对应的 Android API

`android.text.TextWatcher#afterTextChanged`。

## 参见

- [`EditText`](edit-text.md)
- [`TextView`](text-view.md)
- [`EditorActionEvent`](editor-action-event.md)
- [`Event`](event.md)
