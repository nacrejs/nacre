---
type: reference
native: "-[UIPasteboard pasteboardTypesForItemSet:]"
---

# `UIPasteboard`：`pasteboardTypesForItemSet()` 方法

**`pasteboardTypesForItemSet()`** 方法列出几条内容各有哪几种表示。它只查询，不取内容，不会弹出系统提示。

## 语法

```
pasteboardTypesForItemSet(itemSet)
```

### 参数

**`itemSet`**

条目下标的数组，比如 `[0, 2]`；或者 `null`，表示全部条目。下标按 `Number()` 转换后向零取整，比如 `1.7` 当成 `1`。

### 返回值

数组的数组：按下标从小到大，每条给一个类型标识符的数组。传 `null` 时每条都有一个。剪贴板是空的时候返回什么由系统决定。

### 异常

**`TypeError`**

- `itemSet` 不是数组也不是 `null`：`pasteboardTypesForItemSet: itemSet must be an array of item indexes or null, got 1`。
- 有一个下标不是数：`pasteboardTypesForItemSet: itemSet[0] must be a finite number, got "a"`。

**`RangeError`**

- 有一个下标超出范围：`item index 5 is out of range: the pasteboard has 3 items`。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.items = [
  { 'public.utf8-plain-text': 'a' },
  { 'public.utf8-plain-text': 'b' },
  { 'com.example.number': 4 },
];
console.log(scratch.pasteboardTypesForItemSet([0, 2]));
UIPasteboard.removePasteboardWithName(scratch.name);
```

**结果**：输出 `[["public.utf8-plain-text"], ["com.example.number"]]`。

## 对应的 iOS API

`-[UIPasteboard pasteboardTypesForItemSet:]`。`NSIndexSet` 写成下标的数组，`nil` 写成 `null`。

## 参见

- [`pasteboardTypes`](pasteboardtypes.md)：只看第一条
