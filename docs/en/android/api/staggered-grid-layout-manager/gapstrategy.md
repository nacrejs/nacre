---
type: reference
native: "androidx.recyclerview.widget.StaggeredGridLayoutManager#setGapStrategy"
---

# `StaggeredGridLayoutManager`: `gapStrategy` property

The **`gapStrategy`** property says how the staggered grid handles gaps that appear between columns when item sizes change.

## Value

One of these strings:

| Value | Effect |
| --- | --- |
| `'moveItemsBetweenSpans'` | Moves items between columns to fill the gaps |
| `'none'` | Doesn't handle it, and the gaps stay |

- Readable: yes.
- Writable: yes. It can be written at any time, and what you read back is the value you wrote.
- Default: `'moveItemsBetweenSpans'`.
- When the list using it is in an activity, a change takes effect immediately.

### Invalid values

Writing a name that isn't in the table: no exception is thrown, the console prints a warning, and `gapStrategy` keeps its previous value:

```
[Nacre] gapStrategy has no value "bad"; expected one of: none / moveItemsBetweenSpans, ignored
```

## Examples

```js
const lm = new StaggeredGridLayoutManager({ spanCount: 2 });
lm.gapStrategy = 'none';
console.log(lm.gapStrategy);
```

**Result**: The console prints `none`.

## Corresponding Android API

`StaggeredGridLayoutManager.setGapStrategy(int)` and `getGapStrategy()`. `GAP_HANDLING_MOVE_ITEMS_BETWEEN_SPANS` is written as `'moveItemsBetweenSpans'`, and `GAP_HANDLING_NONE` as `'none'`.

## See also

- [`invalidateSpanAssignments()`](invalidatespanassignments.md): reassign which column each item is in
- [Enums](../enums.md)
