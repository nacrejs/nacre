---
type: reference
native: "android.widget.TextView#setHintTextColor"
---

# `EditText`: `hintTextColor` property

The **`hintTextColor`** property is the color of the hint text ([`hint`](hint.md)).

## Value

A color string. For the accepted formats, see [Colors](../colors.md).

- Readable: yes. What you read back is the string you wrote, not normalized: writing `'#FF0000'` reads back `'#FF0000'`.
- Writable: yes. It can be written while the view is free.
- Default: `'#00000099'`, black at 60% opacity.
- It affects only the hint, not the color of the content. The color of the content is `textColor`, inherited from `TextView` ([`textColor`](../text-view/textcolor.md)).

### Invalid values

No exception is thrown. A warning is printed to the console, and the color keeps its previous value:

```
[Nacre] hintTextColor: "nope" is not a valid color, ignored
```

## Examples

```js
const field = new EditText();
field.hint = 'Search';
field.hintTextColor = '#999999';
console.log(field.hintTextColor);
```

**Result**: The console prints `#999999`. Once the field is in an activity, "Search" is shown in gray.

## Corresponding Android API

`TextView.setHintTextColor(int)` and `getCurrentHintTextColor()`. Java's integer colors are written here as CSS strings, with the alpha last: Java's `0x99000000` is written as `'#00000099'`.

## See also

- [`hint`](hint.md): the hint text
- [Colors](../colors.md): how to write a color
