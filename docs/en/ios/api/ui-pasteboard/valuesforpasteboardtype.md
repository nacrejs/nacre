---
type: reference
native: "-[UIPasteboard valuesForPasteboardType:inItemSet:]"
---

# `UIPasteboard`: `valuesForPasteboardType()` method

The **`valuesForPasteboardType()`** method fetches the values of one type from several items.

## Syntax

```
valuesForPasteboardType(type)
valuesForPasteboardType(type, { inItemSet })
```

### Parameters

**`type`**

A type identifier, a string. A value that is not a string is converted with `String()`.

**`options.inItemSet`**

An array of item indexes, optional, such as `[0, 2]`. Indexes start at 0 and are converted with `Number()`, then truncated toward zero. Omitting it or passing `null`: all items.

### Return value

An array with one value for each item that has this type; for how values correspond, see [How values map](../ui-pasteboard.md#how-values-map). What it returns when no item has this type is decided by the system.

### Exceptions

**`TypeError`**

- `inItemSet` is not an array: `valuesForPasteboardType: inItemSet must be an array of item indexes or null, got 1`.
- An index is not a number: `valuesForPasteboardType: inItemSet[0] must be a finite number, got "a"`.

**`RangeError`**

- An index is out of range (negative, or not less than [`numberOfItems`](numberofitems.md)): `item index 5 is out of range: the pasteboard has 3 items`.

## Description

When the content comes from another app, a system prompt appears, and the line does not return until the user responds. See [The system prompt when reading](../ui-pasteboard.md#the-system-prompt-when-reading).

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.strings = ['three', 'four'];
console.log(scratch.valuesForPasteboardType('public.utf8-plain-text', { inItemSet: [0, 1] }));
UIPasteboard.removePasteboardWithName(scratch.name);
```

**Result**: Prints `["three", "four"]`.

## Corresponding iOS API

`-[UIPasteboard valuesForPasteboardType:inItemSet:]`. The `NSIndexSet` in ObjC is written as an array of indexes; omitting `inItemSet` is the same as passing `nil`.

## See also

- [`valueForPasteboardType()`](valueforpasteboardtype.md): covers only the first item
- [`itemSetWithPasteboardTypes()`](itemsetwithpasteboardtypes.md): first finds which items have this type
