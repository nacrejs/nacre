---
type: reference
native: UIPasteboard.hasColors
---

# `UIPasteboard`: `hasColors` property

The **`hasColors`** property tells whether there is a color on the clipboard. It only queries; it does not fetch the content and does not show a system prompt.

## Value

A boolean.

- Read-only; assigning to it throws `TypeError`.
- `true`: at least one item is a color. A `UIColor` put with [`items`](items.md) under the `'automatic'` key also counts.
- `false`: there is none.
- When this app itself changes the content, the [`change`](change-event.md) event fires. There is no event when another app changes the content; read it again after returning to the foreground.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.color = UIColor.systemBlueColor;
console.log(scratch.hasColors);
UIPasteboard.removePasteboardWithName(scratch.name);
```

**Result**: Prints `true`.

## Corresponding iOS API

`UIPasteboard.hasColors`.

## See also

- [`color`](color.md)
