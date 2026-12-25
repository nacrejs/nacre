---
type: reference
native: "androidx.recyclerview.widget.StaggeredGridLayoutManager#setSpanCount"
---

# `StaggeredGridLayoutManager`: `spanCount` property

The **`spanCount`** property is how many columns the staggered grid is divided into. When laid out horizontally, it is how many rows.

## Value

An integer, 1 or greater.

- Readable: yes.
- Writable: yes. It can be written at any time, and what you read back is the truncated value. The value is converted with `Number()`, and a fractional number is truncated toward zero.
- Default: none. It must be given at construction.
- Each item is put in whichever column is shortest at that moment. When the list has no left or right padding and the row's width is written as `'matchParent'`, each column is the list's width divided by `spanCount`. On a Pixel 6 (Android 17), with `spanCount` 2 each column is half the list's width, and items 0 and 1 are each at the top of a column.
- When the list using it is in an activity, a change immediately lays it out again.

### Invalid values

- Not a finite number (`'x'`, `NaN`, `undefined`): throws `TypeError`, for example `spanCount: expected a finite number, got "x"`.
- Less than 1 after truncation: throws `RangeError`, for example `spanCount: expected an integer not less than 1, got 0`.
- After a throw the value doesn't change.

## Examples

```js
const lm = new StaggeredGridLayoutManager({ spanCount: 2 });
lm.spanCount = 3;
console.log(lm.spanCount);
```

**Result**: The console prints `3`.

## Corresponding Android API

`StaggeredGridLayoutManager.setSpanCount(int)` and `getSpanCount()`.

## See also

- [`fullSpanViewTypes`](fullspanviewtypes.md): which kinds of items span all the columns
