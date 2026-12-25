---
type: reference
native: "-[UIPasteboard itemSetWithPasteboardTypes:]"
---

# `UIPasteboard`：`itemSetWithPasteboardTypes()` 方法

**`itemSetWithPasteboardTypes()`** 方法找出带着某几种类型的条目的下标。它只查询，不取内容，不会弹出系统提示。

## 语法

```
itemSetWithPasteboardTypes(types)
```

### 参数

**`types`**

类型标识符的数组。元素不是字符串时按 `String()` 转换。

### 返回值

下标的数组，从小到大。没有一条带着这些类型时是 `null`。

### 异常

**`TypeError`**

- `types` 不是数组：`itemSetWithPasteboardTypes: types must be an array of strings, got …`。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.items = [
  { 'public.utf8-plain-text': 'a' },
  { 'public.utf8-plain-text': 'b' },
  { 'com.example.number': 4 },
];
console.log(scratch.itemSetWithPasteboardTypes(['public.utf8-plain-text']));
console.log(scratch.itemSetWithPasteboardTypes(['com.example.none']));
UIPasteboard.removePasteboardWithName(scratch.name);
```

**结果**：先输出 `[0, 1]`，再输出 `null`。

## 对应的 iOS API

`-[UIPasteboard itemSetWithPasteboardTypes:]`。返回的 `NSIndexSet` 写成下标的数组。

## 参见

- [`valuesForPasteboardType()`](valuesforpasteboardtype.md)：拿着下标去取值
