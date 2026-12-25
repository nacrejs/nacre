---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#computeHorizontalScrollExtent"
---

# `RecyclerView`: `horizontalScrollExtent` read-only property

The **`horizontalScrollExtent`** read-only property is how much of the list is visible horizontally, in [dp](../units.md).

## Value

A number, or `null`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is `null` while the view is free.
- When the content is wider than the list, it is smaller than [`horizontalScrollRange`](horizontalscrollrange.md), and the ratio of the two is the proportion of the whole scrollbar that the thumb takes up.
- When the rows differ in width, it is estimated from the rows that were laid out.
- There is no change event. When the list's size changes, [`layoutchange`](../view/layoutchange-event.md) is dispatched; read it again in its listener.

## Examples

```js
const strip = new RecyclerView();
strip.layoutManager = new LinearLayoutManager({ orientation: 'horizontal' });
strip.addEventListener('layoutchange', () => {
  const range = strip.horizontalScrollRange;
  const extent = strip.horizontalScrollExtent;
  if (range === null || extent === null) return;
  console.log(range > extent ? 'can scroll horizontally' : 'fits on one screen');
});
```

**Effect**: After the list is put in an activity and laid out, when the content is wider than the list, the console prints `can scroll horizontally`.

## Corresponding Android API

`RecyclerView.computeHorizontalScrollExtent()`. Java returns pixels; here it is converted to dp.

## See also

- [`horizontalScrollOffset`](horizontalscrolloffset.md), [`horizontalScrollRange`](horizontalscrollrange.md)
