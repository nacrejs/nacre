---
type: reference
native: "androidx.recyclerview.widget.GridLayoutManager#setSpanSizeLookup"
---

# `GridLayoutManager`: `spanSizes` property

The **`spanSizes`** property says how many cells each kind of item takes in the grid. The keys are the items' `viewType` (see [`items`](../recycler-view/items.md)), and the values are the number of cells.

## Value

An object whose keys are `viewType` and whose values are integers, 1 or greater.

- Readable: yes. What you read back is a frozen object, which is a new object, not the one you wrote. If it hasn't been written again, each read returns the same object.
- Writable: yes. It can be written at any time, and the whole object is replaced together. After writing, changing the original object doesn't change the property.
- Default: `{}`.
- Values are converted with `Number()`, and a fractional number is truncated toward zero: `'2'` gives 2, and `2.7` gives 2.
- A `viewType` that isn't listed takes one cell. The `viewType` of an item written as just an id is `'default'`, and it can be written here too.
- A value larger than [`spanCount`](spancount.md) is accepted anyway, and is laid out as filling a whole row.
- When the cells left in a row can't hold the next item, the next item starts at the beginning of a new row.
- When the list using it is in an activity, a change immediately lays it out again.

On a Pixel 6 (Android 17), with three cells per row and `spanSizes: { header: 3 }`: the header fills a whole row, the items below are three to a row, and the next header starts at the beginning of a new row. Changing it to `{ header: 2 }` while the list is in an activity makes the header take two cells, with the first ordinary item next to it on the right; changing it to `{ header: 9 }` makes the header fill a whole row again.

### Invalid values

Throws an exception, and `spanSizes` keeps its previous value:

- Not an object (`null`, a string, a number): throws `TypeError`, for example `spanSizes: expected an object mapping view types to span sizes, got null`.
- A value isn't a finite number: throws `TypeError`, for example `spanSizes.wide: expected a finite number, got "abc"`.
- A value is less than 1 after truncation: throws `RangeError`, for example `spanSizes.wide: expected an integer not less than 1, got 0`.

## Examples

```js
const grid = new GridLayoutManager({ spanCount: 3 });
grid.spanSizes = { header: 3, banner: 2 };

const list = new RecyclerView();
list.layoutManager = grid;
list.items = [
  { id: 'h1', viewType: 'header' },
  { id: 'ad', viewType: 'banner' },
  'a', 'b', 'c', 'd',
];
console.log(JSON.stringify(grid.spanSizes));
```

**Result**: The console prints `{"header":3,"banner":2}`. After it is put in an activity, `h1` fills the first row; `ad` takes two cells of the second row, with `a` next to it on the right; `b`, `c`, and `d` make up the third row.

## Corresponding Android API

`GridLayoutManager.setSpanSizeLookup(SpanSizeLookup)`, overriding `SpanSizeLookup.getSpanSize(int position)`. In JS you don't answer item by item by position; you give a table by `viewType`. Java's `getSpanSize()` returning a number larger than `spanCount` is an error, while here it is laid out as filling a whole row.

## See also

- [`spanCount`](spancount.md): how many cells per row
- [`items`](../recycler-view/items.md): where an item's `viewType` is written
- [Making a list](../../guides/lists.md)
