---
type: reference
native: "-[UIPasteboard pasteboardTypesForItemSet:]"
---

# `UIPasteboard`: `pasteboardTypesForItemSet()` method

The **`pasteboardTypesForItemSet()`** method lists the representations each of several items has. It only queries; it does not fetch the content and does not show a system prompt.

## Syntax

```
pasteboardTypesForItemSet(itemSet)
```

### Parameters

**`itemSet`**

An array of item indexes, such as `[0, 2]`; or `null`, meaning all items. Indexes are converted with `Number()`, then truncated toward zero; for example, `1.7` is treated as `1`.

### Return value

An array of arrays: in ascending index order, one array of type identifiers per item. With `null`, there is one for every item. What it returns when the clipboard is empty is decided by the system.

### Exceptions

**`TypeError`**

- `itemSet` is neither an array nor `null`: `pasteboardTypesForItemSet: itemSet must be an array of item indexes or null, got 1`.
- An index is not a number: `pasteboardTypesForItemSet: itemSet[0] must be a finite number, got "a"`.

**`RangeError`**

- An index is out of range: `item index 5 is out of range: the pasteboard has 3 items`.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.items = [
  { 'public.utf8-plain-text': 'a' },
  { 'public.utf8-plain-text': 'b' },
  { 'com.example.number': 4 },
];
console.log(scratch.pasteboardTypesForItemSet([0, 2]));
UIPasteboard.removePasteboardWithName(scratch.name);
```

**Result**: Prints `[["public.utf8-plain-text"], ["com.example.number"]]`.

## Corresponding iOS API

`-[UIPasteboard pasteboardTypesForItemSet:]`. `NSIndexSet` is written as an array of indexes, and `nil` as `null`.

## See also

- [`pasteboardTypes`](pasteboardtypes.md): covers only the first item
