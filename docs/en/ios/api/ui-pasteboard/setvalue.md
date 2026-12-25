---
type: reference
native: "-[UIPasteboard setValue:forPasteboardType:]"
---

# `UIPasteboard`: `setValue()` method

The **`setValue()`** method puts one value under one type, replacing all the existing content of the clipboard.

## Syntax

```
setValue(value, { forPasteboardType })
```

### Parameters

**`value`**

The value to put: a string, a finite number, a boolean, a `Date`, a `Blob`, arrays and plain objects containing only these, or a [`URL`](../url.md) object. See [How values map](../ui-pasteboard.md#how-values-map). Put images, colors, and formatted text with [`items`](items.md).

**`options.forPasteboardType`**

A type identifier, a string, required. A value that is not a string is converted with `String()`. See [Items and types](../ui-pasteboard.md#items-and-types).

### Return value

None (`undefined`).

### Exceptions

On an invalid write, the clipboard does not change.

**`TypeError`**

- `forPasteboardType` not passed: `setValue: options.forPasteboardType is required`.

**`DataCloneError`**

- The value is something the clipboard cannot hold; the message names the position, for example `setValue: value: symbol cannot be put on the pasteboard; …`.
- The value is a `UIImage`, `UIColor`, or `NSAttributedString`: `setValue: value: a UIImage cannot be set with setValue; put it in an item`.

## Description

- Afterward the clipboard holds only one item, and that item has only this one representation. To put several representations in one item, use [`items`](items.md).
- The type and the value must match: the system does not check whether what is under `'public.utf8-plain-text'` is text. When a number is put there, what [`string`](string.md) reads is decided by the system.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.setValue('by value', { forPasteboardType: 'public.utf8-plain-text' });
console.log(scratch.string);
scratch.setValue(7, { forPasteboardType: 'com.example.number' });
console.log(scratch.valueForPasteboardType('com.example.number'));
UIPasteboard.removePasteboardWithName(scratch.name);
```

**Result**: First prints `by value`, then prints `7`.

## Corresponding iOS API

`-[UIPasteboard setValue:forPasteboardType:]`.

## See also

- [`valueForPasteboardType()`](valueforpasteboardtype.md): reads it back by type
- [`setData()`](setdata.md): puts raw bytes
