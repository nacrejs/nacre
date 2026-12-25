# Build a list

This guide shows how to build a scrolling list with [`RecyclerView`](../api/recycler-view.md): show a column of items, add, remove, and change items, use several kinds of rows, do something when an item is tapped, scroll to an item, load more near the end, lay the list out as a grid or a staggered grid, flip through it horizontally page by page, and put a list inside a scrolling page.

A list creates views only for the items visible on screen. When you scroll, it reuses the views that scrolled out to show the newly revealed items, so even thousands of items need only a dozen or so views. The view that shows one item is called a **row**. For drag to reorder and swipe to dismiss, see [Drag to reorder and swipe to dismiss](list-drag-and-swipe.md).

## Recommended practices

- **Keep the data by id in your app; the list holds only ids.** Put each item's data in a `Map`, and write only ids to `items`. To add, remove, or move items, write a new `items`; the system compares by id to find the changes and updates with animation.
- **Build a row's structure once in `createview`, and only fill in content in `bindview`.** Install child views and click listeners in `createview`. A row is reused to show other items, so `bindview` must set everything this item displays.
- **When an item's id is unchanged but its content changed, use `rebindItems()`.** Don't change an id to refresh: changing the id removes one item and adds another, which plays the add and remove animations.
- **Give the list a height of its own.** Fill the activity, or write a fixed height on its [`layout`](../api/view/layout.md).
- **Make rows the same height when you can.** When rows are the same height, the [`verticalScrollOffset`](../api/recycler-view/verticalscrolloffset.md) group used by scroll bars is exact; when heights vary, it is an estimate.

## A first example

Starting from a blank app, show a column of 50 products. Each row has the name on top and the price below.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;

  /** @type {Map<string, { name: string, price: string }>} */
  const products = new Map();
  for (let i = 1; i <= 50; i++) {
    products.set('p' + i, { name: 'Product ' + i, price: '$ ' + i * 10 });
  }

  /** @type {WeakMap<View, { name: TextView, price: TextView }>} */
  const parts = new WeakMap();

  const list = new RecyclerView();
  list.layoutManager = new LinearLayoutManager();
  list.items = [...products.keys()];

  list.addEventListener('createview', (ev) => {
    const row = new LinearLayout();
    row.orientation = 'vertical';
    row.paddingStart = 16;
    row.paddingTop = 10;
    row.layout = { width: 'matchParent', height: 64 };
    const name = new TextView();
    name.textSize = 16;
    const price = new TextView();
    price.textSize = 13;
    price.textColor = '#888888';
    row.addView(name);
    row.addView(price);
    parts.set(row, { name, price });
    ev.view = row;
  });

  list.addEventListener('bindview', (ev) => {
    const product = products.get(String(ev.id));
    const cell = ev.view === null ? undefined : parts.get(ev.view);
    if (product === undefined || cell === undefined) return;
    cell.name.text = product.name;
    cell.price.text = product.price;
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

- Below the status bar is a column of products. Each row is 64 dp high and as wide as the screen, with a name like "Product 1" on the first line and a gray price on the second.
- Swipe up and down and the list scrolls with your finger. The system dispatches `createview` only for as many rows as fit on the screen; when you scroll, it takes the rows that scrolled out and dispatches `bindview` for them, to show the newly revealed products.

What each part does:

- [`layoutManager`](../api/recycler-view/layoutmanager.md) decides how the items are arranged. [`LinearLayoutManager`](../api/linear-layout-manager.md) arranges them in a column. Without it, the list arranges nothing.
- [`items`](../api/recycler-view/items.md) is the content of the list, a series of ids.
- [`createview`](../api/recycler-view/createview-event.md): the system needs a new row. The listener creates a view and writes it to `ev.view`. A row's width and height go on the row's own `layout`.
- [`bindview`](../api/recycler-view/bindview-event.md): the system wants to show an item in a row. `ev.id` is the item's id and `ev.view` is the row.

To try one of the sections below on its own, write these lines first, then follow them with that section's code:

```js
/** @type {Map<string, string>} */
const names = new Map();
for (let i = 1; i <= 100; i++) names.set('p' + i, 'Item ' + i);
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = [...names.keys()];
```

## Add and remove an item

Write a new `items`:

```js
names.set('p101', 'A new item');
list.items = [...list.items, 'p101'];
list.items = list.items.filter((id) => id !== 'p2');
console.log(list.items.slice(0, 3).join(','), String(list.items[list.items.length - 1]));
```

**Result**: The console prints `p1,p3,p4 p101`. When the list is in an activity, `p2` is removed from the screen and the items below move up one row; `p101` is placed last.

- If you read `items` right after writing it, you get the new value.
- The system compares the new `items` with the previous one by id: ids that are new were added, ids that are missing were removed, and ids whose order changed were moved. When a newly added item is displayed, `bindview` is dispatched; an item that was moved is still in its old row and is not filled in again.
- Ids in the same `items` can't repeat; a repeat throws `TypeError`: `items: item id "p1" appears more than once`.
- For the add, remove, and move animations, see [Change the add and remove animations](#change-the-add-and-remove-animations).

## Change an item's content

When an item's data changed but its id didn't, call [`rebindItems()`](../api/recycler-view/rebinditems.md):

```js
names.set('p1', 'Item 1 (read)');
list.rebindItems(['p1']);
```

**Effect**: When the list is in an activity and `p1` is on display, the system dispatches `bindview` again on the row that shows it, and the row changes to the new text. Other rows don't move.

- It fills in again only items that are currently laid out. When `p1` isn't laid out, `bindview` is dispatched anyway when it scrolls into view, and what is filled in is the new data.
- If you only change `names` and don't call `rebindItems()`, what's on screen doesn't change.
- Passing an id that isn't in `items` throws `NotFoundError`: `Failed to execute 'rebindItems' on 'RecyclerView': there is no item with id "nope"`.

If a row shows "which item number it is", that goes out of date after a move: rows that moved don't get `bindview` again. After a move, call `rebindItems()` on those items.

## Several kinds of rows

When group headers look different from ordinary items, give them different kinds: write `{ id, viewType }` in `items`; an item written as just an id has the kind `'default'`.

```js
const contacts = new RecyclerView();
contacts.layoutManager = new LinearLayoutManager();
contacts.items = [
  { id: 'A', viewType: 'header' }, 'ann', 'amy',
  { id: 'B', viewType: 'header' }, 'bob', 'ben',
];

contacts.addEventListener('createview', (e) => {
  const cell = new TextView();
  if (e.viewType === 'header') {
    cell.textSize = 13;
    cell.textColor = '#888888';
    cell.layout = { width: 'matchParent', height: 32 };
  } else {
    cell.textSize = 16;
    cell.layout = { width: 'matchParent', height: 56 };
  }
  e.view = cell;
});
contacts.addEventListener('bindview', (e) => {
  if (e.view instanceof TextView) e.view.text = String(e.id);
});
```

**Effect**: After it is put in an activity, the rows `A` and `B` are small gray text 32 dp high, and the rows of people's names are 56 dp high.

- The system creates and reuses rows separately by kind: a header row is used only to show headers. `createview` and `bindview` both carry `viewType`.
- Every kind must be created in `createview`. When the listener doesn't give `e.view`, a warning is printed and the item is left empty: `[Nacre] createview: no view was given for view type "empty"; the item is left empty`.
- If the same id changes kind (`{ id: 'ann', viewType: 'header' }`), the system fills it in again with a row of that kind.

## Do something when an item is tapped

Install the click listener on the row in `createview`. A row is reused to show other items, so when it is tapped, use [`positionOf()`](../api/recycler-view/positionof.md) to look up which item it shows right then:

```js
list.addEventListener('createview', (e) => {
  const cell = new TextView();
  cell.layout = { width: 'matchParent', height: 56 };
  cell.addEventListener('click', () => {
    const position = list.positionOf(cell);
    if (position === null) return;
    console.log('Tapped', String(list.items[position]));
  });
  e.view = cell;
});
```

**Effect**: After it is put in an activity, tap a row and the console prints `Tapped` and that row's id.

Don't record the id on the row in `createview`: at that time the row isn't showing any item yet, and the item it shows later will change.

## Scroll to an item

Scrolling uses methods, and they are actions: you can call them only after the list is in an activity, and a free list throws `InvalidStateError`.

```js
const top = new TextView();
top.text = 'Back to top';
top.addEventListener('click', () => {
  list.smoothScrollToPosition(0);
});
```

**Effect**: After both `top` and `list` are in an activity, tap "Back to top" and the list scrolls back to the first item with animation.

| To do this | Write |
| --- | --- |
| Jump straight to an item | [`scrollToPosition(50)`](../api/recycler-view/scrolltoposition.md) |
| Jump to an item, leaving it 16 dp from the start | `scrollToPosition(50, { offset: 16 })` |
| Scroll to an item with animation | [`smoothScrollToPosition(50)`](../api/recycler-view/smoothscrolltoposition.md) |
| Scroll by a distance | [`scrollBy(0, 200)`](../api/recycler-view/scrollby.md), [`smoothScrollBy(0, 200)`](../api/recycler-view/smoothscrollby.md), in dp |
| Stop a scroll in progress | [`stopScroll()`](../api/recycler-view/stopscroll.md) |

- `scrollToPosition()` scrolls only until that item is fully revealed: if it is below, it stops at the end; if it is above, it stops at the start; if it is already fully visible, nothing moves.
- `scrollToPosition()` doesn't scroll right away: the list jumps there the next time it lays out. `scrollBy()` scrolls right away.
- A position outside the range of `items` throws `RangeError`: `Failed to execute 'scrollToPosition' on 'RecyclerView': position 3 is out of range [0, 2]`.
- A list has no scroll position you can read and write; for the reason, see [`RecyclerView`](../api/recycler-view.md#there-is-no-absolute-scroll-position). Which items are visible now, from which to which, is in [`firstVisibleItemPosition`](../api/linear-layout-manager/firstvisibleitemposition.md) and [`lastVisibleItemPosition`](../api/linear-layout-manager/lastvisibleitemposition.md) on the layout manager.

## Load more near the end

Listen to [`scroll`](../api/recycler-view/scroll-event.md). When scrolling down and the last visible item is fewer than 5 items from the end, fetch the next page and append it to `items`:

```js
let loading = false;
let page = 1;

list.addEventListener('scroll', async (e) => {
  const layoutManager = list.layoutManager;
  if (loading || e.dy <= 0 || !(layoutManager instanceof LinearLayoutManager)) return;
  const last = layoutManager.lastVisibleItemPosition;
  if (last === null || last < list.items.length - 5) return;

  loading = true;
  try {
    const response = await fetch('https://example.com/api/items?page=' + (page + 1));
    /** @type {{ id: string, name: string }[]} */
    const more = await response.json();
    for (const item of more) names.set(item.id, item.name);
    list.items = [...list.items, ...more.map((item) => item.id)];
    page += 1;
  } finally {
    loading = false;
  }
});
```

**Effect**: After the list is in an activity, when you scroll down until only the last few items are left, the next page of data is fetched, the new items are appended at the end, and you can keep scrolling down.

- The `scroll` event carries how far this scroll went: a positive `dy` means scrolling down (looking at later items), in dp. Swiping, flinging, and calling `scrollBy()` in code all dispatch it.
- `scroll` is dispatched one turn later, and one scroll produces many of them. `loading` makes sure only one page is fetched at a time.
- A grid is a `GridLayoutManager`, which is also a `LinearLayoutManager`, so this code works as is. For a staggered grid, read [`lastVisibleItemPositions`](../api/staggered-grid-layout-manager/lastvisibleitempositions.md), one per column.

## Know when scrolling stopped

[`scrollstatechange`](../api/recycler-view/scrollstatechange-event.md) is dispatched when [`scrollState`](../api/recycler-view/scrollstate.md) changed:

```js
list.addEventListener('scrollstatechange', () => {
  if (list.scrollState === 'idle') console.log('Stopped');
});
```

**Effect**: After the list is in an activity, each time scrolling stops, the console prints `Stopped`.

`scrollState` has three values: `'idle'` is stopped, `'dragging'` is a finger dragging the list, and `'settling'` is still gliding after the finger lifted, or scrolling with animation from code. When scrolling with animation, the order is `'settling'`, `'idle'`; when swiping with a finger, it starts with `'dragging'`.

## Lay out as a grid

Change the layout manager to [`GridLayoutManager`](../api/grid-layout-manager.md); `spanCount` is how many cells there are in a line:

```js
const grid = new RecyclerView();
grid.layoutManager = new GridLayoutManager({ spanCount: 3, spanSizes: { header: 3 } });

/** @type {{ id: string, viewType: string }[]} */
const photos = [];
for (let s = 1; s <= 3; s++) {
  photos.push({ id: 'Group ' + s, viewType: 'header' });
  for (let i = 1; i <= 7; i++) photos.push({ id: s + '-' + i, viewType: 'default' });
}
grid.items = photos;

grid.addEventListener('createview', (e) => {
  const cell = new TextView();
  cell.layout = { width: 'matchParent', height: e.viewType === 'header' ? 40 : 120 };
  e.view = cell;
});
grid.addEventListener('bindview', (e) => {
  if (e.view instanceof TextView) e.view.text = String(e.id);
});
```

**Effect**: After it is put in an activity, each group's header fills a whole line, and below it each line has three cells, each a third of the width and 120 dp high; the 7th cell is alone on a line, and the next group's header starts at the beginning of a new line.

- Write `'matchParent'` for a cell's width and it is the width of the cells it spans. A line's height is the height of the tallest cell in that line.
- [`spanSizes`](../api/grid-layout-manager/spansizes.md) gives, by kind, how many cells an item spans; kinds that aren't written span 1 cell. One larger than `spanCount` is laid out as filling a whole line.
- When you change `spanCount` or `spanSizes` while the list is attached, the list lays out again with the new values right away.
- In a horizontal grid (`orientation: 'horizontal'`), `spanCount` is how many cells there are in a column.

## Staggered grid

For cells of different heights laid out column by column going down, use [`StaggeredGridLayoutManager`](../api/staggered-grid-layout-manager.md): each item goes in the shortest column at that moment.

```js
const feed = new RecyclerView();
feed.layoutManager = new StaggeredGridLayoutManager({ spanCount: 2, fullSpanViewTypes: ['banner'] });

/** @type {{ id: string, viewType: string }[]} */
const posts = [{ id: 'banner', viewType: 'banner' }];
for (let i = 1; i <= 40; i++) posts.push({ id: 'post' + i, viewType: i % 3 === 0 ? 'tall' : 'short' });
feed.items = posts;

feed.addEventListener('createview', (e) => {
  const cell = new TextView();
  const height = e.viewType === 'banner' ? 120 : e.viewType === 'tall' ? 240 : 160;
  cell.layout = { width: 'matchParent', height };
  e.view = cell;
});
feed.addEventListener('bindview', (e) => {
  if (e.view instanceof TextView) e.view.text = String(e.id);
});
```

**Effect**: After it is put in an activity, the `banner` at the top spans both columns; below it there are two columns, left and right, with cells 240 dp and 160 dp high alternating going down.

- The kinds listed in [`fullSpanViewTypes`](../api/staggered-grid-layout-manager/fullspanviewtypes.md) span all columns.
- When a row's height changes as it is filled in (for example by the ratio of an image), call [`invalidateSpanAssignments()`](../api/staggered-grid-layout-manager/invalidatespanassignments.md) afterward to make it assign columns again.
- The layout manager of a staggered grid isn't a `LinearLayoutManager`; to see which items are visible, one per column, read the [`firstVisibleItemPositions`](../api/staggered-grid-layout-manager/firstvisibleitempositions.md) group.

## Page horizontally

For a list laid out horizontally where each cell is as wide as the list, write `'page'` for [`snap`](../api/recycler-view/snap.md) and it flips one page at a time:

```js
const pager = new RecyclerView();
pager.layout = { width: 'matchParent', height: 200 };
pager.layoutManager = new LinearLayoutManager({ orientation: 'horizontal' });
pager.snap = 'page';
pager.items = ['Page 1', 'Page 2', 'Page 3'];

pager.addEventListener('createview', (e) => {
  const cell = new TextView();
  cell.layout = { width: 'matchParent', height: 'matchParent' };
  e.view = cell;
});
pager.addEventListener('bindview', (e) => {
  if (e.view instanceof TextView) e.view.text = String(e.id);
});
pager.addEventListener('scrollstatechange', () => {
  if (pager.scrollState === 'idle') console.log('Now on page', pager.snapPosition);
});
```

**Effect**: After it is put in an activity, fling a finger to the left and it flips to the next page and stops aligned. If you scroll less than half a page and stop, it springs back to this page; if you scroll more than half a page, it stops on the next page. Each time it stops, the console prints which page it is on now (counting from 0).

- To know which page you are on, read [`snapPosition`](../api/recycler-view/snapposition.md) when `scrollState` becomes `'idle'`.
- Write `'center'` for `snap`, and when it stops, the item closest to the center line faces the center line of the list.
- To jump to a page, use `smoothScrollToPosition()`.

## Change the add and remove animations

The animations when items are added, removed, or moved are done by [`itemAnimator`](../api/recycler-view/itemanimator.md), which by default is a [`DefaultItemAnimator`](../api/default-item-animator.md): a newly added item fades in, and the other items move to their new positions. To change its durations, in milliseconds:

```js
const animator = new DefaultItemAnimator();
animator.addDuration = 300;
animator.moveDuration = 400;
list.itemAnimator = animator;
```

**Effect**: After that, a newly added item fades in over 300 milliseconds, and an item that changes position moves over 400 milliseconds.

- Default durations: 120 milliseconds to add, 120 to remove, 250 to move, 250 for a content change.
- For no animation, write `list.itemAnimator = null`.
- When the same id changes kind, if [`supportsChangeAnimations`](../api/default-item-animator/supportschangeanimations.md) is `true` (the default), the old row and the new row cross-fade; if it is `false`, the old row disappears directly and the new row fades in like a newly added item.

## Inside a scrolling page

When the page has a large block of other content on top and the list below it, it is best to make that block of content an item of the list too (a `viewType` of its own), so the whole page has just one scrolling thing, the list.

You can also put the list inside a [`ScrollView`](../api/scroll-view.md); in that case give it a fixed height:

```js
const header = new TextView();
header.text = 'About the shop';
header.layout = { width: 'matchParent', height: 300 };

list.layout = { width: 'matchParent', height: 400 };

const column = new LinearLayout();
column.orientation = 'vertical';
column.addView(header);
column.addView(list);

const page = new ScrollView();
page.contentView = column;
```

**Effect**: After `page` is put in an activity, on top is the 300 dp high introduction and below it is the 400 dp high list. Scrolling with a finger on the list scrolls the list; on the introduction it scrolls the whole page.

Tried on a Pixel 6 (Android 17): placed this way, with 100 items of 48 dp per row, the list created 9 rows. When the list's height is written as `'wrapContent'`, it doesn't grow to the height of all 100 items; it takes only the part of the `ScrollView`'s visible area left after the introduction (624 dp on this phone) and scrolls on its own inside it.

## A horizontal list inside a list

To put a horizontally scrolling list in one row (for example a row of recommended products), the row is a `RecyclerView`:

```js
const feed = new RecyclerView();
feed.layoutManager = new LinearLayoutManager();
feed.items = [{ id: 'picks', viewType: 'carousel' }, 'a', 'b', 'c'];

feed.addEventListener('createview', (e) => {
  if (e.viewType === 'carousel') {
    const row = new RecyclerView();
    row.layout = { width: 'matchParent', height: 120 };
    row.layoutManager = new LinearLayoutManager({ orientation: 'horizontal' });
    row.addEventListener('createview', (ev) => {
      const card = new TextView();
      card.layout = { width: 100, height: 'matchParent' };
      ev.view = card;
    });
    row.addEventListener('bindview', (ev) => {
      if (ev.view instanceof TextView) ev.view.text = String(ev.id);
    });
    e.view = row;
    return;
  }
  const cell = new TextView();
  cell.layout = { width: 'matchParent', height: 56 };
  e.view = cell;
});

feed.addEventListener('bindview', (e) => {
  if (e.view instanceof RecyclerView) {
    e.view.items = ['Pick 1', 'Pick 2', 'Pick 3', 'Pick 4', 'Pick 5', 'Pick 6'];
  } else if (e.view instanceof TextView) {
    e.view.text = String(e.id);
  }
});
```

**Effect**: After it is put in an activity, the top row is a row of cards 100 dp wide. Swiping left and right on this row moves this row; swiping up and down moves the whole list. Tried with a finger on a Pixel 6 (Android 17): the two don't fight each other.

Each horizontal list needs a layout manager of its own: one layout manager can be given to only one list at a time.

## See also

- [`RecyclerView`](../api/recycler-view.md): all properties, methods, and events
- [`LinearLayoutManager`](../api/linear-layout-manager.md), [`GridLayoutManager`](../api/grid-layout-manager.md), [`StaggeredGridLayoutManager`](../api/staggered-grid-layout-manager.md): the three layout managers
- [`DefaultItemAnimator`](../api/default-item-animator.md): the add and remove animations
- [Drag to reorder and swipe to dismiss](list-drag-and-swipe.md)
- [Making a scrollable activity](scrolling.md): use `ScrollView` when there isn't much content and no reuse is needed
