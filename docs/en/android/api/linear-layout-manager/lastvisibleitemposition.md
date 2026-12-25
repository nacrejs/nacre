---
type: reference
native: "androidx.recyclerview.widget.LinearLayoutManager#findLastVisibleItemPosition"
---

# `LinearLayoutManager`: `lastVisibleItemPosition` property

The **`lastVisibleItemPosition`** read-only property is the index in [`items`](../recycler-view/items.md) of the last item that is at least partly visible, on the list that uses this layout manager.

## Value

An integer, or `null`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is a layout value: when this layout manager isn't used by a list, or the list using it isn't in an activity, it is `null`.
- When the list is in an activity but no item has been laid out (for example `items` is empty), it is `null`.
- Each read asks the system for the current value. After the list scrolls or the layout changes, reading again gives the new value.
- An item that is only partly visible counts too. To count only items that are fully visible, read [`lastCompletelyVisibleItemPosition`](lastcompletelyvisibleitemposition.md).
- When laid out horizontally, the last item means the one nearest the end side.
- When the list has just been put in an activity, it is the last item laid out on the first screen: it is the number of items laid out on the first screen minus 1.

There is no separate event for it changing. When the list scrolls, or the visible range changes after a layout, the list dispatches [`scroll`](../recycler-view/scroll-event.md); read it there.

## Examples

```js
const lm = new LinearLayoutManager();
const list = new RecyclerView();
list.layoutManager = lm;
list.addEventListener('scroll', () => {
  console.log(lm.lastVisibleItemPosition);
});
console.log(lm.lastVisibleItemPosition);
```

**Effect**: The console first prints `null`: `list` isn't yet in an activity. After `list` is put in an activity and has items, each scroll prints the index of the last item that is at least partly visible.

## Corresponding Android API

`LinearLayoutManager.findLastVisibleItemPosition()`. The Java method becomes a read-only property; when there is no such item Java returns `RecyclerView.NO_POSITION` (-1), and in JS it is `null`.

## See also

- [`firstVisibleItemPosition`](firstvisibleitemposition.md), [`firstCompletelyVisibleItemPosition`](firstcompletelyvisibleitemposition.md), [`lastCompletelyVisibleItemPosition`](lastcompletelyvisibleitemposition.md): the other three layout values
- [`viewAt()`](../recycler-view/viewat.md): get the row of a given item
- [Making a list](../../guides/lists.md)
