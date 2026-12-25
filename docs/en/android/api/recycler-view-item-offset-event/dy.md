---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#onChildDraw"
---

# `RecyclerViewItemOffsetEvent`: `dy` property

The **`dy`** read-only property is how far the row is vertically from its position this frame, in [dp](../units.md).

## Value

A number, which can be fractional or negative.

- Read-only. Assigning to it throws `TypeError`.
- Down is positive and up is negative.
- What it measures is how far the row is from its **current** position, not from where the drag began. When the dragged item passes its neighbor, the item moves to the new position and `dy` falls back accordingly. So even when dragging steadily downward, `dy` doesn't exceed a little more than one row: on a Pixel 6 (Android 17), dragging a 64 dp item down two and a half rows, `dy` stayed within a little more than one row.
- When this frame isn't canceled, the system translates the row by it, and the row's [`translationY`](../view/translationy.md) changes accordingly. If `preventDefault()` was called, the row isn't translated this frame.
- On a list that can only be swiped horizontally, the `dy` of `itemswipemove` is 0.
- When created with [`new`](constructor.md) without giving it, it is `0`.

## Examples

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b', 'c'];
list.dragDirections = ['up', 'down'];
list.addEventListener('itemdragmove', (e) => {
  if (e.view === null) return;
  e.view.scaleX = e.isActive ? 1.03 : 1;
  e.view.scaleY = e.isActive ? 1.03 : 1;
  console.log('distance from current position', e.dy, 'dp');
});
```

**Effect**: After the rows are created in `createview` and the list is put in an activity, when an item is dragged up and down, the row is slightly enlarged, and the console prints each frame its vertical distance from its current position; during the settling animation after letting go, the row returns to its normal size.

## Corresponding Android API

The `dY` parameter of `ItemTouchHelper.Callback.onChildDraw()`. Java uses pixels; here it is converted to dp.

## See also

- [`dx`](dx.md)
- [`itemmove`](../recycler-view/itemmove-event.md): swapping places when passing the neighboring item
- [`RecyclerViewItemOffsetEvent`](../recycler-view-item-offset-event.md)
