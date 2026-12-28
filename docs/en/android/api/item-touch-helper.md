---
type: reference
native: androidx.recyclerview.widget.ItemTouchHelper
---

# `ItemTouchHelper`

**`ItemTouchHelper`** adds drag-to-reorder and swipe-to-dismiss gestures to a [`RecyclerView`](recycler-view.md). Construct it with direction bitmasks (or per-item callbacks) and gesture callbacks, then attach it with `attachToRecyclerView()`.

See [Drag-to-reorder and swipe-to-dismiss](../guides/list-drag-and-swipe.md) for long-press drag, drag handles, and swipe-to-dismiss recipes.

## Constructor

```js
new ItemTouchHelper(options)
```

`options` must be an object (otherwise throws `TypeError`) with:

| Option | Type | Description |
| --- | --- | --- |
| `dragDirs` | `number \| ((recyclerView: RecyclerView, view: View) => number)` | Allowed drag direction bitmask (e.g. `ItemTouchHelper.UP \| ItemTouchHelper.DOWN`), or dynamic callback, default `0` |
| `swipeDirs` | `number \| ((recyclerView: RecyclerView, view: View) => number)` | Allowed swipe direction bitmask (e.g. `ItemTouchHelper.START \| ItemTouchHelper.END`), or dynamic callback, default `0` |
| `isLongPressDragEnabled` | `boolean` | Whether long pressing an item starts dragging automatically, default `true` |
| `isItemViewSwipeEnabled` | `boolean` | Whether horizontal/cross swiping starts swiping automatically, default `true` |
| `onMove` | `(recyclerView, sourceView, targetView, fromPosition, toPosition) => boolean` | Called when a dragged item swaps with another; return `true` after updating your backing array and calling `adapter.notifyItemMoved()` |
| `onSwiped` | `(view, direction, position) => void` | Called when an item is swiped past the threshold |
| `onSelectedChanged` | `(view: View \| null, actionState: number) => void` | Called when the active drag/swipe item or `actionState` changes |
| `clearView` | `(recyclerView, view) => void` | Called once the drag/swipe interaction and animations settle |

## Static properties

Direction flags and action state constants:

| Property | Value | Description |
| --- | --- | --- |
| `UP` <small>read-only</small> | `1` | Upward direction flag |
| `DOWN` <small>read-only</small> | `2` | Downward direction flag |
| `LEFT` <small>read-only</small> | `4` | Leftward direction flag |
| `RIGHT` <small>read-only</small> | `8` | Rightward direction flag |
| `START` <small>read-only</small> | `16` | Layout-start direction flag |
| `END` <small>read-only</small> | `32` | Layout-end direction flag |
| `ACTION_STATE_IDLE` <small>read-only</small> | `0` | Idle action state |
| `ACTION_STATE_SWIPE` <small>read-only</small> | `1` | Swiping action state |
| `ACTION_STATE_DRAG` <small>read-only</small> | `2` | Dragging action state |

## Instance methods

| Method | Description |
| --- | --- |
| `attachToRecyclerView(recyclerView)` | Attaches the helper to a [`RecyclerView`](recycler-view.md), or detaches when `null` is passed |
| `startDrag(view)` | Programmatically starts dragging the given item view (such as from a drag handle) |
| `startSwipe(view)` | Programmatically starts swiping the given item view |
| `dispose()` | Releases native handles and JS callback references |

## Examples

```js
const touchHelper = new ItemTouchHelper({
  dragDirs: ItemTouchHelper.UP | ItemTouchHelper.DOWN,
  swipeDirs: ItemTouchHelper.START | ItemTouchHelper.END,
  onMove(rv, src, target, fromPos, toPos) {
    const [moved] = items.splice(fromPos, 1);
    items.splice(toPos, 0, moved);
    adapter.notifyItemMoved(fromPos, toPos);
    return true;
  },
  onSwiped(view, direction, position) {
    items.splice(position, 1);
    adapter.itemCount = items.length;
    adapter.notifyItemRemoved(position);
  },
});
touchHelper.attachToRecyclerView(recyclerView);
```

## Corresponding Android API

`androidx.recyclerview.widget.ItemTouchHelper` and `ItemTouchHelper.Callback`.

## See also

- [`RecyclerView`](recycler-view.md)
- [`RecyclerAdapter`](recycler-adapter.md)
- [Drag-to-reorder and swipe-to-dismiss](../guides/list-drag-and-swipe.md)
