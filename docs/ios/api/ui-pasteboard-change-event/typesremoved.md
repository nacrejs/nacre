---
type: reference
native: UIPasteboardChangedTypesRemovedKey
---

# `UIPasteboardChangeEvent`：`typesRemoved` 属性

**`typesRemoved`** 属性是这次变化去掉的类型标识符。

## 值

字符串的数组，冻结的。

- 只读。给它赋值抛 `TypeError`。数组本身也改不了。
- 每个元素是一个类型标识符，见[条目和类型](../ui-pasteboard.md#条目和类型)。
- 新内容替换旧内容时，旧内容的类型在这里。
- 用 [`new`](constructor.md) 创建时没给，是空数组。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.addEventListener('change', (e) => {
  console.log('去掉的类型：' + e.typesRemoved.join(', '));
});
scratch.string = 'one';
scratch.URL = 'https://example.com/';
```

**效果**：稍后输出几行 `去掉的类型：…`。

## 对应的 iOS API

`UIPasteboardChangedNotification` 的 `userInfo[UIPasteboardChangedTypesRemovedKey]`。

## 参见

- [`typesAdded`](typesadded.md)
