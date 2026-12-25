---
type: reference
native: "androidx.recyclerview.widget.StaggeredGridLayoutManager#findFirstCompletelyVisibleItemPositions"
---

# `StaggeredGridLayoutManager`: `firstCompletelyVisibleItemPositions` property

The **`firstCompletelyVisibleItemPositions`** read-only property is, for each column, the index in [`items`](../recycler-view/items.md) of the first item that is fully visible, on the list that uses this staggered grid.

## Value

An array, or `null`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is a layout value: when this staggered grid isn't used by a list, or the list using it isn't in an activity, it is `null`.
- When the list is in an activity it is an array with one element per column, and element 0 is the first column. When a column has no such item, that element is `null`.
- Each read asks the system for the current value and gets a new array. After the list scrolls or the layout changes, reading again gives the new value.

There is no separate event for it changing. When the list scrolls, or the visible range changes after a layout, the list dispatches [`scroll`](../recycler-view/scroll-event.md); read it there. To get the smallest or largest index across the whole list, take it from the array yourself.

## Examples

```js
const lm = new StaggeredGridLayoutManager({ spanCount: 2 });
const list = new RecyclerView();
list.layoutManager = lm;
list.addEventListener('scroll', () => {
  const positions = lm.firstCompletelyVisibleItemPositions;
  if (positions === null) return;
  const known = positions.filter((p) => p !== null);
  console.log(positions.join(','), known.length > 0 ? Math.min(...known) : null);
});
console.log(lm.firstCompletelyVisibleItemPositions);
```

**Effect**: The console first prints `null`: `list` isn't yet in an activity. After `list` is put in an activity and has items, each scroll prints, for each column, the index of the first fully visible item, and the smallest of them.

## Corresponding Android API

`StaggeredGridLayoutManager.findFirstCompletelyVisibleItemPositions(int[] into)`. You don't pass an array in; reading the property gives a new array, and `RecyclerView.NO_POSITION` (-1) in the array is `null` in JS.

## See also

- [`firstVisibleItemPositions`](firstvisibleitempositions.md), [`lastVisibleItemPositions`](lastvisibleitempositions.md), [`lastCompletelyVisibleItemPositions`](lastcompletelyvisibleitempositions.md): the other three layout values
- [`LinearLayoutManager`: `firstCompletelyVisibleItemPosition`](../linear-layout-manager/firstcompletelyvisibleitemposition.md): the corresponding value on a list in one column or one row
