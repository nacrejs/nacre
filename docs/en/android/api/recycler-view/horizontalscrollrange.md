---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#computeHorizontalScrollRange"
---

# `RecyclerView`: `horizontalScrollRange` read-only property

The **`horizontalScrollRange`** read-only property is how long the list's content is horizontally in total, in [dp](../units.md).

## Value

A number, or `null`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is `null` while the view is free.
- It is greater than 0 on a horizontal list; on a vertical list it is `0`.
- It is accurate when the rows are all the same width; when they differ in width, it is estimated from the rows that were laid out.
- There is no change event. Read it again after adding or removing items or scrolling.

## Examples

```js
const strip = new RecyclerView();
strip.layoutManager = new LinearLayoutManager({ orientation: 'horizontal' });
strip.addEventListener('layoutchange', () => {
  console.log(strip.horizontalScrollRange, strip.verticalScrollRange);
});
```

**Effect**: After the list is put in an activity and laid out, the console prints a number greater than 0 and `0`.

## Corresponding Android API

`RecyclerView.computeHorizontalScrollRange()`. Java returns pixels; here it is converted to dp.

## See also

- [`horizontalScrollOffset`](horizontalscrolloffset.md), [`horizontalScrollExtent`](horizontalscrollextent.md)
