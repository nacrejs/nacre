---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#setItemViewCacheSize"
---

# `RecyclerView`: `itemViewCacheSize` property

The **`itemViewCacheSize`** property is how many rows that just scrolled off screen are kept as they are. When the user scrolls back, these rows are shown directly, without dispatching `bindview` again.

## Value

An integer, 0 or greater, a count.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `2`.
- Rows beyond this number are handed to the system for reuse: when used to show other items of the same kind, [`bindview`](bindview-event.md) is dispatched again.
- Making it larger means fewer `bindview` dispatches when scrolling back and forth, and more rows held by the list.

### Invalid values

- Not a finite number (`'x'`, `NaN`): throws `TypeError`, for example `itemViewCacheSize: expected a finite number, got "x"`.
- A negative number: throws `RangeError`, for example `itemViewCacheSize: expected an integer not less than 0, got -1`.
- After a throw the value doesn't change. A fractional number is truncated toward zero: `3.9` gives `3`; a number in a string is converted as usual: `'5'` gives `5`.

## Examples

```js
const list = new RecyclerView();
list.itemViewCacheSize = 6;
console.log(list.itemViewCacheSize);
```

**Result**: The console prints `6`.

## Corresponding Android API

`RecyclerView.setItemViewCacheSize(int)`. Java has no corresponding getter; in JS you can read back the value you wrote.

## See also

- [`bindview`](bindview-event.md): when a row is filled again
- [`RecyclerView`](../recycler-view.md#rows-create-bind-reuse): how rows are reused
