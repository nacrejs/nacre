---
type: reference
native: androidx.recyclerview.widget.RecyclerView
---

# `RecyclerView`

**`RecyclerView`** is the AndroidX recycling list and grid container. It delegates item layout to a [`RecyclerLayoutManager`](recycler-layout-manager.md) ([`LinearLayoutManager`](linear-layout-manager.md), [`GridLayoutManager`](grid-layout-manager.md), or [`StaggeredGridLayoutManager`](staggered-grid-layout-manager.md)) and delegates view creation and binding to a [`RecyclerAdapter`](recycler-adapter.md).

It also supports [`RecyclerItemAnimator`](recycler-item-animator.md) change animations, [`RecyclerItemDecoration`](recycler-item-decoration.md) / [`DividerItemDecoration`](divider-item-decoration.md) offsets and dividers, [`SnapHelper`](snap-helper.md) snapping, and [`ItemTouchHelper`](item-touch-helper.md) drag-and-swipe gestures.

**Inheritance**: [`EventTarget`](event-target.md) → [`View`](view.md) → [`ViewGroup`](view-group.md) → `RecyclerView`

See [Building a list](../guides/lists.md) for list usage and [Drag-to-reorder and swipe-to-dismiss](../guides/list-drag-and-swipe.md) for item touch interactions.

## Constructor

```js
new RecyclerView(activity)
```

- `activity`: [`Activity`](activity.md). Required; omitting it or passing another value throws a `TypeError`.

## Static properties

| Property | Value | Description |
| --- | --- | --- |
| `NO_POSITION` <small>read-only</small> | `-1` | Returned when a child view has no valid adapter position |

## Instance properties

Also inherits all properties from [`ViewGroup`](view-group.md) and [`View`](view.md), such as `touchIntercept`, `overScrollMode`, and `isNestedScrollingEnabled`.

| Property | Description |
| --- | --- |
| `adapter` | Attached [`RecyclerAdapter`](recycler-adapter.md), or `null` |
| `layoutManager` | Attached [`RecyclerLayoutManager`](recycler-layout-manager.md) subclass instance, or `null` |
| `hasFixedSize` | Hint that adapter changes do not affect the `RecyclerView`'s own bounds |
| `scrollState` <small>read-only</small> | Current scroll state: `'idle'`, `'dragging'`, or `'settling'` |
| `itemAnimator` | Attached [`RecyclerItemAnimator`](recycler-item-animator.md) (such as [`DefaultItemAnimator`](default-item-animator.md)), or `null` |
| `isAnimating` <small>read-only</small> | Whether item animations are currently running |
| `itemDecorationCount` <small>read-only</small> | Number of attached [`RecyclerItemDecoration`](recycler-item-decoration.md) instances |

## Instance methods

Also inherits all methods from [`ViewGroup`](view-group.md) and [`View`](view.md).

Caching and scrolling:

| Method | Description |
| --- | --- |
| `setItemViewCacheSize(size)` | Sets the number of offscreen views to keep before recycling |
| `scrollToPosition(position)` | Jumps to `position` on the next layout pass |
| `smoothScrollToPosition(position)` | Smoothly scrolls to `position` |
| `smoothScrollBy(dx, dy)` | Smoothly scrolls by `(dx, dy)` in `px` |
| `stopScroll()` | Immediately stops any active fling or smooth scroll |
| `computeHorizontalScrollOffset()` | Returns the horizontal scroll offset (`px`) |
| `computeVerticalScrollOffset()` | Returns the vertical scroll offset (`px`) |
| `computeHorizontalScrollRange()` | Returns the total horizontal scroll range (`px`) |
| `computeVerticalScrollRange()` | Returns the total vertical scroll range (`px`) |
| `computeHorizontalScrollExtent()` | Returns the visible horizontal scroll extent (`px`) |
| `computeVerticalScrollExtent()` | Returns the visible vertical scroll extent (`px`) |

Decorations and position lookup:

| Method | Description |
| --- | --- |
| `addItemDecoration(decoration, index?)` | Adds a [`RecyclerItemDecoration`](recycler-item-decoration.md), optionally at `index` (negative throws `RangeError`) |
| `removeItemDecoration(decoration)` | Removes the given [`RecyclerItemDecoration`](recycler-item-decoration.md) |
| `removeItemDecorationAt(index)` | Removes the decoration at `index` |
| `getItemDecorationAt(index)` | Returns the [`RecyclerItemDecoration`](recycler-item-decoration.md) at `index`; out-of-range throws `RangeError` |
| `invalidateItemDecorations()` | Invalidates and redraws all item decorations |
| `getChildAdapterPosition(view)` | Returns the adapter position for `view`, or `RecyclerView.NO_POSITION` (`-1`) |
| `findViewByAdapterPosition(position)` | Returns the currently bound child [`View`](view.md) at `position`, or `null` if not laid out |

## Events

Inherits all events from [`ViewGroup`](view-group.md#events) and [`View`](view.md#events), and adds:

| Event | Event class | When dispatched |
| --- | --- | --- |
| `scroll` | [`ScrollEvent`](scroll-event.md) | Dispatched **synchronously** while scrolling, carrying `scrollX`, `scrollY`, `oldScrollX`, `oldScrollY` (`px`) |
| `scrollstatechange` | [`ScrollStateEvent`](scroll-state-event.md) | Dispatched **synchronously** when `scrollState` changes between `'idle'`, `'dragging'`, and `'settling'` |

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const rv = new RecyclerView(activity);
  rv.hasFixedSize = true;
  rv.layoutManager = new LinearLayoutManager(activity, 'vertical', false);
  rv.adapter = new RecyclerAdapter({
    itemCount: 50,
    onCreateView() {
      const row = new TextView(activity);
      row.setPadding(32, 24, 32, 24);
      return row;
    },
    onBindView(view, position) {
      if (view instanceof TextView) view.text = 'Row #' + position;
    },
  });

  activity.setContentView(rv);
});
```

## Corresponding Android API

`androidx.recyclerview.widget.RecyclerView`.

## See also

- [`RecyclerAdapter`](recycler-adapter.md)
- [`RecyclerLayoutManager`](recycler-layout-manager.md)
- [`LinearLayoutManager`](linear-layout-manager.md)
- [`GridLayoutManager`](grid-layout-manager.md)
- [`StaggeredGridLayoutManager`](staggered-grid-layout-manager.md)
- [`ScrollStateEvent`](scroll-state-event.md)
- [Building a list](../guides/lists.md)
