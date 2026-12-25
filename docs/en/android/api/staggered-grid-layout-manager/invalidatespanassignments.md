---
type: reference
native: "androidx.recyclerview.widget.StaggeredGridLayoutManager#invalidateSpanAssignments"
---

# `StaggeredGridLayoutManager`: `invalidateSpanAssignments()` method

The **`invalidateSpanAssignments()`** method makes the staggered grid forget which column each item was last assigned to, and reassign them at the next layout.

## Syntax

```
lm.invalidateSpanAssignments()
```

### Parameters

None.

### Return value

None (`undefined`).

### Exceptions

**`DOMException`**

Named `InvalidStateError`: this staggered grid isn't used by a list that is in an activity. The error text:

```
Failed to execute 'invalidateSpanAssignments' on 'StaggeredGridLayoutManager': it is not used by an attached RecyclerView
```

## Description

The staggered grid remembers which column each item was last assigned to, and when you scroll away and back, it puts the item back in the same column. After item sizes change, call this to make the staggered grid reassign by the new sizes.

## Examples

```js
const lm = new StaggeredGridLayoutManager({ spanCount: 2 });
try {
  lm.invalidateSpanAssignments();
} catch (err) {
  console.log(err instanceof DOMException, err.name);
}
```

**Result**: The console prints `true InvalidStateError`: `lm` isn't yet used by a list that is in an activity.

```js
const lm = new StaggeredGridLayoutManager({ spanCount: 2 });
const list = new RecyclerView();
list.layoutManager = lm;
list.items = ['a', 'b', 'c', 'd'];

/**
 * The content of some items changed, and the row heights change with it
 * @param {string[]} ids
 */
function sizesChanged(ids) {
  list.rebindItems(ids);
  if (list.activity !== null) lm.invalidateSpanAssignments();
}
sizesChanged(['b']);
```

**Effect**: `b` is dispatched `bindview` again on its existing row; when `list` is in an activity, at the next layout each item is reassigned to a column by the new sizes.

## Corresponding Android API

`StaggeredGridLayoutManager.invalidateSpanAssignments()`.

## See also

- [`gapStrategy`](gapstrategy.md): what to do when gaps appear between columns
