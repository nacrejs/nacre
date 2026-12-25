---
type: reference
native: UIPasteboardChangedTypesAddedKey
---

# `UIPasteboardChangeEvent`：`typesAdded` 属性

**`typesAdded`** 属性是这次变化加进来的类型标识符。

## 值

字符串的数组，冻结的。

- 只读。给它赋值抛 `TypeError`。数组本身也改不了。
- 每个元素是一个类型标识符，比如 `'public.utf8-plain-text'`，见[条目和类型](../ui-pasteboard.md#条目和类型)。
- 写 [`string`](../ui-pasteboard/string.md) 之后，里面有 `'public.utf8-plain-text'`。系统还会加别的哪些文字类型，由系统决定。
- 用 [`new`](constructor.md) 创建时没给，是空数组。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.addEventListener('change', (e) => {
  if (e.typesAdded.includes('public.utf8-plain-text')) {
    console.log('放进来了文字');
  }
});
scratch.string = 'watched';
```

**效果**：稍后输出 `放进来了文字`。

## 对应的 iOS API

`UIPasteboardChangedNotification` 的 `userInfo[UIPasteboardChangedTypesAddedKey]`。

## 参见

- [`typesRemoved`](typesremoved.md)
