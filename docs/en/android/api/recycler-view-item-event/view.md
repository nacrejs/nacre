---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#onSelectedChanged"
---

# `RecyclerViewItemEvent`: `view` property

The **`view`** read-only property is the row being dragged or swiped.

## Value

A view, or `null`.

- Read-only. Assigning to it throws `TypeError`.
- When the list dispatches a drag or swipe event, it is the row of that item: the view created in an earlier [`createview`](../recycler-view/createview-event.md). For all the events of one drag or swipe, `view` is the same object.
- After a drag swaps places, it is still the same row, moved along with the item to the new position.
- While dragging or swiping, what the system changes is this row's [`translationX`](../view/translationx.md) and [`translationY`](../view/translationy.md); reading them in a listener gives the on-screen values. After the drag or swipe finishes, the translation is reset to 0.
- When created with [`new`](constructor.md) without giving it, it is `null`.

## Examples

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b', 'c'];
list.swipeDirections = ['left'];
list.addEventListener('itemswipemove', (e) => {
  if (e.view !== null) e.view.alpha = 1 - Math.min(Math.abs(e.dx) / 300, 0.7);
});
list.addEventListener('itemswipeend', (e) => {
  if (e.view !== null) e.view.alpha = 1;
});
```

**Effect**: After the rows are created in `createview` and the list is put in an activity, when an item is swiped to the left, the row gets fainter as it is swiped, down to 30% opaque at the faintest; after the swipe finishes the row's opacity is restored to 1, so it isn't still faint when reused.

## Corresponding Android API

The `itemView` of the `viewHolder` parameter of each `ItemTouchHelper.Callback` callback. There is no `ViewHolder`: the row is this view.

## See also

- [`RecyclerViewItemEvent`](../recycler-view-item-event.md)
- [`id`](id.md): the id of that item
