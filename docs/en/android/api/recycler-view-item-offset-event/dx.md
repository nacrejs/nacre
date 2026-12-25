---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#onChildDraw"
---

# `RecyclerViewItemOffsetEvent`: `dx` property

The **`dx`** read-only property is how far the row is horizontally from its position this frame, in [dp](../units.md).

## Value

A number, which can be fractional or negative.

- Read-only. Assigning to it throws `TypeError`.
- Left is negative and right is positive. On a Pixel 6 (Android 17), with a finger swiping an item to the left, the `dx` of `itemswipemove` reached below -100.
- When this frame isn't canceled, the system translates the row by it, and the row's [`translationX`](../view/translationx.md) changes accordingly: what you read in a listener is the on-screen value. If `preventDefault()` was called, the row doesn't move (`translationX` stays 0), `dx` still reports where the finger took it, and the item can still be swiped away.
- On a list that can only be dragged vertically, the `dx` of `itemdragmove` is 0.
- When created with [`new`](constructor.md) without giving it, it is `0`.

## Examples

```js
/** @type {WeakMap<View, View>} */
const fronts = new WeakMap();
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b', 'c'];
list.swipeDirections = ['left'];
list.addEventListener('createview', (e) => {
  const cell = new FrameLayout();
  cell.background = new ColorDrawable('#e53935');
  cell.layout = { width: 'matchParent', height: 64 };
  const front = new TextView();
  front.background = new ColorDrawable('#ffffff');
  front.layout = { width: 'matchParent', height: 'matchParent' };
  cell.addView(front);
  fronts.set(cell, front);
  e.view = cell;
});
list.addEventListener('itemswipemove', (e) => {
  const front = e.view === null ? undefined : fronts.get(e.view);
  if (front === undefined) return;
  e.preventDefault();
  front.translationX = e.dx;
});
list.addEventListener('itemswipeend', (e) => {
  const front = e.view === null ? undefined : fronts.get(e.view);
  if (front !== undefined) front.translationX = 0;
});
```

**Effect**: After the list is put in an activity, when an item is swiped to the left, the row itself doesn't move, and only the white layer on top moves left with the finger, revealing the red background underneath. After the swipe finishes, the top layer is moved back to its original position.

## Corresponding Android API

The `dX` parameter of `ItemTouchHelper.Callback.onChildDraw()`. Java uses pixels; here it is converted to dp.

## See also

- [`dy`](dy.md)
- [`isActive`](isactive.md)
- [`RecyclerViewItemOffsetEvent`](../recycler-view-item-offset-event.md)
