---
type: reference
native: "-[UIPasteboard containsPasteboardTypes:inItemSet:]"
---

# `UIPasteboard`: `containsPasteboardTypes()` method

The **`containsPasteboardTypes()`** method checks whether the clipboard has representations of certain types. It only queries; it does not fetch the content and does not show a system prompt.

## Syntax

```
containsPasteboardTypes(types)
containsPasteboardTypes(types, { inItemSet })
```

### Parameters

**`types`**

An array of type identifiers. Elements that are not strings are converted with `String()`.

**`options.inItemSet`**

An array of item indexes, or `null`, optional.

- Omitted: only the first item is covered.
- An array, such as `[0, 1]`: these items are covered. Indexes are converted with `Number()`, then truncated toward zero.
- `null`: all items are covered.

### Return value

A boolean. `true` when the covered items have a type in `types`; `false` when they don't.

### Exceptions

**`TypeError`**

- `types` is not an array: `containsPasteboardTypes: types must be an array of strings, got "public.utf8-plain-text"`.
- `inItemSet` is invalid; the messages are the same as for [`valuesForPasteboardType()`](valuesforpasteboardtype.md#exceptions).

**`RangeError`**

- An index is out of range: `item index 5 is out of range: the pasteboard has 3 items`.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.items = [{ 'public.utf8-plain-text': 'a' }, { 'com.example.number': 4 }];
console.log(scratch.containsPasteboardTypes(['com.example.number']));
console.log(scratch.containsPasteboardTypes(['com.example.number'], { inItemSet: [1] }));
UIPasteboard.removePasteboardWithName(scratch.name);
```

**Result**: First prints `false` (the first item doesn't have it), then prints `true`.

## Corresponding iOS API

`-[UIPasteboard containsPasteboardTypes:]` and `-[UIPasteboard containsPasteboardTypes:inItemSet:]`; which one is used depends on whether `inItemSet` is passed.

## See also

- [`pasteboardTypes`](pasteboardtypes.md): which types the first item has
- [`itemSetWithPasteboardTypes()`](itemsetwithpasteboardtypes.md): which items have them
