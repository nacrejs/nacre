---
type: reference
native: androidx.recyclerview.widget.RecyclerView
status: partial
---

# `RecyclerView`

**`RecyclerView`** represents a scrollable list. It creates views only for the few items visible on screen, and as you scroll it takes the views that scrolled off screen and uses them to show the items that scroll into view.

Each item in the list is shown by a **row**: a plain view created in JS, such as a `TextView` or a `LinearLayout` holding several child views. The content of the list is a snapshot, [`items`](recycler-view/items.md): a series of ids, each id standing for one item. When you write a new snapshot, the system compares it by id to work out which items were added, removed, or moved, and updates the screen with animations. When the system needs a new row it dispatches [`createview`](recycler-view/createview-event.md), and the listener creates a view and hands it over; when it needs to show an item in a row it dispatches [`bindview`](recycler-view/bindview-event.md), and the listener fills in the content by id.

`RecyclerView` is a [view](view.md) but not a [`ViewGroup`](view-group.md): it has no `addView()` or `children`, and the system adds, removes, and reuses the rows. A row's [`parent`](view/parent.md) is the list. How the items are arranged is decided by [`layoutManager`](recycler-view/layoutmanager.md): in one column or one row ([`LinearLayoutManager`](linear-layout-manager.md)), as a grid ([`GridLayoutManager`](grid-layout-manager.md)), or as a staggered grid ([`StaggeredGridLayoutManager`](staggered-grid-layout-manager.md)).

Most of its properties are [state](native-classes.md#the-four-kinds-of-members) and can be written while the view is free. The scroll position and which items are visible are layout values, and are `null` before the list is put in an activity. The scrolling methods are actions, and throw `InvalidStateError` while the list is free. An activity is the window the system creates for the app and the UI is shown in; see [How the runtime works](how-it-works.md).

**Inheritance**: `EventTarget` → [`View`](view.md) → `RecyclerView`

For how to use it to make lists, grids, staggered grids, and paging, see the guide [Making a list](../guides/lists.md); for drag to reorder and swipe to dismiss, see [Drag to reorder and swipe to dismiss](../guides/list-drag-and-swipe.md).

## Constructor

[`RecyclerView()`](recycler-view/constructor.md)

Creates a free `RecyclerView`: it has no items and no layout manager.

## Instance properties

Also inherits properties from [`View`](view.md). Inherited properties commonly used with a list are the four paddings (such as [`paddingTop`](view/paddingtop.md)), [`layout`](view/layout.md), and `background`.

Content and arrangement:

| Property | Description |
| --- | --- |
| [`items`](recycler-view/items.md) | The content of the list: a series of ids, or `{ id, viewType }` with a `viewType` |
| [`layoutManager`](recycler-view/layoutmanager.md) | How the items are arranged: one column, a grid, or a staggered grid |
| [`itemAnimator`](recycler-view/itemanimator.md) | The animation when items are added, removed, or moved |
| [`itemDecorations`](recycler-view/itemdecorations.md) <small>read-only</small> | Item decorations (offsets and dividers) added to this list |
| [`hasFixedSize`](recycler-view/hasfixedsize.md) | The list's own size doesn't change with its content |
| [`itemViewCacheSize`](recycler-view/itemviewcachesize.md) | How many rows that just scrolled off screen are kept, so they don't have to be refilled when scrolled back |
| [`snap`](recycler-view/snap.md) | Where the list stops after release: anywhere, at the center line, or one item at a time |

Drag to reorder and swipe to dismiss:

| Property | Description |
| --- | --- |
| [`dragDirections`](recycler-view/dragdirections.md) | The directions an item can be dragged in |
| [`swipeDirections`](recycler-view/swipedirections.md) | The directions an item can be swiped away in |
| [`dragViewTypes`](recycler-view/dragviewtypes.md) | Which kinds of items can be dragged |
| [`swipeViewTypes`](recycler-view/swipeviewtypes.md) | Which kinds of items can be swiped away |
| [`isLongPressDragEnabled`](recycler-view/islongpressdragenabled.md) | A long press on an item starts a drag |
| [`isItemViewSwipeEnabled`](recycler-view/isitemviewswipeenabled.md) | A horizontal swipe on an item starts a swipe |
| [`swipeThreshold`](recycler-view/swipethreshold.md) | How far an item must be swiped to count as swiped away |
| [`moveThreshold`](recycler-view/movethreshold.md) | How far an item must be dragged past its neighbor to swap places |
| [`touchIntercept`](view-group/touchintercept.md) | Declarative rule to intercept touches from item cells |

Scroll state and position (layout values):

| Property | Description |
| --- | --- |
| [`scrollState`](recycler-view/scrollstate.md) <small>read-only</small> | Idle, being dragged by a finger, or still gliding |
| [`snapPosition`](recycler-view/snapposition.md) <small>read-only</small> | Which item `snap` stopped the list at |
| [`verticalScrollOffset`](recycler-view/verticalscrolloffset.md) <small>read-only</small> | How far it has scrolled vertically, in dp |
| [`verticalScrollRange`](recycler-view/verticalscrollrange.md) <small>read-only</small> | How long the content is vertically in total, in dp |
| [`verticalScrollExtent`](recycler-view/verticalscrollextent.md) <small>read-only</small> | How much of it is visible vertically, in dp |
| [`horizontalScrollOffset`](recycler-view/horizontalscrolloffset.md) <small>read-only</small> | How far it has scrolled horizontally, in dp |
| [`horizontalScrollRange`](recycler-view/horizontalscrollrange.md) <small>read-only</small> | How long the content is horizontally in total, in dp |
| [`horizontalScrollExtent`](recycler-view/horizontalscrollextent.md) <small>read-only</small> | How much of it is visible horizontally, in dp |

Which items are visible, from which to which, is read on the layout manager, such as `firstVisibleItemPosition` on [`LinearLayoutManager`](linear-layout-manager.md).

## Instance methods

Also inherits methods from [`View`](view.md).

Scrolling:

| Method | Description |
| --- | --- |
| [`scrollToPosition()`](recycler-view/scrolltoposition.md) | Jumps to an item |
| [`smoothScrollToPosition()`](recycler-view/smoothscrolltoposition.md) | Scrolls to an item with an animation |
| [`scrollBy()`](recycler-view/scrollby.md) | Scrolls a distance immediately |
| [`smoothScrollBy()`](recycler-view/smoothscrollby.md) | Scrolls a distance with an animation |
| [`stopScroll()`](recycler-view/stopscroll.md) | Stops the scroll in progress |

Rows:

| Method | Description |
| --- | --- |
| [`viewAt()`](recycler-view/viewat.md) | Which row an item is currently shown in |
| [`positionOf()`](recycler-view/positionof.md) | Which item a row is currently showing |
| [`rebindItems()`](recycler-view/rebinditems.md) | The content of these items changed; refill them in their existing rows |

Decorations:

| Method | Description |
| --- | --- |
| [`addItemDecoration()`](recycler-view/additemdecoration.md) | Adds an item decoration to the list |
| [`removeItemDecoration()`](recycler-view/removeitemdecoration.md) | Removes an item decoration from the list |
| [`invalidateItemDecorations()`](recycler-view/invalidateitemdecorations.md) | Recalculates item offsets and redraws decorations |

Drag to reorder and swipe to dismiss:

| Method | Description |
| --- | --- |
| [`startDrag()`](recycler-view/startdrag.md) | Starts dragging an item from a drag handle |
| [`startSwipe()`](recycler-view/startswipe.md) | Starts swiping an item from a handle |

## Events

You can add listeners while the view is free; they start receiving events once the list is put in an activity.

Rows:

| Event | When it is dispatched |
| --- | --- |
| [`createview`](recycler-view/createview-event.md) | The system needs a new row. Dispatched immediately |
| [`bindview`](recycler-view/bindview-event.md) | The system needs to show an item in a row. Dispatched immediately |

Scrolling:

| Event | When it is dispatched |
| --- | --- |
| [`scroll`](recycler-view/scroll-event.md) | The list scrolled; the event carries how far it scrolled this time |
| [`scrollstatechange`](recycler-view/scrollstatechange-event.md) | `scrollState` changed |

Drag to reorder:

| Event | When it is dispatched |
| --- | --- |
| [`itemdragstart`](recycler-view/itemdragstart-event.md) | An item starts being dragged |
| [`itemdragmove`](recycler-view/itemdragmove-event.md) | Each frame the dragged item moves. Can be canceled |
| [`itemmove`](recycler-view/itemmove-event.md) | The dragged item passed its neighbor and the two should swap places. Can be canceled |
| [`itemdragend`](recycler-view/itemdragend-event.md) | The drag ended |

Swipe to dismiss:

| Event | When it is dispatched |
| --- | --- |
| [`itemswipestart`](recycler-view/itemswipestart-event.md) | An item starts being swiped |
| [`itemswipemove`](recycler-view/itemswipemove-event.md) | Each frame the swiped item moves. Can be canceled |
| [`itemdismiss`](recycler-view/itemdismiss-event.md) | An item was swiped away and should be removed. Can be canceled |
| [`itemswipeend`](recycler-view/itemswipeend-event.md) | The swipe ended |

Commonly used events inherited from [`View`](view.md):

| Event | When it is dispatched |
| --- | --- |
| [`layoutchange`](view/layoutchange-event.md) | The list's own position or size changed |
| [`touchintercept`](view-group/touchintercept-event.md) | Synchronously before touch reaches a cell; call `preventDefault()` to intercept |

## Snapshots and ids

The list doesn't store the data of each item, only the ids. An id is a string or an integer and can't repeat within one `items`; `'1'` and `1` are two different ids. The app keeps the data itself, keyed by id, for example in a `Map`, and fetches it by id in `bindview` to fill the row.

When you write a new `items`, the system compares it with the previous one by id: ids that are new are added items, ids that are gone are removed items, and ids whose order changed are moved items. These changes are animated on screen (see [`itemAnimator`](recycler-view/itemanimator.md)). For an item whose id didn't change, the system assumes the content didn't change: a row that moved isn't dispatched `bindview` again. When an item's id is unchanged but its content changed, call [`rebindItems()`](recycler-view/rebinditems.md).

One list can have several kinds of rows, such as group headers and ordinary items. The kind of each item is written in the `viewType` of `{ id, viewType }`; an item written as just an id has the kind `'default'`. Only rows of the same kind are reused for each other.

## Rows: create, bind, reuse

A row goes through these steps from being created to no longer being used:

1. **Create.** When the system needs a kind of row and has no idle row of that kind, it dispatches `createview`. The listener creates a free view and writes it to `e.view`. The row's width, height, and margins are written on the row's own [`layout`](view/layout.md).
2. **Bind.** When the system wants to show a given item in this row, it dispatches `bindview`, carrying the item's `id` and the row `view`. The listener sets up the content by id.
3. **Reuse.** After a row scrolls off screen, the system keeps it, and the next time it needs to show another item of the same kind it dispatches `bindview` again with that row. So in `bindview` you must set everything the item shows, not only the things that differ from the defaults.
4. **Release.** The system keeps at most a limited number of rows, and drops the extras. A dropped row is removed from the list and becomes a [free](native-classes.md#a-view-is-created-free) view again, with `parent` and `activity` both `null`; once JS no longer references it, it is garbage collected.

Both creating a row and binding a row are dispatched immediately: the system pauses in the middle of layout, waits for the listeners to finish, and then continues. Don't do slow work in the listeners. On a Pixel 6 (Android 17), for a list that filled the screen with 128 dp of top padding and rows 64 dp tall, the first screen created 13 rows; after scrolling back and forth over several screens and jumping a few times, 58 rows had been created in total, the list was holding 23, and rows had been bound 145 times.

Which item a row shows isn't fixed: the same row shows different items one after another. To find the item a row is currently showing, use [`positionOf()`](recycler-view/positionof.md); to find the row from an item's position, use [`viewAt()`](recycler-view/viewat.md).

## There is no absolute scroll position

The list creates rows and measures heights only for the visible items, and it doesn't know how tall the items that haven't been laid out are. So the list has no scroll position you can read or write:

- Scroll with methods: [`scrollBy()`](recycler-view/scrollby.md) scrolls a distance, and [`scrollToPosition()`](recycler-view/scrolltoposition.md) jumps to an item.
- The [`scroll`](recycler-view/scroll-event.md) event carries how far this scroll went (`dx`, `dy`), not where it ended up.
- To find which items are visible, from which to which, read the `firstVisibleItemPosition` group on the layout manager.
- The [`verticalScrollOffset`](recycler-view/verticalscrolloffset.md) group, used to build scrollbars, is accurate when the rows are all the same height, and an estimate based on the visible rows when they differ.

`View`'s [`scrollX`](view/scrollx.md) and [`scrollY`](view/scrolly.md) have no effect on a list, and read as 0.

## Examples

### A scrollable list

Starting from a blank app, show a list of 100 items.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;

  /** @type {Map<string, string>} */
  const names = new Map();
  for (let i = 1; i <= 100; i++) names.set('p' + i, 'Product ' + i);

  const list = new RecyclerView();
  list.layoutManager = new LinearLayoutManager();
  list.items = [...names.keys()];

  list.addEventListener('createview', (ev) => {
    const cell = new TextView();
    cell.textSize = 16;
    cell.paddingStart = 16;
    cell.gravity = ['centerVertical'];
    cell.layout = { width: 'matchParent', height: 56 };
    ev.view = cell;
  });
  list.addEventListener('bindview', (ev) => {
    if (ev.view instanceof TextView) ev.view.text = names.get(String(ev.id)) ?? '';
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

- Below the status bar is a column of "Product 1", "Product 2", and so on, each item 56 dp tall and as wide as the screen. Swiping up and down with a finger scrolls the list.
- The system dispatches `createview` only for as many items as fit on screen, and as you scroll it dispatches `bindview` on the rows that scrolled out to show the new items.

### Adding an item at the front

```js
const list = new RecyclerView();
list.items = ['a', 'b', 'c'];
list.items = ['new', ...list.items];
console.log(list.items.join(','));
```

**Result**: The console prints `new,a,b,c`. When the list is in an activity and you write it this way, `new` goes to item 0 and is dispatched `bindview`; the original three items move to items 1 to 3, stay in their existing rows, and aren't dispatched `bindview` again.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `new RecyclerView(context)` | `new RecyclerView()` |
| `rv.setLayoutManager(new LinearLayoutManager(context))` | `rv.layoutManager = new LinearLayoutManager()` |
| `rv.setAdapter(adapter)`, the Adapter's `getItemCount()` | `rv.items = ids` |
| `adapter.notifyItemInserted()` and so on, or `DiffUtil` | Write a new `items` |
| `Adapter.onCreateViewHolder()` | `createview` event |
| `Adapter.onBindViewHolder()` | `bindview` event |
| `Adapter.getItemViewType()` | `viewType` in `items` |
| `adapter.notifyItemChanged(position)` | `rv.rebindItems([id])` |
| `rv.findViewHolderForAdapterPosition(position).itemView` | `rv.viewAt(position)` |
| `rv.getChildAdapterPosition(view)` | `rv.positionOf(view)` |
| `onScrolled()` and `onScrollStateChanged()` of `rv.addOnScrollListener()` | `scroll` and `scrollstatechange` events |
| `new LinearSnapHelper().attachToRecyclerView(rv)` | `rv.snap = 'center'` |
| `new PagerSnapHelper().attachToRecyclerView(rv)` | `rv.snap = 'page'` |
| `new ItemTouchHelper(callback).attachToRecyclerView(rv)` | States such as `rv.dragDirections` and `rv.swipeDirections`, and the events starting with `item` |
| `itemTouchHelper.startDrag(viewHolder)` | `rv.startDrag(view)` |

A row is the view the listener created, not wrapped in a `ViewHolder`. In JS, `RecyclerView` inherits from `View`, not from `ViewGroup`.

## See also

- [Making a list](../guides/lists.md): lists, grids, staggered grids, paging, loading more
- [Drag to reorder and swipe to dismiss](../guides/list-drag-and-swipe.md)
- [`LinearLayoutManager`](linear-layout-manager.md), [`GridLayoutManager`](grid-layout-manager.md), [`StaggeredGridLayoutManager`](staggered-grid-layout-manager.md): the three values of `layoutManager`
- [`DefaultItemAnimator`](default-item-animator.md): the type of `itemAnimator`
- [`ScrollView`](scroll-view.md): a scroll view that holds a single piece of content; use it when there isn't much content and no reuse is needed
