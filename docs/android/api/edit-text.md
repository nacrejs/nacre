---
type: reference
native: android.widget.EditText
---

# `EditText`

**`EditText`** 表示允许用户输入和编辑文字的输入框，继承自 [`TextView`](text-view.md)。配合 [`InputType`](input-type.md)、[`EditorInfo`](editor-info.md)、[`Activity.showSoftInput()`](activity.md) / [`Activity.hideSoftInput()`](activity.md) 以及 `input` / `editoraction` 事件使用。

**继承关系**：[`EventTarget`](event-target.md) → [`View`](view.md) → [`TextView`](text-view.md) → `EditText`

怎么做表单、选键盘类型、控制焦点和软键盘，见指南[做一个输入框](../guides/text-input.md)。

## 构造函数

```js
new EditText(activity)
```

- `activity`：[`Activity`](activity.md) 实例。

## 实例属性

还继承 [`TextView`](text-view.md)（例如 `text`、`hint`、`inputType`、`imeOptions`、`selectionStart`、`selectionEnd`）和 [`View`](view.md)（例如 `isFocusableInTouchMode`、`layoutParams`、`background`）的全部属性。

| 属性 | 说明 |
| --- | --- |
| `maxLength` | 最大字符长度限制，或 `null` 表示不限制（写负数抛 `RangeError`） |
| `isCursorVisible` | 是否显示光标 |
| `showSoftInputOnFocus` | 获得焦点时是否自动弹出软键盘 |
| `selection` | 冻结对象 `{ start, end }`；写入负数或 `start > end` 抛 `RangeError`，超出文本长度时截断到末尾 |
| `imeHintLocales` | 建议输入法使用的 BCP 47 语言标签只读数组或 `null` |

## 实例方法

还继承 [`TextView`](text-view.md) 和 [`View`](view.md) 的方法（例如 `requestFocus()`、`clearFocus()`）。

| 方法 | 说明 |
| --- | --- |
| `selectAll()` | 选中全部文字 |
| `setSelection(index)` | 将光标移到 `index` 位置 |
| `setSelection(start, stop)` | 选中 `[start, stop)` 区间 |

## 事件

继承 [`TextView`](text-view.md) 的 `input`、`editoraction` 与 [`View`](view.md) 的 `focus`、`blur` 等事件：

| 事件 | 事件类 | 什么时候派发 |
| --- | --- | --- |
| `input` | [`InputEvent`](input-event.md) | 每次文字变化后**同步**派发（包括代码写 `text` 触发的 `TextWatcher`） |
| `editoraction` | [`EditorActionEvent`](editor-action-event.md) | 用户按键盘动作键时**同步**派发，调 `event.preventDefault()` 可阻止默认动作 |
| `focus` / `blur` | [`Event`](event.md) | 获得或失去焦点时 |

## 示例

```js
const edit = new EditText(activity);
edit.hint = 'Search';
edit.inputType = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS;
edit.imeOptions = EditorInfo.IME_ACTION_SEARCH;
edit.setSingleLine(true);

edit.addEventListener('input', (e) => {
  console.log('text:', e.text);
});
edit.addEventListener('editoraction', (e) => {
  if (e.action === 'search') {
    e.preventDefault();
    activity.hideSoftInput(edit);
  }
});
```

## 对应的 Android API

`android.widget.EditText`。

## 参见

- [`TextView`](text-view.md)
- [`InputType`](input-type.md)
- [`EditorInfo`](editor-info.md)
- [`InputEvent`](input-event.md)
- [`EditorActionEvent`](editor-action-event.md)
- [做一个输入框](../guides/text-input.md)
