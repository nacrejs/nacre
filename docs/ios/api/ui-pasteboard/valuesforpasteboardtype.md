---
type: reference
native: "-[UIPasteboard valuesForPasteboardType:inItemSet:]"
---

# `UIPasteboard`：`valuesForPasteboardType()` 方法

**`valuesForPasteboardType()`** 方法取出几条内容里某种类型的值。

## 语法

```
valuesForPasteboardType(type)
valuesForPasteboardType(type, { inItemSet })
```

### 参数

**`type`**

类型标识符，字符串。不是字符串时按 `String()` 转换。

**`options.inItemSet`**

条目下标的数组，可选，比如 `[0, 2]`。下标从 0 开始，按 `Number()` 转换后向零取整。不传或者传 `null`：全部条目。

### 返回值

数组，每条带着这种类型的条目给一个值，值的对应见[值怎么对应](../ui-pasteboard.md#值怎么对应)。没有一条带着这种类型时，返回什么由系统决定。

### 异常

**`TypeError`**

- `inItemSet` 不是数组：`valuesForPasteboardType: inItemSet must be an array of item indexes or null, got 1`。
- 有一个下标不是数：`valuesForPasteboardType: inItemSet[0] must be a finite number, got "a"`。

**`RangeError`**

- 有一个下标超出范围（负数，或者不小于 [`numberOfItems`](numberofitems.md)）：`item index 5 is out of range: the pasteboard has 3 items`。

## 说明

内容来自别的 App 时会弹出系统提示，用户回应之前这一行不返回。见[读取时的系统提示](../ui-pasteboard.md#读取时的系统提示)。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.strings = ['three', 'four'];
console.log(scratch.valuesForPasteboardType('public.utf8-plain-text', { inItemSet: [0, 1] }));
UIPasteboard.removePasteboardWithName(scratch.name);
```

**结果**：输出 `["three", "four"]`。

## 对应的 iOS API

`-[UIPasteboard valuesForPasteboardType:inItemSet:]`。ObjC 里的 `NSIndexSet` 写成下标的数组；不传 `inItemSet` 等于传 `nil`。

## 参见

- [`valueForPasteboardType()`](valueforpasteboardtype.md)：只看第一条
- [`itemSetWithPasteboardTypes()`](itemsetwithpasteboardtypes.md)：先查哪几条带着这种类型
