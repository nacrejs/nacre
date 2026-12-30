---
type: reference
native: androidx.recyclerview.widget.RecyclerView.Adapter
---

# `RecyclerAdapter`

**`RecyclerAdapter`** supplies item counts, optional item view types, and synchronous view creation, binding, and recycling callbacks to a [`RecyclerView`](recycler-view.md).

Assign it to `recyclerView.adapter`. When data changes, update `itemCount` and call the appropriate `notify*()` method; call `dispose()` when the adapter is no longer needed.

## Constructor

```js
new RecyclerAdapter(options)
```

`options` must be an object (otherwise throws `TypeError`) with the following properties:

| Option | Type | Description |
| --- | --- | --- |
| `itemCount` | `number` | Optional initial item count, default `0` |
| `hasStableIds` | `boolean` | Optional stable ID toggle (configure before attaching to `RecyclerView`), default `false` |
| `onCreateView` | `(viewType: number) => View` | **Required** callback returning a new [`View`](view.md) for `viewType` (throws `TypeError` if not a function) |
| `onBindView` | `(view: View, position: number) => void` | **Required** callback binding data at `position` onto `view` (throws `TypeError` if not a function) |
| `onViewRecycled` | `(view: View) => void \| null` | Optional callback invoked when a view is recycled |
| `onGetItemViewType` | `(position: number) => number \| null` | Optional callback returning an integer view type for `position` |
| `onGetItemId` | `(position: number) => number \| null` | Optional callback returning a stable integer ID for `position` |

## Instance properties

| Property | Description |
| --- | --- |
| `itemCount` | Total number of items; update this before calling `notifyItemInserted` / `notifyItemRemoved` / etc. |
| `hasStableIds` | Whether this adapter uses stable item IDs |

## Instance methods

| Method | Description |
| --- | --- |
| `getItemId(position)` | Returns the stable ID for `position` (`-1` if `onGetItemId` is unset) |
| `notifyDataSetChanged()` | Notifies the list that the entire data set changed |
| `notifyItemChanged(position)` | Notifies that the item at `position` changed |
| `notifyItemInserted(position)` | Notifies that an item was inserted at `position` |
| `notifyItemRemoved(position)` | Notifies that the item at `position` was removed |
| `notifyItemMoved(fromPosition, toPosition)` | Notifies that an item moved from `fromPosition` to `toPosition` |
| `notifyItemRangeChanged(positionStart, itemCount)` | Notifies that `itemCount` items starting at `positionStart` changed |
| `notifyItemRangeInserted(positionStart, itemCount)` | Notifies that `itemCount` items were inserted starting at `positionStart` |
| `notifyItemRangeRemoved(positionStart, itemCount)` | Notifies that `itemCount` items were removed starting at `positionStart` |
| `dispose()` | Releases native adapter references and view caches, resetting `itemCount` to `0` |

## Examples

```js
const adapter = new RecyclerAdapter({
  itemCount: 30,
  onGetItemViewType(pos) {
    return pos % 2;
  },
  onCreateView(viewType) {
    const row = new TextView(activity);
    row.setPadding(24, 24, 24, 24);
    row.minimumHeight = viewType === 0 ? 120 : 160;
    return row;
  },
  onBindView(view, position) {
    if (view instanceof TextView) {
      view.text = 'Row #' + position;
    }
  },
});
recyclerView.adapter = adapter;
```

## Corresponding Android API

`androidx.recyclerview.widget.RecyclerView.Adapter`.

## See also

- [`RecyclerView`](recycler-view.md)
- [`LinearLayoutManager`](linear-layout-manager.md)
- [Building a list](../guides/lists.md)
