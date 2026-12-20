---
type: reference
native: UIPasteboard.color
---

# `UIPasteboard`: `color` property

The **`color`** property is the first color on the clipboard. Reading it fetches the content; writing it replaces the content.

## Value

[`UIColor`](../ui-color.md) | `null`.

- Readable and writable.
- Reading: the first color as a `UIColor` instance, or `null` when there is no color on the clipboard.
- Writing a `UIColor`: replaces all the existing content of the clipboard, as one item.
- Writing `null` or `undefined`: clears the clipboard.

> **Note:** When the content comes from another app, reading `color` shows a system prompt, and the line does not return until the user responds. See [The system prompt when reading](../ui-pasteboard.md#the-system-prompt-when-reading).

### Invalid values

Passing a non-`UIColor` value (such as a string, number, or other native object) throws `TypeError` (for example, `color needs a native object or null, got "not-a-color"`), and the clipboard does not change; see [`UIColor`](../ui-color.md#type-validation).

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.color = UIColor.redColor;
console.log(scratch.color instanceof UIColor, scratch.hasColors);
UIPasteboard.removePasteboardWithName(scratch.name);
```

**Result**: Prints `true true`.

## Corresponding iOS API

`UIPasteboard.color`. Both ObjC and JS use `UIColor` objects (or `null`).

## See also

- [`colors`](colors.md): all the colors
- [`UIColor`](../ui-color.md): `UIColor` objects and type validation
