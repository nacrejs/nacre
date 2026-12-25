---
type: reference
native: "androidx.constraintlayout.widget.ConstraintLayout#setMinHeight"
---

# `ConstraintLayout`: `minHeight` property

The **`minHeight`** property is the minimum height of a `ConstraintLayout` when its own height is `'wrapContent'`, in [dp](../units.md). When the children add up to something less tall, it is still at least this tall.

## Value

A number, in dp, which can be fractional.

- Readable: yes. What you read back is the value you wrote.
- Writable: yes. It can be written while the view is free, and takes effect once the view is put into an activity.
- Default: `0`.
- The value you write is converted with `Number()`: `'32'` gives 32, and `null` gives 0.

Invalid values (the value doesn't change):

- A value that can't be converted to a finite number throws `TypeError`: `minHeight: expected a finite number, got NaN`.
- A negative number throws `RangeError`: `minHeight: -1 is negative`.

Notes:

- It only takes effect when the `ConstraintLayout`'s [`layout.height`](../view/layout.md#width-and-height) is `'wrapContent'`. When a concrete dp value or `'matchParent'` is written, the height follows what is written.
- An empty `ConstraintLayout` with width and height both `'wrapContent'`, `minWidth` set to 64 and `minHeight` set to 32, lays out at 64 × 32 dp.
- It is a different property from [`minimumHeight`](../view/minimumheight.md) on `View`. `ConstraintLayout` uses this one when working out its own size.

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
console.log(chip.minHeight);
```

**Effect**: The console prints `32`. After `chip` is put into an activity it is at least 64 × 32 dp, so a single word can still fill it out, and the text is at the center.

## Corresponding Android API

`ConstraintLayout.setMinHeight(int)` and `getMinHeight()`. Java's unit is pixels; here it is dp.

## See also

- [`maxHeight`](maxheight.md): the maximum height
- [`minWidth`](minwidth.md): the minimum width
- [`ConstraintLayout`](../constraint-layout.md): all members
