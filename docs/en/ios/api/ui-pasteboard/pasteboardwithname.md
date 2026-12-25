---
type: reference
native: "+[UIPasteboard pasteboardWithName:create:]"
---

# `UIPasteboard.pasteboardWithName()` static method

The **`UIPasteboard.pasteboardWithName()`** static method gets one of the app's own clipboards by name. When there is no clipboard with this name, it can create one at the same time.

## Syntax

```
UIPasteboard.pasteboardWithName(name)
UIPasteboard.pasteboardWithName(name, { create })
```

### Parameters

**`name`**

The clipboard's name, a string. A value that is not a string is converted with `String()`; `null` and `undefined` become the empty string. Start the name with a reversed domain name, such as `'com.example.shop.cart'`, so it does not clash with other apps from the same developer team.

**`options.create`**

A boolean, optional; defaults to `false`.

- `true`: when there is no clipboard with this name, create one named `name`.
- `false`: when there is none, return `null`.

### Return value

A `UIPasteboard`. `null` when there is no clipboard with this name and creating one was not requested.

### Exceptions

None.

## Description

- The app's own clipboards never touch the system clipboard; writing one does not replace what the user copied. Reading one does not show the [system prompt](../ui-pasteboard.md#the-system-prompt-when-reading) either: its content can only have been written by this app (or by an app from the same developer team); per iOS rules, it can also be shared with other apps from the same developer team.
- Its content stays after the app quits ([`isPersistent`](ispersistent.md) is `true`), until it is removed with [`UIPasteboard.removePasteboardWithName()`](removepasteboardwithname.md) or the app is uninstalled.
- Getting it again by the same name gives the same object.

## Examples

```js
const cart = UIPasteboard.pasteboardWithName('com.example.shop.cart', { create: true });
if (cart !== null) {
  cart.string = 'SKU-1001';
  console.log(cart.name, cart.string);
}
```

**Result**: Prints `com.example.shop.cart SKU-1001`. The content of the system clipboard does not change.

## Corresponding iOS API

`+[UIPasteboard pasteboardWithName:create:]`. `create` is a member of options; omitting it is the same as `NO`.

## See also

- [`UIPasteboard.pasteboardWithUniqueName()`](pasteboardwithuniquename.md): no need to choose a name yourself
- [`UIPasteboard.removePasteboardWithName()`](removepasteboardwithname.md)
- [The app's own clipboard](../../guides/clipboard.md#copy-and-paste-only-within-the-app)
