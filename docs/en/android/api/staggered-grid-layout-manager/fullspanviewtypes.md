---
type: reference
native: "androidx.recyclerview.widget.StaggeredGridLayoutManager.LayoutParams#setFullSpan"
---

# `StaggeredGridLayoutManager`: `fullSpanViewTypes` property

The **`fullSpanViewTypes`** property lists the kinds of items that span all the columns: an item whose `viewType` (see [`items`](../recycler-view/items.md)) is in this array fills a whole row, and isn't put in any one column.

## Value

An array of strings.

- Readable: yes. What you read back is a frozen array, which is a new array, not the one you wrote.
- Writable: yes. It can be written at any time, and the whole array is replaced together. Any iterable is accepted, such as a `Set`; each element is converted to a string with `String()`: `['header', 7]` reads back as `['header', '7']`.
- Default: `[]`, with no item spanning.
- A spanning item fills a whole row, and the items after it continue below it, divided into columns.
- When the list using it is in an activity, a change immediately lays it out again.

On a Pixel 6 (Android 17), with two columns and `fullSpanViewTypes: ['header']`: the header spans both columns, and the items below are laid out in two columns under the header. Changing it to `[]` while the list is in an activity makes the header take only one column; changing it back to `['header']` makes the header span both columns again.

### Invalid values

Not an iterable (`null`, a string, a number): throws `TypeError`, for example `fullSpanViewTypes: expected an array, got "header"`. After a throw the value doesn't change.

## Examples

```js
const lm = new StaggeredGridLayoutManager({ spanCount: 2 });
lm.fullSpanViewTypes = ['header', 'banner'];

const list = new RecyclerView();
list.layoutManager = lm;
list.items = [{ id: 'h', viewType: 'header' }, 'a', 'b', 'c', { id: 'ad', viewType: 'banner' }, 'd', 'e'];
console.log(lm.fullSpanViewTypes.join(','));
```

**Result**: The console prints `header,banner`. After it is put in an activity, `h` and `ad` each fill a whole row, and `a`, `b`, `c` and `d`, `e` are laid out in two columns.

## Corresponding Android API

`StaggeredGridLayoutManager.LayoutParams.setFullSpan(boolean)`, which in Java is set on each row's `LayoutParams`. In JS it is written on the layout manager, given by `viewType`.

## See also

- [`items`](../recycler-view/items.md): where an item's `viewType` is written
- [`GridLayoutManager`: `spanSizes`](../grid-layout-manager/spansizes.md): make an item take several cells in a grid
