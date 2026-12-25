---
type: reference
native: androidx.recyclerview.widget.GridLayoutManager
status: partial
---

# `GridLayoutManager`

**`GridLayoutManager`** represents one way of arranging a list: it lays out the items of a [`RecyclerView`](recycler-view.md) as a grid, with [`spanCount`](grid-layout-manager/spancount.md) cells per row, and a row is as tall as the tallest cell in it. When laid out horizontally, each column holds `spanCount` cells.

Each item takes one cell by default. How many cells a kind of item takes (for example, a group header taking a whole row) is written on [`spanSizes`](grid-layout-manager/spansizes.md) by its `viewType`.

It is a subclass of [`LinearLayoutManager`](linear-layout-manager.md): the orientation, reverse layout, and which items are visible are all inherited and used the same way. It is not a view, and the settings can be read and written at any time; when the list using it is in an activity, a change makes it lay out again immediately. A grid can be used by only one list at a time. It dispatches no events.

**Inheritance**: [`LinearLayoutManager`](linear-layout-manager.md) → `GridLayoutManager`

For how to make a grid and have a header fill a whole row, see the guide [Making a list](../guides/lists.md).

## Constructor

[`GridLayoutManager()`](grid-layout-manager/constructor.md)

Creates a grid; `spanCount` is required.

## Instance properties

Its own:

| Property | Description |
| --- | --- |
| [`spanCount`](grid-layout-manager/spancount.md) | How many cells per row |
| [`spanSizes`](grid-layout-manager/spansizes.md) | How many cells each kind of item takes |

Settings inherited from [`LinearLayoutManager`](linear-layout-manager.md):

| Property | Description |
| --- | --- |
| [`orientation`](linear-layout-manager/orientation.md) | Lay out vertically or horizontally |
| [`reverseLayout`](linear-layout-manager/reverselayout.md) | Lay out from the end backward |
| [`stackFromEnd`](linear-layout-manager/stackfromend.md) | When the content is shorter than one screen, place it against the end. Cannot be `true` on `GridLayoutManager` (passing `true` to constructor throws `TypeError`; assigning `true` logs a warning and keeps `false`) |
| [`initialPrefetchItemCount`](linear-layout-manager/initialprefetchitemcount.md) | How many items to prepare ahead when nested inside another list |
| [`recycleChildrenOnDetach`](linear-layout-manager/recyclechildrenondetach.md) | Recycle the rows when the list is removed from the activity |
| [`smoothScrollbarEnabled`](linear-layout-manager/smoothscrollbarenabled.md) | Estimate the scrollbar from the size of the visible rows |

Layout values inherited from [`LinearLayoutManager`](linear-layout-manager.md):

| Property | Description |
| --- | --- |
| [`firstVisibleItemPosition`](linear-layout-manager/firstvisibleitemposition.md) <small>read-only</small> | The first item that is partly visible |
| [`lastVisibleItemPosition`](linear-layout-manager/lastvisibleitemposition.md) <small>read-only</small> | The last item that is partly visible |
| [`firstCompletelyVisibleItemPosition`](linear-layout-manager/firstcompletelyvisibleitemposition.md) <small>read-only</small> | The first item that is fully visible |
| [`lastCompletelyVisibleItemPosition`](linear-layout-manager/lastcompletelyvisibleitemposition.md) <small>read-only</small> | The last item that is fully visible |

## Examples

### A three-column grid with group headers

Starting from a blank app, show several groups of products, each with a header filling a whole row and the items below it three to a row.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;

  /** @type {{ id: string, viewType: string }[]} */
  const items = [];
  for (let s = 1; s <= 5; s++) {
    items.push({ id: 'h' + s, viewType: 'header' });
    for (let i = 1; i <= 6; i++) items.push({ id: 'g' + s + '-' + i, viewType: 'default' });
  }

  const list = new RecyclerView();
  list.layoutManager = new GridLayoutManager({ spanCount: 3, spanSizes: { header: 3 } });
  list.items = items;
  list.addEventListener('createview', (ev) => {
    const cell = new TextView();
    cell.gravity = ['centerHorizontal', 'centerVertical'];
    cell.layout = { width: 'matchParent', height: ev.viewType === 'header' ? 40 : 96 };
    if (ev.viewType === 'header') cell.textColor = '#888888';
    ev.view = cell;
  });
  list.addEventListener('bindview', (ev) => {
    if (ev.view instanceof TextView) ev.view.text = String(ev.id);
  });

  activity.contentView = list;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    list.paddingTop = insets.systemBars.top;
  });
});
```

**Effect**

- Each group's header fills a whole row, 40 dp tall, with gray centered text.
- Below the header, items are three to a row, each cell a third of the list's width and 96 dp tall. A group of 6 items makes two rows, and the next group's header starts at the beginning of a new row.

### Changing the cells per row while attached

```js
const grid = new GridLayoutManager({ spanCount: 3 });
const list = new RecyclerView();
list.layoutManager = grid;
grid.spanCount = 2;
console.log(grid.spanCount, grid instanceof LinearLayoutManager);
```

**Result**: The console prints `2 true`. When `list` is in an activity, after the change it immediately becomes two cells per row, each cell half the list's width.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `new GridLayoutManager(context, 3)` | `new GridLayoutManager({ spanCount: 3 })` |
| `new GridLayoutManager(context, 3, RecyclerView.HORIZONTAL, false)` | `new GridLayoutManager({ spanCount: 3, orientation: 'horizontal' })` |
| `glm.setSpanCount(2)` / `getSpanCount()` | `glm.spanCount = 2` / `glm.spanCount` |
| `glm.setSpanSizeLookup(lookup)`, with `getSpanSize(position)` answering by position | `glm.spanSizes = { header: 3 }`, given by `viewType` |

No `Context` is passed. There is no `SpanSizeLookup`: for an item that takes a different number of cells from the others, give it a `viewType` of its own.

## See also

- [`RecyclerView`](recycler-view.md): the list that uses a layout manager
- [`LinearLayoutManager`](linear-layout-manager.md): the parent class, arranging in a column or a row
- [`StaggeredGridLayoutManager`](staggered-grid-layout-manager.md): arranging as a staggered grid when the cells differ in height
- [Making a list](../guides/lists.md)
