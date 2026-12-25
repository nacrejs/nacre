---
type: reference
native: UIPasteboardChangedNotification
---

# `UIPasteboard`：`change` 事件

**`change`** 事件在这个 App 自己修改了这个剪贴板的内容时派发。别的 App 修改剪贴板时不派发。

## 语法

```
pasteboard.addEventListener('change', (event) => { })
```

## 事件对象

[`UIPasteboardChangeEvent`](../ui-pasteboard-change-event.md)。除了 `type`、`target`，还带：

- [`typesAdded`](../ui-pasteboard-change-event/typesadded.md)：这次变化加进来的类型标识符。
- [`typesRemoved`](../ui-pasteboard-change-event/typesremoved.md)：这次变化去掉的类型标识符。

新的内容从剪贴板上读，计数从 [`changeCount`](changecount.md) 读。

不能取消。

## 什么时候派发

- 这个 App 写了这个剪贴板：写 [`string`](string.md)、[`items`](items.md) 这些属性，调用 [`setItems()`](setitems.md)、[`addItems()`](additems.md)、[`setValue()`](setvalue.md)、[`setData()`](setdata.md)，包括写 `null` 清空。
- 系统剪贴板和 App 自己的剪贴板都会派发，各自在自己身上。
- **一次写入可能派发不止一次。** 系统剪贴板上，真机写入一次收到 2 次 `change`；模拟器上连续写入两次收到 4 次。所以不要用收到事件的次数来计数，要知道变了几次读 `changeCount`。回调里的操作要能重复执行。
- **回调不是在写入的那一行同步执行，而是稍后执行。** 连续写两次时，回调里读到的 `changeCount` 是同一个值：回调执行时两次写入都已经完成。
- **别的 App 修改剪贴板时不派发**。App 在后台期间内容有没有变，回到前台后比较 `changeCount`。
- 只有添加了监听器才会派发。用 `removeEventListener()` 移除。
- 监听别的名字不会报错：它被当成自定义事件，只有自己用 `dispatchEvent()` 派发时才会触发。

## 示例

```js
const pasteboard = UIPasteboard.generalPasteboard;
pasteboard.addEventListener('change', (event) => {
  console.log('加进来的类型：' + event.typesAdded.join(', '));
});

pasteboard.string = '新的内容';
```

**效果**：输出 `加进来的类型：…`，列出的类型里有 `public.utf8-plain-text`。

## 对应的 iOS API

`UIPasteboardChangedNotification`。通知的 `userInfo` 里 `UIPasteboardChangedTypesAddedKey`、`UIPasteboardChangedTypesRemovedKey` 两个键，是事件对象上的 `typesAdded`、`typesRemoved`。

## 参见

- [`UIPasteboardChangeEvent`](../ui-pasteboard-change-event.md)
- [`changeCount`](changecount.md)：别的 App 改了内容时怎么得知
