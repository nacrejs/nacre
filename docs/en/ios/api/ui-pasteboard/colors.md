---
type: reference
native: UIPasteboard.colors
---

# `UIPasteboard`: `colors` property

The **`colors`** property is all the colors on the clipboard, one per item. Reading it fetches the content; writing it replaces the content.

## Value

[`UIColor`](../ui-color.md)[] | `null`.

- Readable and writable.
- Reading: one `UIColor` object for each item that has a color, or `null` when there is no color on the clipboard.
- Writing an array: replaces all the existing content of the clipboard, putting each color in its own item.
- Writing `null`, `undefined`, or the empty array `[]`: clears the clipboard.
- Every read gives a new array; changing it does not affect the clipboard.

> **Note:** When the content comes from another app, reading `colors` shows a system prompt, and the line does not return until the user responds. See [The system prompt when reading](../ui-pasteboard.md#the-system-prompt-when-reading).

### Invalid values

- Writing something that is not an array (and not `null` / `undefined`) throws `TypeError`: `colors must be an array of UIColor or null, got …`.
- If one element in the array is not a `UIColor` (including strings, numbers, or `null`): throws `TypeError` (for example, `colors[1] needs a UIColor`), the whole write has no effect, and the clipboard does not change; see [`UIColor`](../ui-color.md#type-validation).

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.colors = [UIColor.blueColor, UIColor.greenColor];
console.log(scratch.numberOfItems, scratch.colors?.length);
UIPasteboard.removePasteboardWithName(scratch.name);
```

**Result**: Prints `2 2`.

## Corresponding iOS API

`UIPasteboard.colors`. Both ObjC and JS use arrays of `UIColor` (or `null`).

## See also

- [`color`](color.md): reads and writes only the first one
