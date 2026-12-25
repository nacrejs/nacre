---
type: reference
native: androidx.recyclerview.widget.LinearLayoutManager
status: partial
---

# `LinearLayoutManager`

**`LinearLayoutManager`** represents one way of arranging a list: it lays out the items of a [`RecyclerView`](recycler-view.md) one after another in a column or a row. Write it to the list's [`layoutManager`](recycler-view/layoutmanager.md) and the list arranges itself by it.

It is not a view, and has no free versus attached distinction. Its properties come in two kinds:

- **Settings**: `orientation`, `reverseLayout`, and so on are plain JS state that can be read and written at any time, and what you read back is what you wrote. When the list using it is in an activity, a change takes effect immediately and the list is laid out again with the new setting.
- **Which items are visible**: the read-only layout values such as `firstVisibleItemPosition`. They are `null` when it isn't used by a list, or when the list using it isn't in an activity.

A layout manager can be used by only one list at a time; see [`layoutManager`](recycler-view/layoutmanager.md). It dispatches no events.

**Inheritance**: no parent class. [`GridLayoutManager`](grid-layout-manager.md) inherits from it.

For how to use it to make vertical and horizontal lists, see the guide [Making a list](../guides/lists.md).

## Constructor

[`LinearLayoutManager()`](linear-layout-manager/constructor.md)

Creates a layout manager; you can give the settings in an options object. When none are given, it is a vertical column.

## Instance properties

Settings:

| Property | Description |
| --- | --- |
| [`orientation`](linear-layout-manager/orientation.md) | A column or a row |
| [`reverseLayout`](linear-layout-manager/reverselayout.md) | Lay out from the end backward |
| [`stackFromEnd`](linear-layout-manager/stackfromend.md) | When the content is shorter than one screen, place it against the end |
| [`initialPrefetchItemCount`](linear-layout-manager/initialprefetchitemcount.md) | How many items to prepare ahead when nested inside another list |
| [`recycleChildrenOnDetach`](linear-layout-manager/recyclechildrenondetach.md) | Recycle the rows when the list is removed from the activity |
| [`smoothScrollbarEnabled`](linear-layout-manager/smoothscrollbarenabled.md) | Estimate the scrollbar from the size of the visible rows |

Which items are visible (layout values):

| Property | Description |
| --- | --- |
| [`firstVisibleItemPosition`](linear-layout-manager/firstvisibleitemposition.md) <small>read-only</small> | The first item that is partly visible |
| [`lastVisibleItemPosition`](linear-layout-manager/lastvisibleitemposition.md) <small>read-only</small> | The last item that is partly visible |
| [`firstCompletelyVisibleItemPosition`](linear-layout-manager/firstcompletelyvisibleitemposition.md) <small>read-only</small> | The first item that is fully visible |
| [`lastCompletelyVisibleItemPosition`](linear-layout-manager/lastcompletelyvisibleitemposition.md) <small>read-only</small> | The last item that is fully visible |

## Examples

### A horizontal row

Starting from a blank app, put a row of horizontally scrolling tags at the top of the activity.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const tags = ['Featured', 'Electronics', 'Appliances', 'Apparel', 'Beauty', 'Food', 'Books', 'Sports', 'Baby', 'Home'];

  const list = new RecyclerView();
  list.layoutManager = new LinearLayoutManager({ orientation: 'horizontal' });
  list.items = tags;
  list.layout = { width: 'matchParent', height: 48 };
  list.addEventListener('createview', (ev) => {
    const cell = new TextView();
    cell.textSize = 15;
    cell.paddingStart = 16;
    cell.paddingEnd = 16;
    cell.gravity = ['centerVertical'];
    cell.layout = { width: 'wrapContent', height: 'matchParent' };
    ev.view = cell;
  });
  list.addEventListener('bindview', (ev) => {
    if (ev.view instanceof TextView) ev.view.text = String(ev.id);
  });

  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.addView(list);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top;
  });
});
```

**Effect**: Below the status bar is a row of tags 48 dp tall, each tag as wide as its text. Swiping left and right with a finger scrolls the row horizontally.

### Reading which items are visible

```js
const lm = new LinearLayoutManager();
console.log(lm.firstVisibleItemPosition);

const list = new RecyclerView();
list.layoutManager = lm;
list.addEventListener('scroll', () => {
  console.log(lm.firstVisibleItemPosition, lm.lastVisibleItemPosition);
});
```

**Effect**: The console first prints `null`: `lm` isn't yet used by a list that is in an activity. After `list` is put in an activity and has items, each scroll prints the indexes of the first and last visible items.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `new LinearLayoutManager(context)` | `new LinearLayoutManager()` |
| `new LinearLayoutManager(context, RecyclerView.HORIZONTAL, true)` | `new LinearLayoutManager({ orientation: 'horizontal', reverseLayout: true })` |
| `lm.setOrientation(RecyclerView.VERTICAL)` / `getOrientation()` | `lm.orientation = 'vertical'` / `lm.orientation` |
| `lm.setReverseLayout(true)` | `lm.reverseLayout = true` |
| `lm.setStackFromEnd(true)` | `lm.stackFromEnd = true` |
| `lm.findFirstVisibleItemPosition()` | `lm.firstVisibleItemPosition` |
| The return value `RecyclerView.NO_POSITION` (-1) | `null` |
| `lm.scrollToPositionWithOffset(position, offset)` | The list's `scrollToPosition(position, { offset })` |

No `Context` is passed. A Java setter and getter are combined into one property, and the `find…()` methods become read-only properties.

## See also

- [`RecyclerView`](recycler-view.md): the list that uses a layout manager
- [`layoutManager`](recycler-view/layoutmanager.md): hand a layout manager to a list
- [`GridLayoutManager`](grid-layout-manager.md): arrange as a grid
- [`StaggeredGridLayoutManager`](staggered-grid-layout-manager.md): arrange as a staggered grid
- [Making a list](../guides/lists.md)
