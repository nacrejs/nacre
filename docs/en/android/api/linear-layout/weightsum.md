---
type: reference
native: "android.widget.LinearLayout#setWeightSum"
---

# `LinearLayout`: `weightSum` property

The **`weightSum`** property is the total number of weight shares: the remaining space is divided into that many shares, and each child's [`layout.weight`](../view/layout.md#weight) takes some of them. When `null`, the total is the children's `weight` values added up.

## Value

A number greater than 0, or `null`.

- Readable: yes. What you read back is the value you wrote.
- Writable: yes. It can be written while the view is free, and takes effect once the view is put into an activity.
- Default: `null`, the children's `weight` values added up.
- The value you write is converted with `Number()`. `null` and `undefined` both go back to `null`.

Invalid values (the value doesn't change):

- A value that can't be converted to a finite number (`'abc'`, `NaN`) throws `TypeError`: `weightSum: expected a finite number, got NaN`.
- 0 or a negative number throws `RangeError`: `weightSum: 0 is not greater than 0`.

When to use it: when the children's `weight` values don't add up to the total, the remaining shares are left empty. For example, with only one child in a row that should take a quarter of the row:

- Without `weightSum`: the total is its own 1 share, and it fills the whole row.
- Writing `weightSum = 4`: the remaining space is divided into 4 shares, and it takes 1. Measured: in a row 256 dp wide, a child with width 0 and `weight` 1 lays out 64 dp wide.

## Examples

```js
const track = new LinearLayout();
track.weightSum = 100;
track.layout = { width: 'matchParent', height: 4 };
track.background = new ColorDrawable('#e0e0e0');
const fill = new View();
fill.layout = { width: 0, height: 'matchParent', weight: 30 };
fill.background = new ColorDrawable('#1e88e5');
track.addView(fill);
/** @param {number} percent */
function setProgress(percent) {
  fill.layout.weight = percent;
}
setProgress(65);
console.log(track.weightSum, fill.layout.weight);
```

**Effect**: The console prints `100 65`. After `track` is put into an activity, it is a gray progress bar 4 dp high, with the left 65% blue. Calling `setProgress()` changes the `weight`, and the blue section gets longer or shorter accordingly.

## Corresponding Android API

`LinearLayout.setWeightSum(float)` and `getWeightSum()`. Java uses 0 or a negative number to mean "add up the children's weights"; here that is written as `null`, and 0 and negative numbers throw `RangeError`.

## See also

- [`View`: `layout`](../view/layout.md#weight): a child's `weight`
- [`orientation`](orientation.md): which direction the space is divided along
