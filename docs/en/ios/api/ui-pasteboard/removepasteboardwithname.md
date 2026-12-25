---
type: reference
native: "+[UIPasteboard removePasteboardWithName:]"
---

# `UIPasteboard.removePasteboardWithName()` static method

The **`UIPasteboard.removePasteboardWithName()`** static method removes one of the app's own clipboards, along with its content.

## Syntax

```
UIPasteboard.removePasteboardWithName(name)
```

### Parameters

**`name`**

The clipboard's name, a string. A value that is not a string is converted with `String()`.

### Return value

None (`undefined`).

### Exceptions

None. When there is no clipboard with this name, it does nothing.

## Description

- After removal, [`UIPasteboard.pasteboardWithName()`](pasteboardwithname.md) gets `null` for this name (unless it is called with `{ create: true }` to create a new one).
- After removal, the `UIPasteboard` object you still hold is no longer the clipboard that can be found by name; don't use it anymore.
- The system clipboard cannot be removed.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Temporary';
UIPasteboard.removePasteboardWithName(scratch.name);
console.log(UIPasteboard.pasteboardWithName(scratch.name));
```

**Result**: Prints `null`.

## Corresponding iOS API

`+[UIPasteboard removePasteboardWithName:]`.

## See also

- [`UIPasteboard.pasteboardWithName()`](pasteboardwithname.md)
- [`UIPasteboard.pasteboardWithUniqueName()`](pasteboardwithuniquename.md)
