---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#computeHorizontalScrollOffset"
---

# `RecyclerView`: `horizontalScrollOffset` read-only property

The **`horizontalScrollOffset`** read-only property is how far a horizontal list has scrolled, in [dp](../units.md). It is used together with [`horizontalScrollRange`](horizontalscrollrange.md) and [`horizontalScrollExtent`](horizontalscrollextent.md) to draw your own scrollbar or page indicator.

## Value

A number, or `null`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is `null` while the view is free.
- It is `0` when scrolled to the start side, and grows as it scrolls toward the other side.
- It is accurate when the rows are all the same width; when they differ in width, it is estimated from the rows that were laid out.
- For a vertical list, read [`verticalScrollOffset`](verticalscrolloffset.md).
- There is no change event. [`scroll`](scroll-event.md) is dispatched while scrolling; read it again in its listener.

## Examples

```js
const strip = new RecyclerView();
strip.layoutManager = new LinearLayoutManager({ orientation: 'horizontal' });
strip.addEventListener('scroll', () => {
  const offset = strip.horizontalScrollOffset;
  const range = strip.horizontalScrollRange;
  const extent = strip.horizontalScrollExtent;
  if (offset === null || range === null || extent === null || range <= extent) return;
  console.log(Math.round((offset / (range - extent)) * 100) + '%');
});
```

**Effect**: After the list is put in an activity, scrolling horizontally makes the console print what percentage it has scrolled, and `100%` at the end.

## Corresponding Android API

`RecyclerView.computeHorizontalScrollOffset()`. Java returns pixels; here it is converted to dp.

## See also

- [`horizontalScrollRange`](horizontalscrollrange.md), [`horizontalScrollExtent`](horizontalscrollextent.md)
