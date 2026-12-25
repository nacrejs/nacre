---
type: reference
native: "-[UIPasteboard setItems:options:]"
---

# `UIPasteboard`: `setItems()` method

The **`setItems()`** method replaces all the content of the clipboard, and can at the same time set an expiration time and keep the content on this device only.

## Syntax

```
setItems(items)
setItems(items, { expirationDate, localOnly })
```

### Parameters

**`items`**

An array of objects, one object per item, whose keys are type identifiers and whose values are the content of each representation. Written the same way as the [`items`](items.md) property; see [Items and types](../ui-pasteboard.md#items-and-types).

**`options.expirationDate`**

A `Date`, optional. At this moment, the system clears the content written by this call. Omitting it or passing `null` means it does not expire.

**`options.localOnly`**

A boolean, optional; defaults to `false`. `true`: the content stays on this device only and is not synced to the user's other devices through Universal Clipboard (when a Mac or iPad signed in to the same Apple Account is nearby, what is copied on one can be pasted on the other).

Passing `null` or `undefined` for the whole options is treated as an empty object.

### Return value

None (`undefined`).

### Exceptions

On an invalid write, the clipboard does not change.

**`TypeError`**

- `items` is invalid; the messages are the same as for the [`items`](items.md#invalid-values) property.
- `expirationDate` is not a `Date`: `setItems: options.expirationDate must be a Date, got 1765432100000`. It is an invalid `Date`: `setItems: options.expirationDate must be a valid Date, got an invalid one`.

**`DataCloneError`**

A value is something the clipboard cannot hold; the messages are the same as for the [`items`](items.md#invalid-values) property.

## Description

- After expiring, the content is cleared: [`numberOfItems`](numberofitems.md) becomes 0.
- The expiration time is a moment, not a duration. For "expire in 60 seconds", write `new Date(Date.now() + 60_000)`.

## Examples

```js
const pasteboard = UIPasteboard.generalPasteboard;
pasteboard.setItems([{ 'public.utf8-plain-text': '482913' }], {
  expirationDate: new Date(Date.now() + 60_000),
  localOnly: true,
});
```

**Effect**: The verification code is put on the system clipboard and cleared by the system after 60 seconds; it is not synced to the user's other devices.

## Corresponding iOS API

`-[UIPasteboard setItems:options:]`. The two options keys `UIPasteboardOptionExpirationDate` and `UIPasteboardOptionLocalOnly` are written as `expirationDate` and `localOnly`.

## See also

- [`items`](items.md)
- [`addItems()`](additems.md)
- [Put content that expires](../../guides/clipboard.md#put-content-that-expires)
