---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#onChildDraw"
---

# `RecyclerView`: `itemdragmove` event

The **`itemdragmove`** event is dispatched each frame the item being dragged moves, carrying how far the row is from its position this frame.

## Syntax

```
list.addEventListener('itemdragmove', (event) => { })
```

## Event object

[`RecyclerViewItemOffsetEvent`](../recycler-view-item-offset-event.md), which carries these read-only fields besides `type` and `target`:

**[`dx`](../recycler-view-item-offset-event/dx.md), [`dy`](../recycler-view-item-offset-event/dy.md)**

How far the row is horizontally and vertically from its current position this frame, in [dp](../units.md). When dragging down, `dy` is positive.

**[`isActive`](../recycler-view-item-offset-event/isactive.md)**

`true` while the finger is still down; `false` during the animation of the row settling into its new position after the finger lets go.

**[`view`](../recycler-view-item-event/view.md), [`id`](../recycler-view-item-event/id.md)**

The row being dragged and the id of that item.

- It can be canceled: `cancelable` is `true`. If the listener calls `preventDefault()`, the system doesn't translate the row this frame, and the listener decides where to draw the row.

## When it is dispatched

- Once per frame between [`itemdragstart`](itemdragstart-event.md) and [`itemdragend`](itemdragend-event.md): while the finger is dragging, and during the animation of the row settling into its new position after letting go. It isn't dispatched after `itemdragend`.
- It is dispatched immediately: the system waits for the listener to finish before drawing this frame. Do only light work in the listener.
- `dx` and `dy` are how far the row is from its **current** position, not from where the drag began. Each time it passes the item next to it and swaps places, the row's position becomes the new row, and `dy` gets smaller accordingly. On a Pixel 6 (Android 17), dragging down two and a half rows, `dy` never exceeded a little more than one row.
- When not canceled, the system translates the row by `dx` and `dy`: reading the row's [`translationY`](../view/translationy.md) during the drag gives the on-screen value. After letting go, the translation is reset to `0`.
- When it is dragged to the edge of the list, the list scrolls along by itself.

## Examples

```js
const list = new RecyclerView();
list.dragDirections = ['up', 'down'];
list.addEventListener('itemdragmove', (e) => {
  if (e.view === null) return;
  const lift = e.isActive ? 1.03 : 1;
  e.view.scaleX = lift;
  e.view.scaleY = lift;
});
```

**Effect**: After the list is put in an activity, the item being dragged by a finger is enlarged by 3%, and returns to its normal size during the settling animation after letting go. The system translates the row as usual.

## Corresponding Android API

`ItemTouchHelper.Callback.onChildDraw(Canvas, RecyclerView, ViewHolder, float dX, float dY, int actionState, boolean isCurrentlyActive)`, the calls where `actionState` is `ACTION_STATE_DRAG`. `dX` and `dY` are pixels; here they are dp. In Java you override `onChildDraw()` without calling `super` to replace the default translation; in JS you call `preventDefault()`.

## See also

- [`itemmove`](itemmove-event.md): passing the neighboring item and swapping places
- [`RecyclerViewItemOffsetEvent`](../recycler-view-item-offset-event.md)
