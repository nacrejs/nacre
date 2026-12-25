---
type: reference
native: "-[UIPasteboard dataForPasteboardType:]"
---

# `UIPasteboard`: `dataForPasteboardType()` method

The **`dataForPasteboardType()`** method fetches the raw bytes of one type.

## Syntax

```
dataForPasteboardType(type)
dataForPasteboardType(type, { inItemSet })
```

### Parameters

**`type`**

A type identifier, a string. A value that is not a string is converted with `String()`.

**`options.inItemSet`**

An array of item indexes, or `null`, optional.

- Omitted: only the first item is covered, and a `Blob` is returned.
- An array, such as `[0, 1]`: these items are covered, and an array of `Blob` is returned. Indexes are converted with `Number()`, then truncated toward zero.
- `null`: all items are covered, and an array of `Blob` is returned.

### Return value

- Without `inItemSet`: a [`Blob`](../blob.md) whose `type` is the empty string. When the first item does not have this type, it is `null`.
- With `inItemSet`: an array of `Blob`, one for each item that has this type. What it returns when no item has this type is decided by the system.

### Exceptions

**`TypeError`**

- `inItemSet` is neither an array nor `null`: `dataForPasteboardType: inItemSet must be an array of item indexes or null, got 1`.
- An index is not a number: `dataForPasteboardType: inItemSet[0] must be a finite number, got "a"`.

**`RangeError`**

- An index is out of range: `item index 5 is out of range: the pasteboard has 2 items`.

## Description

- Whatever value was originally put, what you get here are the bytes of that representation. For example, text gives its UTF-8 bytes; turn them back into a string with `await blob.text()`.
- When the content comes from another app, a system prompt appears, and the line does not return until the user responds. See [The system prompt when reading](../ui-pasteboard.md#the-system-prompt-when-reading).

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.items = [
  { 'com.example.bin': new Blob([Uint8Array.of(1)]) },
  { 'com.example.bin': new Blob([Uint8Array.of(2, 3)]) },
];
const list = scratch.dataForPasteboardType('com.example.bin', { inItemSet: [0, 1] });
console.log(list === null ? null : list.map((b) => b.size));
UIPasteboard.removePasteboardWithName(scratch.name);
```

**Result**: Prints `[1, 2]`.

## Corresponding iOS API

`-[UIPasteboard dataForPasteboardType:]` and `-[UIPasteboard dataForPasteboardType:inItemSet:]`; which one is used depends on whether `inItemSet` is passed. `NSData` is `Blob`, and `NSIndexSet` is an array of indexes.

## See also

- [`setData()`](setdata.md)
- [`valueForPasteboardType()`](valueforpasteboardtype.md): fetches it as a JS value
