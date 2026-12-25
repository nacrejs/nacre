---
type: reference
native: "-[UIPasteboard setValue:forPasteboardType:]"
---

# `UIPasteboard`：`setValue()` 方法

**`setValue()`** 方法用一种类型放一个值，替换剪贴板里原有的全部内容。

## 语法

```
setValue(value, { forPasteboardType })
```

### 参数

**`value`**

要放的值：字符串、有限的数、布尔、`Date`、`Blob`、只含这几种的数组和普通对象，或者一个 [`URL`](../url.md) 对象。见[值怎么对应](../ui-pasteboard.md#值怎么对应)。图片、颜色、带格式的文字用 [`items`](items.md) 放。

**`options.forPasteboardType`**

类型标识符，字符串，必填。不是字符串时按 `String()` 转换。见[条目和类型](../ui-pasteboard.md#条目和类型)。

### 返回值

无（`undefined`）。

### 异常

写错时剪贴板不变。

**`TypeError`**

- 没有传 `forPasteboardType`：`setValue: options.forPasteboardType is required`。

**`DataCloneError`**

- 值是剪贴板放不了的东西，报错写出是哪个位置，比如 `setValue: value: symbol cannot be put on the pasteboard; …`。
- 值是 `UIImage`、`UIColor`、`NSAttributedString`：`setValue: value: a UIImage cannot be set with setValue; put it in an item`。

## 说明

- 放完之后剪贴板里只有一条，这一条只有这一种表示。要一条里放几种表示，用 [`items`](items.md)。
- 类型和值要对得上：系统不检查 `'public.utf8-plain-text'` 下放的是不是文字。放的是数，[`string`](string.md) 读到的是什么由系统决定。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.setValue('by value', { forPasteboardType: 'public.utf8-plain-text' });
console.log(scratch.string);
scratch.setValue(7, { forPasteboardType: 'com.example.number' });
console.log(scratch.valueForPasteboardType('com.example.number'));
UIPasteboard.removePasteboardWithName(scratch.name);
```

**结果**：先输出 `by value`，再输出 `7`。

## 对应的 iOS API

`-[UIPasteboard setValue:forPasteboardType:]`。

## 参见

- [`valueForPasteboardType()`](valueforpasteboardtype.md)：按类型读回来
- [`setData()`](setdata.md)：放原始字节
