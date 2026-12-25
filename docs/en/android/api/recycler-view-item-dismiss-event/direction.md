---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#onSwiped"
---

# `RecyclerViewItemDismissEvent`: `direction` property

The **`direction`** read-only property is the direction in which the user swiped this item away.

## Value

A string, one of the direction names used by [`swipeDirections`](../recycler-view/swipedirections.md):

| Value | Meaning |
| --- | --- |
| `'left'` | Left |
| `'right'` | Right |
| `'up'` | Up |
| `'down'` | Down |
| `'start'` | Toward the start side. In languages written left to right, this is left |
| `'end'` | Toward the end side. In languages written left to right, this is right |

- Read-only. Assigning to it throws `TypeError`.
- When the list dispatches `itemdismiss`, it is the direction of this swipe-away. On a Pixel 6 (Android 17), swiping away to the left reported `'left'`, and swiping away to the right reported `'right'`.
- Required when created with [`new`](constructor.md), and checked to be one of the six direction names above.

## Examples

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b', 'c'];
list.swipeDirections = ['left', 'right'];
/** @type {string[]} */
const archived = [];
list.addEventListener('itemdismiss', (e) => {
  if (e.direction === 'right') archived.push(String(e.id));
  console.log(e.direction === 'right' ? 'archive' : 'delete', e.id);
});
```

**Effect**: After the rows are created in `createview` and the list is put in an activity, swiping an item away to the right prints `archive` and records its id, and swiping away to the left prints `delete`. In both cases the runtime removes the item from `items`.

## Corresponding Android API

The `direction` parameter of `ItemTouchHelper.Callback.onSwiped(ViewHolder viewHolder, int direction)`. `ItemTouchHelper.LEFT` is written as `'left'`, and likewise for the others.

## See also

- [`swipeDirections`](../recycler-view/swipedirections.md): which directions it can be swiped in
- [`RecyclerViewItemDismissEvent`](../recycler-view-item-dismiss-event.md)
