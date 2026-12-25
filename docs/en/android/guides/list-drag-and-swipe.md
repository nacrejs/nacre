# Drag to reorder and swipe to dismiss

This guide shows how to let the items in a [`RecyclerView`](../api/recycler-view.md) be dragged to change their order and swiped sideways to remove them: long-press to drag, drag from a drag handle, let only some items be dragged, save the new order, swipe to remove, reveal a color underneath while swiping, and ask for confirmation before removing.

For how to build the list itself, see [Build a list](lists.md).

## Recommended practices

- **The list changes `items` itself for a drag or a swipe.** When you drag an item over, the list moves it there; when you swipe an item away, the list removes it. Listeners only do your app's own work: remove the data in [`itemdismiss`](../api/recycler-view/itemdismiss-event.md), and save the new order in [`itemdragend`](../api/recycler-view/itemdragend-event.md).
- **For a vertical list, write `['up', 'down']` for the drag directions, and `['left']`, `['right']`, or both for the swipe directions.**
- **Exclude items that shouldn't move, such as group headers, by kind.** Give them a `viewType` of their own, and don't put it in [`dragViewTypes`](../api/recycler-view/dragviewtypes.md) or [`swipeViewTypes`](../api/recycler-view/swipeviewtypes.md).
- **To let users drag as soon as they press, use a drag handle.** Turn off long-press drag, and call [`startDrag()`](../api/recycler-view/startdrag.md) in the handle's `touchstart`.

## A first example

Starting from a blank app, build a to-do list: long-press an item to drag it to a new place, and swipe left or right to remove it.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;

  /** @type {Map<string, string>} */
  const todos = new Map([
    ['t1', 'Buy groceries'], ['t2', 'Return books'], ['t3', 'Book flights'],
    ['t4', 'Pay utilities'], ['t5', 'Pick up parcel'], ['t6', 'Book dentist'],
  ]);

  const list = new RecyclerView();
  list.layoutManager = new LinearLayoutManager();
  list.items = [...todos.keys()];
  list.dragDirections = ['up', 'down'];
  list.swipeDirections = ['left', 'right'];

  list.addEventListener('createview', (ev) => {
    const cell = new TextView();
    cell.textSize = 16;
    cell.paddingStart = 16;
    cell.gravity = ['centerVertical'];
    cell.layout = { width: 'matchParent', height: 56 };
    ev.view = cell;
  });
  list.addEventListener('bindview', (ev) => {
    if (ev.view instanceof TextView) ev.view.text = todos.get(String(ev.id)) ?? '';
  });
  list.addEventListener('itemdismiss', (ev) => {
    todos.delete(String(ev.id));
  });

  activity.contentView = list;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    list.paddingTop = insets.systemBars.top;
    list.paddingBottom = insets.systemBars.bottom;
  });
});
```

**Effect**

- Long-press an item and it moves up and down with your finger; when it passes the item next to it, the two swap places. After you let go, it stays in its new place.
- Swipe an item left or right; if you let go after it is more than halfway out, or flick it quickly, it is removed and the items below move up. If you let go before it is far enough, it springs back.

On a Pixel 6 (Android 17), long-press dragging and swiping with a finger behave as described above.

To try one of the sections below on its own, write these lines first, then follow them with that section's code:

```js
/** @type {Map<string, string>} */
const todos = new Map([['t1', 'Buy groceries'], ['t2', 'Return books'], ['t3', 'Book flights'], ['t4', 'Pay utilities']]);
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = [...todos.keys()];
```

## Long-press to drag

Write [`dragDirections`](../api/recycler-view/dragdirections.md) and items can be dragged with a long press:

```js
list.dragDirections = ['up', 'down'];
```

**Effect**: After the list is in an activity, long-press an item to start dragging it; it can only move up and down.

- The directions are `'up'`, `'down'`, `'left'`, `'right'`, `'start'`, and `'end'`. In a grid, write all four and an item can be dragged to any cell. `'start'` and `'end'` follow the text direction: in left-to-right text, `'start'` is left.
- An empty array (the default) means nothing can be dragged.
- When the dragged item passes halfway over the item next to it ([`moveThreshold`](../api/recycler-view/movethreshold.md), default `0.5`), [`itemmove`](../api/recycler-view/itemmove-event.md) is dispatched, carrying `from` and `to`; if the listener doesn't cancel it, the list moves this item in `items` from `from` to `to`. If the finger keeps dragging, it comes once for each item passed.
- When you drag to the edge of the list, the list scrolls that way by itself.

The events of one drag are, in order: [`itemdragstart`](../api/recycler-view/itemdragstart-event.md); one [`itemdragmove`](../api/recycler-view/itemdragmove-event.md) per frame, and one `itemmove` for each item passed; and one `itemdragend` after you let go and the item settles into place.

## Drag from a handle

Put a drag handle on the right of each row; pressing and holding it starts the drag, with no long press:

```js
list.dragDirections = ['up', 'down'];
list.isLongPressDragEnabled = false;

/** @type {WeakMap<View, TextView>} */
const titles = new WeakMap();

list.addEventListener('createview', (e) => {
  const row = new LinearLayout();
  row.orientation = 'horizontal';
  row.layout = { width: 'matchParent', height: 56 };
  const title = new TextView();
  title.layout = { width: 0, height: 'matchParent', weight: 1 };
  const handle = new TextView();
  handle.text = '≡';
  handle.layout = { width: 48, height: 'matchParent' };
  handle.addEventListener('touchstart', () => list.startDrag(row));
  row.addView(title);
  row.addView(handle);
  titles.set(row, title);
  e.view = row;
});
list.addEventListener('bindview', (e) => {
  const title = e.view === null ? undefined : titles.get(e.view);
  if (title !== undefined) title.text = todos.get(String(e.id)) ?? '';
});
```

**Effect**: After the list is in an activity, each row has a `≡` on the right. Press `≡` and move your finger, and the row is dragged along. Long-pressing elsewhere on the row doesn't drag.

- Write `false` for [`isLongPressDragEnabled`](../api/recycler-view/islongpressdragenabled.md) to turn off long-press drag; if you don't, a long press anywhere on the row can drag too.
- `startDrag()` takes the row itself, not the drag handle. Call it in `touchstart`, when the finger is pressed on the list.
- When this item can't be dragged (the directions are empty, or its kind isn't in `dragViewTypes`), `startDrag()` throws `InvalidStateError`: `Failed to execute 'startDrag' on 'RecyclerView': dragging is not enabled for this item`.

Swiping works the same way: turn off [`isItemViewSwipeEnabled`](../api/recycler-view/isitemviewswipeenabled.md) and call [`startSwipe()`](../api/recycler-view/startswipe.md) on the handle.

## Let only some items be dragged

Pin the first item at the top and let the others be dragged:

```js
list.items = [{ id: 'pinned', viewType: 'pinned' }, ...list.items];
list.dragDirections = ['up', 'down'];
list.dragViewTypes = ['default'];

list.addEventListener('itemmove', (e) => {
  if (e.to === 0) e.preventDefault();
});
```

**Effect**: After the list is in an activity, long-pressing `pinned` doesn't drag; the other items can be dragged, but not in front of `pinned`.

- [`dragViewTypes`](../api/recycler-view/dragviewtypes.md) lists the kinds that can be dragged; `null` (the default) means all kinds can be dragged. An item written as just an id has the kind `'default'`.
- Call `preventDefault()` in `itemmove` and this time the places aren't swapped.
- You can also write `items` yourself in `itemmove`; the list goes by what you wrote and no longer moves by itself. To always decide yourself, write it on every `itemmove`: one drag brings several `itemmove`, and on the ones you didn't write, the list moves as usual.

## Save the new order

After one drag finishes, reading `items` in `itemdragend` gives the new order:

```js
list.dragDirections = ['up', 'down'];
list.addEventListener('itemdragend', () => {
  application.storage.set('todo-order', list.items.map((item) => String(item)));
});
```

**Effect**: After the list is in an activity, each time a drag finishes, the new order is saved in [local storage](../api/application/storage.md); for example, after `t2` is dragged to the front, what is saved is `['t2', 't1', 't3', 't4']`.

Next time, lay out in the saved order:

```js
const saved = application.storage.get('todo-order');
/** @type {string[]} */
const order = [];
if (Array.isArray(saved)) {
  for (const id of saved) {
    if (typeof id === 'string' && todos.has(id)) order.push(id);
  }
}
for (const id of todos.keys()) {
  if (!order.includes(id)) order.push(id);
}
list.items = order;
```

**Effect**: `items` is in the saved order; to-dos added after saving are appended at the end, and removed ones no longer appear.

- Don't save in `itemmove`: one drag brings several `itemmove`, while `itemdragend` comes only once, and it is the last one.
- When `itemmove` is dispatched, `items` is still as it was before the move; the list moves only after the listeners have run.

## Swipe to remove

Write [`swipeDirections`](../api/recycler-view/swipedirections.md) and items can be swiped away. When one is swiped away, the list removes it from `items`, and your app's own data is removed in `itemdismiss`:

```js
list.swipeDirections = ['left'];
list.addEventListener('itemdismiss', (e) => {
  todos.delete(String(e.id));
});
```

**Effect**: After the list is in an activity, swipe an item left; if you let go after it is more than halfway out, or flick it quickly, it is removed and the items below move up; if you let go before it is far enough, it springs back.

- How far it has to go to count as swiped away depends on [`swipeThreshold`](../api/recycler-view/swipethreshold.md): `0` to `1`, a fraction of the row's width, default `0.5`.
- The `direction` of [`itemdismiss`](../api/recycler-view/itemdismiss-event.md) is the direction it was swiped away in. When both directions are on, you can do different things by direction.
- When `itemdismiss` is dispatched, the item is still in `items`; the list removes it only after the listeners have run.

The events of one swipe are, in order: [`itemswipestart`](../api/recycler-view/itemswipestart-event.md); one [`itemswipemove`](../api/recycler-view/itemswipemove-event.md) per frame; for one that was swiped away, one `itemdismiss`; and finally one [`itemswipeend`](../api/recycler-view/itemswipeend-event.md). For one that didn't go far enough and sprang back, there is no `itemdismiss`.

## Reveal a color underneath while swiping

Make the row two layers: the bottom layer is red and the top layer is the content. Call `preventDefault()` in `itemswipemove`, so the row itself doesn't move and only the top layer is moved aside by `dx`:

```js
/** @type {WeakMap<View, TextView>} */
const fronts = new WeakMap();
list.swipeDirections = ['left'];

list.addEventListener('createview', (e) => {
  const cell = new FrameLayout();
  cell.layout = { width: 'matchParent', height: 56 };
  cell.background = new ColorDrawable('#e53935');
  const front = new TextView();
  front.layout = { width: 'matchParent', height: 'matchParent' };
  front.background = new ColorDrawable('#ffffff');
  cell.addView(front);
  fronts.set(cell, front);
  e.view = cell;
});
list.addEventListener('bindview', (e) => {
  const front = e.view === null ? undefined : fronts.get(e.view);
  if (front !== undefined) front.text = todos.get(String(e.id)) ?? '';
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
list.addEventListener('itemdismiss', (e) => {
  todos.delete(String(e.id));
});
```

**Effect**: After the list is in an activity, swipe an item left; the white top layer moves left with your finger and red is revealed on the right; if it goes far enough, the item is removed. Tried with a finger on a Pixel 6 (Android 17).

- The `dx` of `itemswipemove` is how far the row is from its original place in this frame, in dp, negative when going left. It is also dispatched on every frame of the animation of springing back or sliding out after you let go, so the top layer follows the spring back.
- Even if you called `preventDefault()`, the item is still swiped away: if it goes far enough, `itemdismiss` is still dispatched and it is still removed.
- The top layer is moved by you, and the list doesn't restore it. Move it back to `0` in `itemswipeend`, so that when this row is later used to show another item it isn't crooked.

## Ask for confirmation before removing

Call `preventDefault()` in `itemdismiss`, and the item stays and springs back. After the user confirms, remove it from `items` yourself:

```js
const confirmButton = new TextView();
confirmButton.text = 'Confirm delete';

/** @type {string | null} */
let pending = null;

list.swipeDirections = ['left'];
list.addEventListener('itemdismiss', (e) => {
  e.preventDefault();
  pending = String(e.id);
  confirmButton.text = 'Confirm delete "' + (todos.get(pending) ?? '') + '"';
});
confirmButton.addEventListener('click', () => {
  if (pending === null) return;
  const id = pending;
  pending = null;
  todos.delete(id);
  list.items = list.items.filter((item) => item !== id);
});
```

**Effect**: After both `list` and `confirmButton` are in an activity, swipe an item away and it springs back, and the button shows which item is to be removed; tap the button and the item is removed and the items below move up.

- The duration of the spring-back animation follows the remove duration of [`itemAnimator`](../api/recycler-view/itemanimator.md); when `itemAnimator` is `null` it is 250 milliseconds. `itemswipeend` is dispatched only after it has sprung back.
- You can also write `items` directly in `itemdismiss`: the list goes by what you wrote and no longer removes it by itself. If the `items` you wrote still has this item, it springs back.

For how to build the overlay used for confirmation, see [Building dialogs and menus from views](overlays.md).

## See also

- [`RecyclerView`](../api/recycler-view.md): all properties, methods, and events
- [`RecyclerViewItemEvent`](../api/recycler-view-item-event.md), [`RecyclerViewItemOffsetEvent`](../api/recycler-view-item-offset-event.md), [`RecyclerViewItemMoveEvent`](../api/recycler-view-item-move-event.md), [`RecyclerViewItemDismissEvent`](../api/recycler-view-item-dismiss-event.md): the event objects of drags and swipes
- [Build a list](lists.md)
- [Responding to touch and gestures](touch.md): touch events such as `touchstart`
