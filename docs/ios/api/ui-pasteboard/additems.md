---
type: reference
native: "-[UIPasteboard addItems:]"
---

# `UIPasteboard`：`addItems()` 方法

**`addItems()`** 方法在剪贴板原有的内容后面加几条。

## 语法

```
addItems(items)
```

### 参数

**`items`**

对象的数组，一个对象是一条。写法和 [`items`](items.md) 属性一样，见[条目和类型](../ui-pasteboard.md#条目和类型)。

### 返回值

无（`undefined`）。

### 异常

写错时剪贴板不变。报错和 [`items`](items.md#写错时) 属性一样：写法不对抛 `TypeError`，值是剪贴板放不了的东西抛 `DataCloneError`。

## 说明

- 加在最后：原来有 1 条、加 2 条，之后有 3 条，新加的下标是 1 和 2。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'three';
scratch.addItems([{ 'public.utf8-plain-text': 'four' }, { 'com.example.number': 4 }]);
console.log(scratch.numberOfItems, scratch.strings);
UIPasteboard.removePasteboardWithName(scratch.name);
```

**结果**：输出 `3 ["three", "four"]`。

## 对应的 iOS API

`-[UIPasteboard addItems:]`。

## 参见

- [`setItems()`](setitems.md)：替换全部的内容
