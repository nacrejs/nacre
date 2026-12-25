---
type: reference
native: DDMatchEmailAddress.label
---

# `DDMatchEmailAddress`：`label` 属性

**`label`** 属性是地址的标签。

## 值

字符串或 `null`。

- 只读。给它赋值抛 `TypeError`。
- 地址的标签。文字里没有时是 `null`。
- 不会变，没有变化事件。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Mail someone@example.com.';
scratch.detectValuesForPatterns(['emailAddress']).then((found) => {
  const match = found.emailAddress === undefined ? undefined : found.emailAddress[0];
  console.log(match === undefined ? '没认出来' : match.label);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**结果**：认出来时输出 `label` 的值。

## 对应的 iOS API

`DDMatchEmailAddress.label`。

## 参见

- [`DDMatchEmailAddress`](../dd-match-email-address.md)
