---
type: reference
native: androidx.recyclerview.widget.ItemTouchHelper.Callback
status: partial
---

# `RecyclerViewItemOffsetEvent`

**`RecyclerViewItemOffsetEvent`** represents the item being dragged or swiped moving by one frame. The [`itemdragmove`](recycler-view/itemdragmove-event.md) and [`itemswipemove`](recycler-view/itemswipemove-event.md) events on a list are this class. [`dx`](recycler-view-item-offset-event/dx.md) and [`dy`](recycler-view-item-offset-event/dy.md) are how far the row is from its position this frame, and [`isActive`](recycler-view-item-offset-event/isactive.md) says whether the finger is still down.

These two events can be canceled: if a listener calls `preventDefault()`, the system doesn't translate the row by `dx` and `dy` this frame and the row stays where it is, and the listener decides how to draw it, for example moving only one layer inside the row to reveal the background underneath. Canceling affects only where the row is drawn: an item whose translation was canceled can still be swiped away.

**Inheritance**: [`Event`](event.md) → [`RecyclerViewItemEvent`](recycler-view-item-event.md) → `RecyclerViewItemOffsetEvent`

## Constructor

[`RecyclerViewItemOffsetEvent()`](recycler-view-item-offset-event/constructor.md)

Creates a `RecyclerViewItemOffsetEvent`. The list creates it itself when it dispatches these two events; app code can use it to build an event object and dispatch it with [`dispatchEvent()`](event-target/dispatchevent.md) to try out a listener.

## Instance properties

Also inherits properties from [`Event`](event.md); the most commonly used are `type` and `target`. All the properties in the table below are read-only, and assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`dx`](recycler-view-item-offset-event/dx.md) <small>read-only</small> | How far the row is horizontally from its position this frame, in dp |
| [`dy`](recycler-view-item-offset-event/dy.md) <small>read-only</small> | How far the row is vertically from its position this frame, in dp |
| [`isActive`](recycler-view-item-offset-event/isactive.md) <small>read-only</small> | Whether the finger is still down |
| [`view`](recycler-view-item-event/view.md) <small>read-only</small> | The row being dragged or swiped. Inherited from `RecyclerViewItemEvent` |
| [`id`](recycler-view-item-event/id.md) <small>read-only</small> | The id of that item. Inherited from `RecyclerViewItemEvent` |

These properties are on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't get them, so read them one by one. See [Events with fields](event.md#events-with-fields).

## Which events are this class

| Object | Event |
| --- | --- |
| [`RecyclerView`](recycler-view.md) | [`itemdragmove`](recycler-view/itemdragmove-event.md), [`itemswipemove`](recycler-view/itemswipemove-event.md) |

It can be canceled: for these two events dispatched by the list, `cancelable` is `true`. `preventDefault()` makes the system not translate the row this frame.

## Examples

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b', 'c'];
list.swipeDirections = ['left'];
list.addEventListener('itemswipemove', (e) => {
  console.log(e.id, e.dx, e.isActive);
});
```

**Effect**: After the rows are created in `createview` and the list is put in an activity, when the user swipes an item to the left, one line is printed per frame: the item's id, how many dp the row has moved left from its original position (a negative number), and `true` while the finger is down. During the animation where the row slides out or springs back after release, `isActive` is `false`.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `ItemTouchHelper.Callback.onChildDraw(c, recyclerView, viewHolder, dX, dY, actionState, isCurrentlyActive)` | `itemdragmove` and `itemswipemove` events |
| The `dX` and `dY` parameters (pixels) | `event.dx` and `event.dy` (dp) |
| The `isCurrentlyActive` parameter | `event.isActive` |
| Overriding `onChildDraw()` without calling `super` | `event.preventDefault()` |

## See also

- [`itemdragmove`](recycler-view/itemdragmove-event.md), [`itemswipemove`](recycler-view/itemswipemove-event.md): when they are dispatched
- [`RecyclerViewItemEvent`](recycler-view-item-event.md): the parent class
- [Drag to reorder and swipe to dismiss](../guides/list-drag-and-swipe.md)
