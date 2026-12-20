---
type: reference
native: UIPasteboard.color
---

# `UIPasteboard`：`color` 属性

**`color`** 属性是剪贴板里的第一个颜色。读它取出内容，写它替换内容。

## 值

[`UIColor`](../ui-color.md) | `null`。

- 可读，可写。
- 读：第一个颜色，返回 `UIColor` 对象；剪贴板里没有颜色时是 `null`。
- 写一个 `UIColor`：替换剪贴板里原有的全部内容，放成一条。
- 写 `null` 或 `undefined`：清空剪贴板。

> **注意**：内容来自别的 App 时，读 `color` 会弹出系统提示，用户回应之前这一行不返回。见[读取时的系统提示](../ui-pasteboard.md#读取时的系统提示)。

### 写错时

传入非 `UIColor` 值（如字符串、数字或其他原生对象）直接抛 `TypeError`（例如 `color needs a native object or null, got "not-a-color"`），剪贴板不变，详见 [`UIColor`](../ui-color.md#类型校验)。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.color = UIColor.redColor;
console.log(scratch.color instanceof UIColor, scratch.hasColors);
UIPasteboard.removePasteboardWithName(scratch.name);
```

**结果**：输出 `true true`。

## 对应的 iOS API

`UIPasteboard.color`。ObjC 里和 JS 里都是 `UIColor` 对象（或 `null`）。

## 参见

- [`colors`](colors.md)：全部的颜色
- [`UIColor`](../ui-color.md)：颜色对象与类型校验
