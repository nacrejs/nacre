---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#computeVerticalScrollOffset"
---

# `RecyclerView`: `verticalScrollOffset` read-only property

The **`verticalScrollOffset`** read-only property is how far the list has scrolled vertically, in [dp](../units.md). It is used together with [`verticalScrollRange`](verticalscrollrange.md) and [`verticalScrollExtent`](verticalscrollextent.md) to draw your own scrollbar.

## Value

A number, or `null`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is `null` while the view is free.
- It is `0` when scrolled to the very top, and grows as it scrolls down. When scrolled to the bottom it equals `verticalScrollRange - verticalScrollExtent`.
- It is accurate when the rows are all the same height. On a Pixel 6 (Android 17), for a list of 100 items of 64 dp each, it read `320` after `scrollBy(0, 320)`.
- When the rows differ in height, it is estimated from the rows that were laid out, and may jump while scrolling. How it is estimated is decided by the layout manager's [`smoothScrollbarEnabled`](../linear-layout-manager/smoothscrollbarenabled.md).
- For a horizontal list, read [`horizontalScrollOffset`](horizontalscrolloffset.md).
- There is no change event. [`scroll`](scroll-event.md) is dispatched while scrolling; read it again in its listener.

## Examples

```js
const list = new RecyclerView();
const thumb = new View();
list.addEventListener('scroll', () => {
  const offset = list.verticalScrollOffset;
  const range = list.verticalScrollRange;
  const extent = list.verticalScrollExtent;
  if (offset === null || range === null || extent === null || range <= extent) return;
  thumb.translationY = (offset / (range - extent)) * (extent - 40);
});
```

**Effect**: After the list and `thumb` are put in an activity, each scroll moves `thumb` to the position that corresponds to the scroll fraction, where `40` is `thumb`'s own height.

## Corresponding Android API

`RecyclerView.computeVerticalScrollOffset()`. Java returns pixels; here it is converted to dp.

## See also

- [`verticalScrollRange`](verticalscrollrange.md), [`verticalScrollExtent`](verticalscrollextent.md)
- [`RecyclerView`](../recycler-view.md#there-is-no-absolute-scroll-position): why the list has no scroll position
