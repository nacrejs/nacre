---
type: reference
native: "androidx.recyclerview.widget.RecyclerView.OnScrollListener#onScrolled"
---

# `RecyclerViewScrollEvent`: `dx` property

The **`dx`** read-only property is how far the list scrolled horizontally this time, in [dp](../units.md).

## Value

A number, which can be fractional or negative.

- Read-only. Assigning to it throws `TypeError`.
- It is the distance this time, not where the list ended up. To know how far it has scrolled in total, read the list's [`horizontalScrollOffset`](../recycler-view/horizontalscrolloffset.md), or add up each `dx` yourself.
- The sign is in the same direction as the `dx` of [`scrollBy()`](../recycler-view/scrollby.md).
- It is 0 on a vertical list: on a Pixel 6 (Android 17), the `dx` received after `scrollBy(0, 320)` on a vertical list was `0`.
- When the system has finished a layout pass and the visible range changed, the list also dispatches a `scroll`, and then `dx` and `dy` are both 0.
- When created with [`new`](constructor.md) without giving it, it is `0`.

## Examples

```js
const strip = new RecyclerView();
strip.layoutManager = new LinearLayoutManager({ orientation: 'horizontal' });
strip.items = Array.from({ length: 20 }, (_, i) => 'c' + i);
let moved = 0;
strip.addEventListener('scroll', (e) => {
  moved += e.dx;
  console.log('scrolled horizontally in total', moved, 'dp');
});
```

**Effect**: After the rows are created in `createview` and the horizontal list is put in an activity, when the user swipes left and right, the console prints the cumulative number of dp scrolled horizontally.

## Corresponding Android API

The `dx` parameter of `RecyclerView.OnScrollListener.onScrolled(RecyclerView recyclerView, int dx, int dy)`. Java uses pixels; here it is converted to dp.

## See also

- [`dy`](dy.md): how far it scrolled vertically
- [`scroll`](../recycler-view/scroll-event.md)
- [`RecyclerViewScrollEvent`](../recycler-view-scroll-event.md)
