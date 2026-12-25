---
type: reference
native: androidx.recyclerview.widget.StaggeredGridLayoutManager
status: partial
---

# `StaggeredGridLayoutManager`

**`StaggeredGridLayoutManager`** represents one way of arranging a list: it divides the items of a [`RecyclerView`](recycler-view.md) into [`spanCount`](staggered-grid-layout-manager/spancount.md) columns, and puts each item in whichever column is shortest at that moment. When the cells differ in height, each column lays out downward on its own, without aligning by row, and the result is called a staggered grid. When laid out horizontally, it is divided into rows, and each row lays out to the right on its own.

For a kind of item that should span all the columns (such as a group header), write its `viewType` in [`fullSpanViewTypes`](staggered-grid-layout-manager/fullspanviewtypes.md).

It is not a view. The settings are plain JS state that can be read and written at any time, and what you read back is what you wrote; when the list using it is in an activity, a change makes it lay out again immediately. Which items are visible in each column are read-only layout values, and are `null` when it isn't used by a list that is in an activity. A staggered grid can be used by only one list at a time; see [`layoutManager`](recycler-view/layoutmanager.md). It dispatches no events.

**Inheritance**: no parent class. It is not a subclass of [`LinearLayoutManager`](linear-layout-manager.md).

For how to make a staggered grid, see the guide [Making a list](../guides/lists.md).

## Constructor

[`StaggeredGridLayoutManager()`](staggered-grid-layout-manager/constructor.md)

Creates a staggered grid; `spanCount` is required.

## Instance properties

Settings:

| Property | Description |
| --- | --- |
| [`spanCount`](staggered-grid-layout-manager/spancount.md) | How many columns |
| [`orientation`](staggered-grid-layout-manager/orientation.md) | Lay out vertically or horizontally |
| [`reverseLayout`](staggered-grid-layout-manager/reverselayout.md) | Lay out from the end backward |
| [`gapStrategy`](staggered-grid-layout-manager/gapstrategy.md) | What to do when cell sizes change and gaps appear between the columns |
| [`fullSpanViewTypes`](staggered-grid-layout-manager/fullspanviewtypes.md) | Which kinds of items span all the columns |

Which items are visible in each column (layout values):

| Property | Description |
| --- | --- |
| [`firstVisibleItemPositions`](staggered-grid-layout-manager/firstvisibleitempositions.md) <small>read-only</small> | In each column, the first item that is partly visible |
| [`lastVisibleItemPositions`](staggered-grid-layout-manager/lastvisibleitempositions.md) <small>read-only</small> | In each column, the last item that is partly visible |
| [`firstCompletelyVisibleItemPositions`](staggered-grid-layout-manager/firstcompletelyvisibleitempositions.md) <small>read-only</small> | In each column, the first item that is fully visible |
| [`lastCompletelyVisibleItemPositions`](staggered-grid-layout-manager/lastcompletelyvisibleitempositions.md) <small>read-only</small> | In each column, the last item that is fully visible |

## Instance methods

| Method | Description |
| --- | --- |
| [`invalidateSpanAssignments()`](staggered-grid-layout-manager/invalidatespanassignments.md) | Reassign which column each item is in |

## Examples

### A two-column staggered grid

Starting from a blank app, show two columns of cards of different heights, with a title at the top spanning both columns.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;

  /** @type {Map<string, number>} */
  const heights = new Map();
  for (let i = 1; i <= 40; i++) heights.set('c' + i, 120 + (i % 4) * 40);

  const list = new RecyclerView();
  list.layoutManager = new StaggeredGridLayoutManager({ spanCount: 2, fullSpanViewTypes: ['header'] });
  list.items = [{ id: 'title', viewType: 'header' }, ...heights.keys()];
  list.addEventListener('createview', (ev) => {
    const cell = new TextView();
    cell.gravity = ['centerHorizontal', 'centerVertical'];
    cell.layout = { width: 'matchParent', height: 48 };
    ev.view = cell;
  });
  list.addEventListener('bindview', (ev) => {
    if (!(ev.view instanceof TextView)) return;
    ev.view.text = String(ev.id);
    const height = heights.get(String(ev.id));
    if (height !== undefined) ev.view.layout.height = height;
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

- The `title` at the top spans both columns and is 48 dp tall.
- Below it are two columns, each half the list's width. The cards come in four heights, 120, 160, 200, and 240 dp, and each one is put in whichever column is shorter at that moment, so the two columns lay out downward on their own.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `new StaggeredGridLayoutManager(2, StaggeredGridLayoutManager.VERTICAL)` | `new StaggeredGridLayoutManager({ spanCount: 2 })` |
| `lm.setSpanCount(3)` | `lm.spanCount = 3` |
| `lm.setGapStrategy(GAP_HANDLING_NONE)` | `lm.gapStrategy = 'none'` |
| The row's `StaggeredGridLayoutManager.LayoutParams.setFullSpan(true)` | `lm.fullSpanViewTypes = ['header']`, given by `viewType` |
| `lm.findFirstVisibleItemPositions(null)` | `lm.firstVisibleItemPositions` |
| `RecyclerView.NO_POSITION` (-1) in the array | `null` |
| `lm.invalidateSpanAssignments()` | `lm.invalidateSpanAssignments()` |

You don't set spanning on the row's `LayoutParams`: it is written on the layout manager's `fullSpanViewTypes`, given by kind of item.

## See also

- [`RecyclerView`](recycler-view.md): the list that uses a layout manager
- [`GridLayoutManager`](grid-layout-manager.md): a grid aligned by row
- [Making a list](../guides/lists.md)
