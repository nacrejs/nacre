---
type: reference
native: "android.widget.TextView#setHighlightColor"
---

# `TextView`: `highlightColor` property

The **`highlightColor`** property is the color under selected text. When the user selects a piece of text in selectable text ([`isTextSelectable`](istextselectable.md) is `true`) or in an [input field](../edit-text.md), this color is painted behind that text.

## Value

A [color](../colors.md) string.

- Readable: yes. What you read back is the string you wrote, with case and spaces unchanged.
- Writable: yes. It can be written while the view is free.
- Default: `'#00857766'`, teal at 40% opacity.
- With a semi-transparent color, the selected text can still be read through it.
- The color is a fixed value and doesn't change with the system's dark mode.

### Invalid values

Not a valid color: no exception is thrown, a warning is printed to the console, and the value doesn't change. For example:

```
[Nacre] highlightColor: "#GGG" is not a valid color, ignored
```

## Examples

```js
const orderNo = new TextView();
orderNo.text = 'Order no. 2026120500123';
orderNo.isTextSelectable = true;
orderNo.highlightColor = 'rgba(51, 102, 204, 0.3)';
console.log(orderNo.highlightColor);
```

**Result**: The console prints `rgba(51, 102, 204, 0.3)`. After being put in an activity, the text the user selects with a long press has a semi-transparent blue behind it.

## Corresponding Android API

`TextView.setHighlightColor(int)` and `getHighlightColor()`. In JS a color is a string, and you read back the string you wrote, not a Java integer.

## See also

- [`isTextSelectable`](istextselectable.md): let the user select the text
- [`textColor`](textcolor.md): the color of the text
- [Colors](../colors.md): how to write a color
