---
type: reference
native: "android.widget.LinearLayout#setBaselineAligned"
---

# `LinearLayout`: `isBaselineAligned` property

The **`isBaselineAligned`** property decides whether, in a horizontal `LinearLayout`, several pieces of text are aligned by their baseline (the invisible line under the text, on which the letters sit). When pieces of text in different sizes sit next to each other, aligning by baseline makes them read as one line.

## Value

A boolean.

- Readable: yes. What you read back is the value you wrote.
- Writable: yes. It can be written while the view is free, and takes effect once the view is put into an activity.
- Default: `true`.
- The value you write is converted with `Boolean()`: `0` is `false`. It doesn't throw.

Notes:

- It only takes effect when [`orientation`](orientation.md) is `'horizontal'`; in a column it has no effect.
- It only applies to children that have a baseline: [`TextView`](../text-view.md) and its subclasses, and an [`ImageView`](../image-view.md) with [`baseline`](../image-view/baseline.md) or [`baselineAlignBottom`](../image-view/baselinealignbottom.md) set. Other views are placed according to `layout.gravity`.
- Measured: when `true`, two `TextView`s of the same text size in a row have their top edges aligned, one after another.
- When written as `false`, text views are placed like other views, according to the vertical `gravity`.

## Examples

```js
const price = new LinearLayout();
const amount = new TextView();
const unit = new TextView();
amount.text = '128';
amount.textSize = 32;
unit.text = 'USD';
unit.textSize = 14;
price.addView(amount);
price.addView(unit);
console.log(price.isBaselineAligned);
```

**Effect**: The console prints `true`. After `price` is put into an activity, the baselines at the bottom of the large "128" and the small "USD" are on one line.

```js
const row = new LinearLayout();
row.isBaselineAligned = false;
row.gravity = ['start', 'centerVertical'];
console.log(row.isBaselineAligned);
```

**Effect**: The console prints `false`. The text views in `row` are no longer aligned by baseline and are vertically centered according to `gravity` instead.

## Corresponding Android API

`LinearLayout.setBaselineAligned(boolean)` and `isBaselineAligned()`.

## See also

- [`TextView`: `baseline`](../text-view/baseline.md): where a text view's baseline is
- [`gravity`](gravity.md): which side the children stick to as a whole
