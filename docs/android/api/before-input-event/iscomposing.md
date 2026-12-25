---
type: reference
native: "android.text.Spanned#SPAN_COMPOSING"
---

# `BeforeInputEvent`：`isComposing` 属性

**`isComposing`** 属性表示这次修改发生时，输入法是不是正在组字。

组字是输入法把还没确定的文字先放进输入框的过程，比如有的输入法打拼音时，先把拼音字母放进输入框、在下面画一条线，用户选了字再换成汉字。

## 值

布尔值。

- 只读。给它赋值抛 `TypeError`。
- `true`：这次修改是组字中的一步。这时事件不能取消，`cancelable` 是 `false`，调 `preventDefault()` 不起作用。[`maxLength`](../edit-text/maxlength.md) 也不截，等文字确定之后再截。
- `false`：普通的修改，可以取消。
- 用 [`new`](constructor.md) 创建时没给，是 `false`。

并非所有输入法都会在输入框里组字：例如在 Pixel 6（Android 17）上，Gboard 打拼音时把拼音放在键盘自己的候选栏里，打英文时也不在输入框里组字，`isComposing` 一直是 `false`。

## 示例

```js
const field = new EditText();
field.addEventListener('beforeinput', (e) => {
  if (e.isComposing) return;
  if (/[^0-9a-z]/i.test(e.data)) {
    e.preventDefault();
  }
});
```

**效果**：放进页面后，只能输入字母和数字。组字的那几步不检查，等文字确定之后再检查。

## 对应的 Android API

修改的文字带着 `Spanned.SPAN_COMPOSING` 标记时是 `true`。

## 参见

- [`BeforeInputEvent`](../before-input-event.md)
- [`beforeinput`](../edit-text/beforeinput-event.md)
