---
type: reference
native: "androidx.recyclerview.widget.LinearLayoutManager#setInitialPrefetchItemCount"
---

# `LinearLayoutManager`: `initialPrefetchItemCount` property

The **`initialPrefetchItemCount`** property says how many items to prepare ahead, before the outer list scrolls to it, when this list is nested inside a row of another list.

## Value

An integer, 0 or greater.

- Readable: yes.
- Writable: yes. It can be written at any time, and what you read back is the truncated value. The value is converted with `Number()`, and a fractional number is truncated toward zero: `4.5` gives 4.
- Default: `2`.
- It only matters for a list nested inside another list, for example a horizontal list in each row of a vertical list.

### Invalid values

- Not a finite number (`'x'`, `NaN`, `undefined`): throws `TypeError`, for example `initialPrefetchItemCount: expected a finite number, got "x"`.
- Negative after truncation: throws `RangeError`, for example `initialPrefetchItemCount: expected an integer not less than 0, got -1`.
- After a throw the value doesn't change.

## Examples

```js
const inner = new LinearLayoutManager({ orientation: 'horizontal' });
inner.initialPrefetchItemCount = 4;
console.log(inner.initialPrefetchItemCount);
```

**Result**: The console prints `4`.

## Corresponding Android API

`LinearLayoutManager.setInitialPrefetchItemCount(int)` and `getInitialPrefetchItemCount()`.

## See also

- [Making a list](../../guides/lists.md)
