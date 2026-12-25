---
type: reference
native: "-[UIPasteboard itemSetWithPasteboardTypes:]"
---

# `UIPasteboard`: `itemSetWithPasteboardTypes()` method

The **`itemSetWithPasteboardTypes()`** method finds the indexes of the items that have certain types. It only queries; it does not fetch the content and does not show a system prompt.

## Syntax

```
itemSetWithPasteboardTypes(types)
```

### Parameters

**`types`**

An array of type identifiers. Elements that are not strings are converted with `String()`.

### Return value

An array of indexes, in ascending order. When no item has these types, it is `null`.

### Exceptions

**`TypeError`**

- `types` is not an array: `itemSetWithPasteboardTypes: types must be an array of strings, got …`.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.items = [
  { 'public.utf8-plain-text': 'a' },
  { 'public.utf8-plain-text': 'b' },
  { 'com.example.number': 4 },
];
console.log(scratch.itemSetWithPasteboardTypes(['public.utf8-plain-text']));
console.log(scratch.itemSetWithPasteboardTypes(['com.example.none']));
UIPasteboard.removePasteboardWithName(scratch.name);
```

**Result**: First prints `[0, 1]`, then prints `null`.

## Corresponding iOS API

`-[UIPasteboard itemSetWithPasteboardTypes:]`. The returned `NSIndexSet` is written as an array of indexes.

## See also

- [`valuesForPasteboardType()`](valuesforpasteboardtype.md): fetches values with the indexes
