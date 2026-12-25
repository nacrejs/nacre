---
type: reference
native: "android.content.ClipDescription#getLabel"
---

# `ClipDescription`：`label` 属性

**`label`** 只读属性是给用户看的标签，说明这份内容是什么，比如 `'订单号'`。它是放上剪贴板的那个 App 起的。

## 值

字符串，或者 `null`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 没有标签时是 `null`。
- 用 [`new ClipData()`](../clip-data/constructor.md) 建的：是构造时给的 `label`，照 `String()` 转过；没给是 `null`。
- 从剪贴板读到的：是放上剪贴板的那个 App 给的标签。

## 示例

```js
// @ts-expect-error 数照 String() 转成字符串
const clip = new ClipData({ label: 5, items: [{ text: '42' }] });
console.log(typeof clip.description.label, clip.description.label);
```

**结果**：控制台输出 `string 5`。

## 对应的 Android API

`ClipDescription.getLabel()`。Java 得到 `CharSequence`，这里是字符串。

## 参见

- [`ClipData()`](../clip-data/constructor.md)：构造时给标签
