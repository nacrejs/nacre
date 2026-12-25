---
type: reference
native: "androidx.recyclerview.widget.LinearLayoutManager#setSmoothScrollbarEnabled"
---

# `LinearLayoutManager`: `smoothScrollbarEnabled` property

The **`smoothScrollbarEnabled`** property says whether, when the list computes the three scrollbar quantities, it estimates them from the size of the visible rows.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written at any time, and what you read back is the value you wrote. The value is converted by truthiness when written.
- Default: `true`.
- It affects the list's [`verticalScrollOffset`](../recycler-view/verticalscrolloffset.md), [`verticalScrollRange`](../recycler-view/verticalscrollrange.md), and [`verticalScrollExtent`](../recycler-view/verticalscrollextent.md), and the three horizontal ones.
- `true`: estimated from the size of the rows that were laid out. When the rows are all the same height, the three quantities are accurate: on a Pixel 6 (Android 17), for 100 rows 64 dp tall, `verticalScrollRange` was exactly 6400 dp. When the rows differ in height, it is an estimate.
- `false`: computed from "which item is showing and how many there are in all", without looking at the rows' sizes.
- When the list using it is in an activity, a change takes effect immediately.

### Invalid values

No error. Any value is converted by truthiness.

## Examples

```js
const lm = new LinearLayoutManager();
lm.smoothScrollbarEnabled = false;
console.log(lm.smoothScrollbarEnabled);
```

**Result**: The console prints `false`.

## Corresponding Android API

`LinearLayoutManager.setSmoothScrollbarEnabled(boolean)` and `isSmoothScrollbarEnabled()`.

## See also

- [`RecyclerView`](../recycler-view.md#there-is-no-absolute-scroll-position): why the three scrollbar quantities are estimates
