---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#addItemDecoration"
---

# `RecyclerView`: `addItemDecoration()` method

**`addItemDecoration()`** adds a [`RecyclerViewItemDecoration`](../recycler-view-item-decoration.md) to the list. It can be called while the view is free, and takes effect immediately when attached.

## Syntax

```js
addItemDecoration(decoration)
addItemDecoration(decoration, index)
```

### Parameters

- `decoration`: the [`RecyclerViewItemDecoration`](../recycler-view-item-decoration.md) to add.
- `index`: optional integer insertion index (`0` to the current count); appends at the end when omitted.

### Exceptions

- Missing argument or `decoration` is not a `RecyclerViewItemDecoration`: throws `TypeError`.
- `decoration` is already added to this list: throws `InvalidStateError` `DOMException`.
- `index` less than `0` or greater than the current count: throws `RangeError`.

## Examples

```js
const list = new RecyclerView();
const divider = new RecyclerViewItemDecoration({ divider: { color: '#dddddd', thickness: 1 } });
list.addItemDecoration(divider);
```

**Effect**: The list applies the decoration in order.

## Corresponding Android API

`RecyclerView.addItemDecoration(decor)` and `RecyclerView.addItemDecoration(decor, index)`.

## See also

- [`RecyclerViewItemDecoration`](../recycler-view-item-decoration.md): item decoration class
- [`removeItemDecoration()`](removeitemdecoration.md): remove an item decoration
- [`itemDecorations`](itemdecorations.md): inspect added decorations
