---
type: reference
native: UIPasteboard.colors
---

# `UIPasteboard`：`colors` 属性

**`colors`** 属性是剪贴板里全部的颜色，一条一个。读它取出内容，写它替换内容。

## 值

[`UIColor`](../ui-color.md)[] | `null`。

- 可读，可写。
- 读：每条有颜色的条目给一个 `UIColor` 对象；剪贴板里没有颜色时是 `null`。
- 写一个数组：替换剪贴板里原有的全部内容，一个颜色放成一条。
- 写 `null`、`undefined` 或空数组 `[]`：清空剪贴板。
- 每次读得到一个新数组，改它不影响剪贴板。

> **注意**：内容来自别的 App 时，读 `colors` 会弹出系统提示，用户回应之前这一行不返回。见[读取时的系统提示](../ui-pasteboard.md#读取时的系统提示)。

### 写错时

- 写的不是数组（也不是 `null` / `undefined`）抛 `TypeError`：`colors must be an array of UIColor or null, got …`。
- 数组里有一个元素不是 `UIColor`（包括字符串、数字或 `null`）：抛 `TypeError`（例如 `colors[1] needs a UIColor`），整次写入不生效，剪贴板不变，详见 [`UIColor`](../ui-color.md#类型校验)。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.colors = [UIColor.blueColor, UIColor.greenColor];
console.log(scratch.numberOfItems, scratch.colors?.length);
UIPasteboard.removePasteboardWithName(scratch.name);
```

**结果**：输出 `2 2`。

## 对应的 iOS API

`UIPasteboard.colors`。ObjC 里和 JS 里都是 `UIColor` 的数组（或 `null`）。

## 参见

- [`color`](color.md)：只读写第一个
