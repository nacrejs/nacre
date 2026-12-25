---
type: reference
native: "androidx.recyclerview.widget.LinearLayoutManager#findLastCompletelyVisibleItemPosition"
---

# `LinearLayoutManager`: `lastCompletelyVisibleItemPosition` property

The **`lastCompletelyVisibleItemPosition`** read-only property is the index in [`items`](../recycler-view/items.md) of the last item that is fully visible, on the list that uses this layout manager.

## Value

An integer, or `null`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is a layout value: when this layout manager isn't used by a list, or the list using it isn't in an activity, it is `null`.
- When the list is in an activity but no item has been laid out (for example `items` is empty), it is `null`.
- Each read asks the system for the current value. After the list scrolls or the layout changes, reading again gives the new value.
- An item that is only partly visible doesn't count. The difference from [`lastVisibleItemPosition`](lastvisibleitemposition.md) is the item that is partly cut off by the list's edge.
- When laid out horizontally, the last item means the one nearest the end side.
- After `scrollToPosition(50)` from the very top, item 50 stops at the end, and it is `50`.

There is no separate event for it changing. When the list scrolls, or the visible range changes after a layout, the list dispatches [`scroll`](../recycler-view/scroll-event.md); read it there.

## Examples

```js
const lm = new LinearLayoutManager();
const list = new RecyclerView();
list.layoutManager = lm;
list.addEventListener('scroll', () => {
  console.log(lm.lastCompletelyVisibleItemPosition);
});
console.log(lm.lastCompletelyVisibleItemPosition);
```

**Effect**: The console first prints `null`: `list` isn't yet in an activity. After `list` is put in an activity and has items, each scroll prints the index of the last fully visible item.

## Corresponding Android API

`LinearLayoutManager.findLastCompletelyVisibleItemPosition()`. The Java method becomes a read-only property; when there is no such item Java returns `RecyclerView.NO_POSITION` (-1), and in JS it is `null`.

## See also

- [`firstVisibleItemPosition`](firstvisibleitemposition.md), [`lastVisibleItemPosition`](lastvisibleitemposition.md), [`firstCompletelyVisibleItemPosition`](firstcompletelyvisibleitemposition.md): the other three layout values
- [`viewAt()`](../recycler-view/viewat.md): get the row of a given item
- [Making a list](../../guides/lists.md)
