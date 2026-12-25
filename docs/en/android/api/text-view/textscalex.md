---
type: reference
native: "android.widget.TextView#setTextScaleX"
---

# `TextView`: `textScaleX` property

The **`textScaleX`** property is the factor by which characters are stretched horizontally: greater than 1 makes them wider, less than 1 makes them narrower, and their height doesn't change.

## Value

A number, a multiplier without a unit.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `1`, no stretching.
- `2` makes every character twice as wide. When the view takes its width from its content, the view becomes twice as wide too: on a Pixel 6 (Android 17), with the same `'MMMMMMMM'`, the view with `2` lays out at about twice the width of the view with `1`.
- It changes the width of the characters themselves. [`letterSpacing`](letterspacing.md) adds distance between characters and leaves the characters unchanged.
- A number in a string is converted as usual: `'1.5'` gives 1.5.
- `0` and negative numbers don't throw.

### Invalid values

Not a finite number (`'abc'`, `NaN`, `undefined`): throws `TypeError` and the value doesn't change. For example `textScaleX: expected a finite number, got "abc"`.

## Examples

```js
const plain = new TextView();
plain.text = 'MMMMMMMM';
const wide = new TextView();
wide.text = 'MMMMMMMM';
wide.textScaleX = 2;

const row = new LinearLayout();
row.addView(plain);
row.addView(wide);
```

**Effect**: After `row` is put in an activity, the characters in `wide` are about twice as wide as those in `plain`, and the `wide` view is about twice as wide as `plain`.

```js
const compact = new TextView();
compact.text = '2026-12-07 15:30:00';
compact.textScaleX = 0.8;
```

**Effect**: After being put in an activity, the characters are narrower than by default, and the line takes about 80% of its original width.

## Corresponding Android API

`TextView.setTextScaleX(float)` and `getTextScaleX()`.

## See also

- [`letterSpacing`](letterspacing.md): the distance between characters
- [`textSize`](textsize.md): the text size
- [Units](../units.md#numbers-without-a-unit)
