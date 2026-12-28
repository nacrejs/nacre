---
type: reference
native: android.view.inputmethod.EditorInfo
---

# `EditorInfo`

**`EditorInfo`** 提供用于设置 [`TextView.imeOptions`](text-view.md) 与 [`EditText`](edit-text.md) 软键盘动作键的常量。按下对应动作键时，视图会派发 [`EditorActionEvent`](editor-action-event.md)。

**继承关系**：没有父类。

## 构造函数

不能用 `new` 创建。`new EditorInfo()` 抛 `TypeError`。

## 静态属性

| 常量 | 说明 |
| --- | --- |
| `EditorInfo.IME_ACTION_UNSPECIFIED` | 未指定动作 |
| `EditorInfo.IME_ACTION_NONE` | 无动作 |
| `EditorInfo.IME_ACTION_GO` | 「前往」动作 |
| `EditorInfo.IME_ACTION_SEARCH` | 「搜索」动作 |
| `EditorInfo.IME_ACTION_SEND` | 「发送」动作 |
| `EditorInfo.IME_ACTION_NEXT` | 「下一项」动作 |
| `EditorInfo.IME_ACTION_DONE` | 「完成」动作 |
| `EditorInfo.IME_ACTION_PREVIOUS` | 「上一项」动作 |

## 示例

```js
const edit = new EditText(activity);
edit.imeOptions = EditorInfo.IME_ACTION_SEARCH;
edit.setSingleLine(true);
```

## 对应的 Android API

`android.view.inputmethod.EditorInfo`。

## 参见

- [`EditText`](edit-text.md)
- [`TextView`](text-view.md)
- [`EditorActionEvent`](editor-action-event.md)
- [`InputType`](input-type.md)
