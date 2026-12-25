---
type: reference
native: "-[UIPasteboard setItems:options:]"
---

# `UIPasteboard`：`setItems()` 方法

**`setItems()`** 方法替换剪贴板里的全部内容，可以同时设过期时间、让内容只留在这台设备上。

## 语法

```
setItems(items)
setItems(items, { expirationDate, localOnly })
```

### 参数

**`items`**

对象的数组，一个对象是一条，键是类型标识符，值是这种表示的内容。写法和 [`items`](items.md) 属性一样，见[条目和类型](../ui-pasteboard.md#条目和类型)。

**`options.expirationDate`**

`Date`，可选。到了这个时刻，系统把这次写进去的内容清掉。不传或者传 `null` 不过期。

**`options.localOnly`**

布尔，可选，默认 `false`。`true`：内容只留在这台设备上，不经「通用剪贴板」同步到用户的其他设备（同一个 Apple 账号的 Mac、iPad 在附近时，在一台上复制，能在另一台上粘贴）。

整个 options 传 `null` 或 `undefined` 当成空对象。

### 返回值

无（`undefined`）。

### 异常

写错时剪贴板不变。

**`TypeError`**

- `items` 写错，报错和 [`items`](items.md#写错时) 属性一样。
- `expirationDate` 不是 `Date`：`setItems: options.expirationDate must be a Date, got 1765432100000`。是无效的 `Date`：`setItems: options.expirationDate must be a valid Date, got an invalid one`。

**`DataCloneError`**

值是剪贴板放不了的东西，报错和 [`items`](items.md#写错时) 属性一样。

## 说明

- 过期之后内容被清掉：[`numberOfItems`](numberofitems.md) 变成 0。
- 过期时间是一个时刻，不是一段时长。要「60 秒后过期」，写 `new Date(Date.now() + 60_000)`。

## 示例

```js
const pasteboard = UIPasteboard.generalPasteboard;
pasteboard.setItems([{ 'public.utf8-plain-text': '482913' }], {
  expirationDate: new Date(Date.now() + 60_000),
  localOnly: true,
});
```

**效果**：验证码放进系统剪贴板，60 秒后被系统清掉；不会同步到用户的其他设备。

## 对应的 iOS API

`-[UIPasteboard setItems:options:]`。options 的两个键 `UIPasteboardOptionExpirationDate`、`UIPasteboardOptionLocalOnly` 写成 `expirationDate`、`localOnly`。

## 参见

- [`items`](items.md)
- [`addItems()`](additems.md)
- [放一段会过期的内容](../../guides/clipboard.md#放一段会过期的内容)
