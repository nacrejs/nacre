---
type: reference
native: "android.widget.TextView#setPaintFlags"
---

# `TextView`: `isStrikeThruText` property

The **`isStrikeThruText`** property says whether a strikethrough line is drawn through the middle of the text.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `false`.
- `true`: a line runs through the middle of every line of text.
- `false`: no strikethrough.
- It can be `true` at the same time as [`isUnderlineText`](isunderlinetext.md).

### Invalid values

No error. The value is converted as a truthy or falsy value: `0` gives `false`, and `'yes'` gives `true`.

## Examples

```js
const oldPrice = new TextView();
oldPrice.text = '¥ 199';
oldPrice.textColor = '#999999';
oldPrice.isStrikeThruText = true;
console.log(oldPrice.isStrikeThruText);
```

**Result**: The console prints `true`. After being put in an activity, the gray original price has a line through it.

## Corresponding Android API

`Paint.STRIKE_THRU_TEXT_FLAG` in `TextView.setPaintFlags(int)`. In JS each flag is a boolean property, with no bitwise OR.

## See also

- [`isUnderlineText`](isunderlinetext.md): the underline
- [`textColor`](textcolor.md): the color of the text
