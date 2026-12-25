---
type: reference
native: "-[UIPasteboard dataForPasteboardType:]"
---

# `UIPasteboard`：`dataForPasteboardType()` 方法

**`dataForPasteboardType()`** 方法取出某种类型的原始字节。

## 语法

```
dataForPasteboardType(type)
dataForPasteboardType(type, { inItemSet })
```

### 参数

**`type`**

类型标识符，字符串。不是字符串时按 `String()` 转换。

**`options.inItemSet`**

条目下标的数组，或者 `null`，可选。

- 不传：只看第一条，返回一个 `Blob`。
- 传数组，比如 `[0, 1]`：看这几条，返回 `Blob` 的数组。下标按 `Number()` 转换后向零取整。
- 传 `null`：看全部条目，返回 `Blob` 的数组。

### 返回值

- 不传 `inItemSet`：[`Blob`](../blob.md)，它的 `type` 是空字符串。第一条里没有这种类型时是 `null`。
- 传了 `inItemSet`：`Blob` 的数组，每条带着这种类型的条目给一个。没有一条带着这种类型时，返回什么由系统决定。

### 异常

**`TypeError`**

- `inItemSet` 不是数组也不是 `null`：`dataForPasteboardType: inItemSet must be an array of item indexes or null, got 1`。
- 有一个下标不是数：`dataForPasteboardType: inItemSet[0] must be a finite number, got "a"`。

**`RangeError`**

- 有一个下标超出范围：`item index 5 is out of range: the pasteboard has 2 items`。

## 说明

- 不管当初放的是什么值，这里拿到的都是那种表示的字节。比如文字拿到的是它的 UTF-8 字节，用 `await blob.text()` 变回字符串。
- 内容来自别的 App 时会弹出系统提示，用户回应之前这一行不返回。见[读取时的系统提示](../ui-pasteboard.md#读取时的系统提示)。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.items = [
  { 'com.example.bin': new Blob([Uint8Array.of(1)]) },
  { 'com.example.bin': new Blob([Uint8Array.of(2, 3)]) },
];
const list = scratch.dataForPasteboardType('com.example.bin', { inItemSet: [0, 1] });
console.log(list === null ? null : list.map((b) => b.size));
UIPasteboard.removePasteboardWithName(scratch.name);
```

**结果**：输出 `[1, 2]`。

## 对应的 iOS API

`-[UIPasteboard dataForPasteboardType:]` 和 `-[UIPasteboard dataForPasteboardType:inItemSet:]`，是不是带 `inItemSet` 选哪一个。`NSData` 是 `Blob`，`NSIndexSet` 是下标的数组。

## 参见

- [`setData()`](setdata.md)
- [`valueForPasteboardType()`](valueforpasteboardtype.md)：取成 JS 的值
