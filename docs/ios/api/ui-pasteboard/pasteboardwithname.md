---
type: reference
native: "+[UIPasteboard pasteboardWithName:create:]"
---

# `UIPasteboard.pasteboardWithName()` 静态方法

**`UIPasteboard.pasteboardWithName()`** 静态方法按名字取 App 自己的一个剪贴板。没有这个名字的剪贴板时，可以顺便建一个。

## 语法

```
UIPasteboard.pasteboardWithName(name)
UIPasteboard.pasteboardWithName(name, { create })
```

### 参数

**`name`**

剪贴板的名字，字符串。不是字符串时按 `String()` 转换，`null` 和 `undefined` 转成空字符串。名字用反过来写的域名开头，比如 `'com.example.shop.cart'`，免得和同一个开发者团队的别的 App 重名。

**`options.create`**

布尔，可选，默认 `false`。

- `true`：没有这个名字的剪贴板时建一个，名字就是 `name`。
- `false`：没有时返回 `null`。

### 返回值

`UIPasteboard`。没有这个名字的剪贴板、又没有要求建时是 `null`。

### 异常

无。

## 说明

- App 自己的剪贴板不会碰到系统剪贴板，写它不会改掉用户复制的内容。读它也不会弹出[系统提示](../ui-pasteboard.md#读取时的系统提示)：里面的内容只能是这个 App（或者同一个开发者团队的 App）写的；按 iOS 的规则，也可以和同一个开发者团队的别的 App 共用。
- 它的内容在 App 退出之后还在（[`isPersistent`](ispersistent.md) 是 `true`），直到用 [`UIPasteboard.removePasteboardWithName()`](removepasteboardwithname.md) 删掉，或者 App 被卸载。
- 按同一个名字再取一次，得到的是同一个对象。

## 示例

```js
const cart = UIPasteboard.pasteboardWithName('com.example.shop.cart', { create: true });
if (cart !== null) {
  cart.string = 'SKU-1001';
  console.log(cart.name, cart.string);
}
```

**结果**：输出 `com.example.shop.cart SKU-1001`。系统剪贴板里的内容不变。

## 对应的 iOS API

`+[UIPasteboard pasteboardWithName:create:]`。`create` 是 options 的成员，不传等于 `NO`。

## 参见

- [`UIPasteboard.pasteboardWithUniqueName()`](pasteboardwithuniquename.md)：不用自己起名字
- [`UIPasteboard.removePasteboardWithName()`](removepasteboardwithname.md)
- [App 自己的剪贴板](../../guides/clipboard.md#只在-app-里面复制粘贴)
