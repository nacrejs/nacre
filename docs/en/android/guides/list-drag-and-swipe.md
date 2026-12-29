# Drag-to-reorder and swipe-to-dismiss

This guide shows how to add drag-to-reorder and swipe-to-dismiss gestures to a [`RecyclerView`](../api/recycler-view.md) using [`ItemTouchHelper`](../api/item-touch-helper.md).

See [Building a list](lists.md) for basic list setup.

## Recommended practices

- **Pair [`ItemTouchHelper`](../api/item-touch-helper.md) with [`RecyclerAdapter`](../api/recycler-adapter.md).** Inside `onMove`, reorder your backing array, call `adapter.notifyItemMoved(fromPosition, toPosition)`, and return `true`. Inside `onSwiped`, remove the item, update `adapter.itemCount`, and call `adapter.notifyItemRemoved(position)`.
- **Use `ItemTouchHelper.UP | ItemTouchHelper.DOWN` for vertical `dragDirs`** and `ItemTouchHelper.START | ItemTouchHelper.END` (or `LEFT | RIGHT`) for `swipeDirs`.
- **Pass a callback for `dragDirs` or `swipeDirs`** `(rv, view) => number` using `rv.getChildAdapterPosition(view)` when certain rows (such as pinned headers) must not move.
- **For drag handles, set `isLongPressDragEnabled: false`** and call `helper.startDrag(row)` on `touchstart`.

## A first example

Starting from a blank app: a to-do list supporting long-press drag reordering and horizontal swipe-to-dismiss.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const toPx = (v) => Math.round(v * activity.density);

  const todos = ['Groceries', 'Return books', 'Book flight', 'Pay bills', 'Pick up package', 'Dentist'];

  const rv = new RecyclerView(activity);
  rv.layoutManager = new LinearLayoutManager(activity, 'vertical', false);

  const adapter = new RecyclerAdapter({
    itemCount: todos.length,
    onCreateView() {
      const cell = new TextView(activity);
      cell.setTextSize(0, toPx(16));
      cell.setPadding(toPx(16), toPx(16), toPx(16), toPx(16));
      cell.layoutParams = new LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
      return cell;
    },
    onBindView(view, position) {
      if (view instanceof TextView) {
        view.text = todos[position] ?? '';
      }
    },
  });
  rv.adapter = adapter;

  const helper = new ItemTouchHelper({
    dragDirs: ItemTouchHelper.UP | ItemTouchHelper.DOWN,
    swipeDirs: ItemTouchHelper.START | ItemTouchHelper.END,
    onMove(_rv, _src, _target, fromPos, toPos) {
      const [moved] = todos.splice(fromPos, 1);
      todos.splice(toPos, 0, moved);
      adapter.notifyItemMoved(fromPos, toPos);
      return true;
    },
    onSwiped(_view, _direction, position) {
      todos.splice(position, 1);
      adapter.itemCount = todos.length;
      adapter.notifyItemRemoved(position);
    },
  });
  helper.attachToRecyclerView(rv);

  activity.setContentView(rv);
});
```

**Effect**

- Long-pressing an item lets you drag it vertically and swap positions live.
- Swiping an item past the dismiss threshold invokes `onSwiped` and removes it.

## Dragging from a handle

Disable automatic long-press drag (`isLongPressDragEnabled: false`) and call `helper.startDrag(row)` from the handle's `touchstart` listener (pass the item root view `row`, not the handle):

```js
/** @type {WeakMap<View, TextView>} */
const titleMap = new WeakMap();

let helper;

const adapter = new RecyclerAdapter({
  itemCount: todos.length,
  onCreateView() {
    const row = new LinearLayout(activity);
    row.orientation = 'horizontal';
    row.layoutParams = new LayoutParams(LayoutParams.MATCH_PARENT, 140);

    const title = new TextView(activity);
    title.setPadding(32, 0, 16, 0);
    const titleLp = new LinearLayoutParams(0, LayoutParams.MATCH_PARENT, 1);
    titleLp.gravity = Gravity.CENTER_VERTICAL;

    const handle = new TextView(activity);
    handle.text = '≡';
    handle.gravity = Gravity.CENTER;
    handle.addEventListener('touchstart', () => {
      helper.startDrag(row);
    });

    row.addView(title, titleLp);
    row.addView(handle, new LinearLayoutParams(120, LayoutParams.MATCH_PARENT));
    titleMap.set(row, title);
    return row;
  },
  onBindView(view, position) {
    const title = titleMap.get(view);
    if (title) title.text = todos[position] ?? '';
  },
});

helper = new ItemTouchHelper({
  dragDirs: ItemTouchHelper.UP | ItemTouchHelper.DOWN,
  isLongPressDragEnabled: false,
  isItemViewSwipeEnabled: false,
  onMove(_rv, _src, _target, fromPos, toPos) {
    const [moved] = todos.splice(fromPos, 1);
    todos.splice(toPos, 0, moved);
    adapter.notifyItemMoved(fromPos, toPos);
    return true;
  },
});
helper.attachToRecyclerView(rv);
```

- Similarly, set `isItemViewSwipeEnabled: false` and call `helper.startSwipe(row)` to initiate swiping manually.

## Restricting which items can drag

Pass functions for `dragDirs` or `swipeDirs` to return `0` for non-draggable items:

```js
const helper = new ItemTouchHelper({
  dragDirs(recyclerView, view) {
    const pos = recyclerView.getChildAdapterPosition(view);
    return pos === 0 ? 0 : ItemTouchHelper.UP | ItemTouchHelper.DOWN;
  },
  swipeDirs: 0,
  onMove(_rv, _src, _target, fromPos, toPos) {
    if (toPos === 0) return false;
    const [moved] = todos.splice(fromPos, 1);
    todos.splice(toPos, 0, moved);
    adapter.notifyItemMoved(fromPos, toPos);
    return true;
  },
});
```

- Item `0` stays pinned at the top and other items cannot move above it.

## Visual feedback and cleanup

Use `onSelectedChanged(view, actionState)` and `clearView(recyclerView, view)` to highlight active items and reset state once settled:

```js
const helper = new ItemTouchHelper({
  dragDirs: ItemTouchHelper.UP | ItemTouchHelper.DOWN,
  onSelectedChanged(view, actionState) {
    if (view && actionState === ItemTouchHelper.ACTION_STATE_DRAG) {
      view.alpha = 0.8;
    }
  },
  clearView(_rv, view) {
    view.alpha = 1;
  },
  onMove(_rv, _src, _target, fromPos, toPos) {
    const [moved] = todos.splice(fromPos, 1);
    todos.splice(toPos, 0, moved);
    adapter.notifyItemMoved(fromPos, toPos);
    return true;
  },
});
```

- Detach and dispose when finished: `helper.attachToRecyclerView(null); helper.dispose();`.

## See also

- [`ItemTouchHelper`](../api/item-touch-helper.md)
- [`RecyclerView`](../api/recycler-view.md)
- [`RecyclerAdapter`](../api/recycler-adapter.md)
- [Building a list](lists.md)
