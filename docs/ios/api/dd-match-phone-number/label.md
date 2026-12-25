---
type: reference
native: DDMatchPhoneNumber.label
---

# `DDMatchPhoneNumber`：`label` 属性

**`label`** 属性是号码的标签。

## 值

字符串或 `null`。

- 只读。给它赋值抛 `TypeError`。
- 号码的标签，比如文字里写明的「手机」「工作」。文字里没有时是 `null`。
- 不会变，没有变化事件。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Call +1 408 555 0100.';
scratch.detectValuesForPatterns(['phoneNumber']).then((found) => {
  const match = found.phoneNumber === undefined ? undefined : found.phoneNumber[0];
  console.log(match === undefined ? '没认出来' : match.label);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**结果**：认出来时输出 `label` 的值。

## 对应的 iOS API

`DDMatchPhoneNumber.label`。

## 参见

- [`DDMatchPhoneNumber`](../dd-match-phone-number.md)
