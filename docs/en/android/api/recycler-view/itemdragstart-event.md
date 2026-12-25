---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#onSelectedChanged"
---

# `RecyclerView`: `itemdragstart` event

The **`itemdragstart`** event is dispatched when the user starts dragging an item. It is the first event of a drag.

## Syntax

```
list.addEventListener('itemdragstart', (event) => { })
```

## Event object

[`RecyclerViewItemEvent`](../recycler-view-item-event.md), which carries two read-only fields besides `type` and `target`:

**[`view`](../recycler-view-item-event/view.md)**

The row being dragged.

**[`id`](../recycler-view-item-event/id.md)**

The id of the item being dragged.

- It can't be canceled: `cancelable` is `false`.

## When it is dispatched

- When [`dragDirections`](dragdirections.md) isn't an empty array and this item's kind can be dragged ([`dragViewTypes`](dragviewtypes.md)): when the user long-presses the item ([`isLongPressDragEnabled`](islongpressdragenabled.md) is `true`), or when [`startDrag()`](startdrag.md) was called on a drag handle and the finger starts moving.
- It is dispatched immediately.
- The events of a drag are, in order: `itemdragstart`; during the drag, one [`itemdragmove`](itemdragmove-event.md) per frame, and one [`itemmove`](itemmove-event.md) each time it passes the neighboring item; after the finger lets go and the row settles into its new position, finally [`itemdragend`](itemdragend-event.md).

## Examples

```js
const list = new RecyclerView();
list.dragDirections = ['up', 'down'];
list.addEventListener('itemdragstart', (e) => {
  if (e.view !== null) e.view.alpha = 0.8;
});
list.addEventListener('itemdragend', (e) => {
  if (e.view !== null) e.view.alpha = 1;
});
```

**Effect**: After the list is put in an activity, the item being dragged becomes a bit translucent, and returns to normal after letting go and settling.

## Corresponding Android API

`ItemTouchHelper.Callback.onSelectedChanged(ViewHolder, int actionState)`, the call where `actionState` is `ACTION_STATE_DRAG`. In JS, dragging and swiping are two separate events, so there is no `actionState` to check.

## See also

- [`itemdragend`](itemdragend-event.md)
- [Drag to reorder and swipe to dismiss](../../guides/list-drag-and-swipe.md)
