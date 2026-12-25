---
type: reference
native: "-[UIPasteboard containsPasteboardTypes:inItemSet:]"
---

# `UIPasteboard`：`containsPasteboardTypes()` 方法

**`containsPasteboardTypes()`** 方法查剪贴板里有没有某几种类型的表示。它只查询，不取内容，不会弹出系统提示。

## 语法

```
containsPasteboardTypes(types)
containsPasteboardTypes(types, { inItemSet })
```

### 参数

**`types`**

类型标识符的数组。元素不是字符串时按 `String()` 转换。

**`options.inItemSet`**

条目下标的数组，或者 `null`，可选。

- 不传：只看第一条。
- 传数组，比如 `[0, 1]`：看这几条。下标按 `Number()` 转换后向零取整。
- 传 `null`：看全部条目。

### 返回值

布尔。看的这些条目里有 `types` 里的类型时是 `true`，没有时是 `false`。

### 异常

**`TypeError`**

- `types` 不是数组：`containsPasteboardTypes: types must be an array of strings, got "public.utf8-plain-text"`。
- `inItemSet` 写错，报错和 [`valuesForPasteboardType()`](valuesforpasteboardtype.md#异常) 一样。

**`RangeError`**

- 有一个下标超出范围：`item index 5 is out of range: the pasteboard has 3 items`。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.items = [{ 'public.utf8-plain-text': 'a' }, { 'com.example.number': 4 }];
console.log(scratch.containsPasteboardTypes(['com.example.number']));
console.log(scratch.containsPasteboardTypes(['com.example.number'], { inItemSet: [1] }));
UIPasteboard.removePasteboardWithName(scratch.name);
```

**结果**：先输出 `false`（第一条里没有），再输出 `true`。

## 对应的 iOS API

`-[UIPasteboard containsPasteboardTypes:]` 和 `-[UIPasteboard containsPasteboardTypes:inItemSet:]`，是不是带 `inItemSet` 选哪一个。

## 参见

- [`pasteboardTypes`](pasteboardtypes.md)：第一条有哪几种
- [`itemSetWithPasteboardTypes()`](itemsetwithpasteboardtypes.md)：哪几条带着
