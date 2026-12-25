---
type: reference
native: "androidx.constraintlayout.widget.ConstraintLayout#setMinWidth"
---

# `ConstraintLayout`: `minWidth` property

The **`minWidth`** property is the minimum width of a `ConstraintLayout` when its own width is `'wrapContent'`, in [dp](../units.md). When the children add up to something less wide, it is still at least this wide.

## Value

A number, in dp, which can be fractional.

- Readable: yes. What you read back is the value you wrote.
- Writable: yes. It can be written while the view is free, and takes effect once the view is put into an activity.
- Default: `0`.
- The value you write is converted with `Number()`: `'32'` gives 32, and `null` gives 0.

Invalid values (the value doesn't change):

- A value that can't be converted to a finite number throws `TypeError`: `minWidth: expected a finite number, got NaN`.
- A negative number throws `RangeError`: `minWidth: -1 is negative`.

Notes:

- It only takes effect when the `ConstraintLayout`'s [`layout.width`](../view/layout.md#width-and-height) is `'wrapContent'`. When a concrete dp value or `'matchParent'` is written, the width follows what is written.
- An empty `ConstraintLayout` with width and height both `'wrapContent'`, `minWidth` set to 64 and `minHeight` set to 32, lays out at 64 × 32 dp.
- It is a different property from [`minimumWidth`](../view/minimumwidth.md) on `View`. `ConstraintLayout` uses this one when working out its own size.

## Examples

```js
const chip = new ConstraintLayout();
chip.layout = { width: 'wrapContent', height: 'wrapContent' };
chip.minWidth = 64;
chip.minHeight = 32;
const label = new TextView();
label.text = 'New';
label.layout = { constraints: { start: 'parent', end: 'parent', top: 'parent', bottom: 'parent' } };
chip.addView(label);
console.log(chip.minWidth);
```

**Effect**: The console prints `64`. After `chip` is put into an activity it is at least 64 × 32 dp, so a single word can still fill it out, and the text is at the center.

## Corresponding Android API

`ConstraintLayout.setMinWidth(int)` and `getMinWidth()`. Java's unit is pixels; here it is dp.

## See also

- [`maxWidth`](maxwidth.md): the maximum width
- [`minHeight`](minheight.md): the minimum height
- [`ConstraintLayout`](../constraint-layout.md): all members
