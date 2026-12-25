---
type: reference
native: "androidx.recyclerview.widget.LinearLayoutManager#setRecycleChildrenOnDetach"
---

# `LinearLayoutManager`: `recycleChildrenOnDetach` property

The **`recycleChildrenOnDetach`** property says whether, when the list is removed from the activity, all the rows on screen are returned to the reuse pool.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written at any time, and what you read back is the value you wrote. The value is converted by truthiness when written.
- Default: `false`.
- `false`: the rows stay as they are when the list is removed.
- `true`: when the list is removed, the system returns the rows to the reuse pool. Rows the pool can't hold are dropped and become free views again.

### Invalid values

No error. Any value is converted by truthiness.

## Examples

```js
const lm = new LinearLayoutManager({ recycleChildrenOnDetach: true });
console.log(lm.recycleChildrenOnDetach);
```

**Result**: The console prints `true`.

## Corresponding Android API

`LinearLayoutManager.setRecycleChildrenOnDetach(boolean)` and `getRecycleChildrenOnDetach()`.

## See also

- [`RecyclerView`](../recycler-view.md#rows-create-bind-reuse): how rows are reused
