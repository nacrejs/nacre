---
type: reference
native: "android.text.InputFilter#filter"
---

# `BeforeInputEvent`：`data` 属性

**`data`** 属性是这次修改要换上去的文字。

## 值

字符串。

- 只读。给它赋值抛 `TypeError`。
- 打一个字时，是打的那个字。
- 删除时是空串 `''`。
- 输入法一次放进几个字时，是这几个字。在 Pixel 6（Android 17）上用 Gboard 打拼音，选了字之后一次放进输入框，`data` 是选的那几个字。
- 粘贴时是粘贴的全部内容。
- 输入框设了 [`maxLength`](../edit-text/maxlength.md) 时，`data` 是截短之前的全部文字。
- 用 [`new`](constructor.md) 创建时没给，是空串。

## 示例

```js
const name = new EditText();
name.addEventListener('beforeinput', (e) => {
  if (e.data.includes(' ')) {
    e.preventDefault();
  }
});
```

**效果**：放进页面后，用户打空格没有反应，别的字照常进去。

## 对应的 Android API

`InputFilter.filter()` 的参数 `source` 里 `start` 到 `end` 的那一段。

## 参见

- [`start`](start.md)、[`end`](end.md)
- [`BeforeInputEvent`](../before-input-event.md)
