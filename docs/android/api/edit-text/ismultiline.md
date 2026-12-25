---
type: reference
native: "android.widget.TextView#setInputType"
---

# `EditText`：`isMultiline` 属性

**`isMultiline`** 属性表示输入框能不能输入多行：按回车键时是换行，还是只当成按了一次动作键。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`true`。新建的输入框是多行的。
- `true`：按回车在光标处插入一个换行，内容可以有多行。插入换行之前先派发 [`imeaction`](imeaction-event.md)，监听器调了 `preventDefault()` 就不换行。
- `false`：按回车不换行，只派发 `imeaction`。内容只显示一行。
- 只对文字类、又不是密码的 [`inputType`](inputtype.md) 起作用：`'text'`、`'uri'`、`'email'`、`'emailSubject'`、`'shortMessage'`、`'longMessage'`、`'personName'`、`'postalAddress'`、`'webEditText'`、`'filter'`、`'phonetic'`、`'webEmail'`。别的种类都是单行，这时读回的还是写进去的值。
- 单行时，继承自 `TextView` 的 [`maxLines`](../text-view/maxlines.md)、[`minLines`](../text-view/minlines.md) 不起作用，读回的还是写进去的值。换回多行后，它们重新生效。
- 上面说的「按回车」指硬件键盘的回车键。

### 写错时

不报错。值按真假转换：`field.isMultiline = 'yes'` 读回 `true`。

## 示例

### 只要一行的输入框

```js
const name = new EditText();
name.hint = '昵称';
name.isMultiline = false;
name.imeAction = 'done';
```

**效果**：放进页面后，按回车不换行；按键盘上的「完成」键时派发 `imeaction`。

### 写一段话

```js
const note = new EditText();
note.hint = '备注';
note.minLines = 3;
note.maxLines = 6;
```

**效果**：`isMultiline` 是默认的 `true`，按回车换行。输入框至少有 3 行高，最多显示 6 行。

## 对应的 Android API

`TextView.setInputType(int)` 里的 `InputType.TYPE_TEXT_FLAG_MULTI_LINE` 标记：`true` 时加上，`false` 时去掉。三种密码不加这个标记。

## 参见

- [`inputType`](inputtype.md)：输入的种类
- [`imeaction`](imeaction-event.md)：按了动作键或回车
- [做一个输入框](../../guides/text-input.md#只要一行)
