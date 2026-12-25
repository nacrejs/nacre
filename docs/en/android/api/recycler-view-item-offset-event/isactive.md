---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#onChildDraw"
---

# `RecyclerViewItemOffsetEvent`: `isActive` property

The **`isActive`** read-only property says whether the finger is still down this frame.

## Value

A boolean.

- Read-only. Assigning to it throws `TypeError`.
- `true`: the finger is still on the screen, and the row follows the finger.
- `false`: the finger has lifted, and the row is playing the animation after release. On a Pixel 6 (Android 17), when an item was long-pressed, dragged, and released, `itemdragmove` was first received with `isActive` `true`, and during the animation of the row settling into its new position after release it was `false`. During a swipe, it is also `false` in the animation of springing back to its original position when it wasn't swiped far enough and in the animation of sliding off screen when swiped away.
- When created with [`new`](constructor.md) without giving it, it is `false`.

## Examples

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b', 'c'];
list.swipeDirections = ['left', 'right'];
list.addEventListener('itemswipemove', (e) => {
  if (!e.isActive) return;
  console.log('finger still down, offset from original position', e.dx, 'dp');
});
```

**Effect**: After the rows are created in `createview` and the list is put in an activity, when an item is swiped left or right, output is printed only on the frames where the finger is down; nothing is printed during the animation after release.

## Corresponding Android API

The `isCurrentlyActive` parameter of `ItemTouchHelper.Callback.onChildDraw()`.

## See also

- [`dx`](dx.md), [`dy`](dy.md)
- [`RecyclerViewItemOffsetEvent`](../recycler-view-item-offset-event.md)
