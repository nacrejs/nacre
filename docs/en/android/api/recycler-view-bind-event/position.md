---
type: reference
native: "androidx.recyclerview.widget.RecyclerView.Adapter#onBindViewHolder"
---

# `RecyclerViewBindEvent`: `position` property

The **`position`** read-only property is the index in [`items`](../recycler-view/items.md) of the item to be shown.

## Value

An integer, 0 or greater.

- Read-only. Assigning to it throws `TypeError`.
- When the list dispatches `bindview`, it is the index of this item in `items` at the moment of dispatch. The first item is 0.
- This number is correct only at the moment of dispatch. If items are later added, removed, or moved, the row isn't dispatched `bindview` again because of that, and the `position` written on the row becomes out of date. To find out which item a row is showing now, call [`positionOf()`](../recycler-view/positionof.md).
- When created with [`new`](constructor.md) without giving it, it is `0`.

## Examples

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b', 'c'];
list.addEventListener('bindview', (e) => {
  if (!(e.view instanceof TextView)) return;
  e.view.text = String(e.id);
  e.view.background = new ColorDrawable(e.position % 2 === 0 ? '#ffffff' : '#f5f5f5');
});
```

**Effect**: When the rows created in `createview` are `TextView`s and the list is put in an activity, `a` and `c` have a white background and `b` has a light gray one. If items are removed or inserted later, the rows already on screen aren't filled again, and the background colors get out of step; to keep alternating colors, call [`rebindItems()`](../recycler-view/rebinditems.md) for the later items after adding or removing.

## Corresponding Android API

The `position` parameter of `Adapter.onBindViewHolder(ViewHolder holder, int position)`.

## See also

- [`RecyclerViewBindEvent`](../recycler-view-bind-event.md)
- [`positionOf()`](../recycler-view/positionof.md): which item a row is showing now
- [`id`](id.md): look up data by id
