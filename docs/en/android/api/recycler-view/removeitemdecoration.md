---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#removeItemDecoration"
---

# `RecyclerView`: `removeItemDecoration()` method

**`removeItemDecoration()`** removes a previously added [`RecyclerViewItemDecoration`](../recycler-view-item-decoration.md) from the list. It can be called while the view is free, and refreshes layout and drawing immediately when attached.

## Syntax

```js
removeItemDecoration(decoration)
```

### Parameters

- `decoration`: the [`RecyclerViewItemDecoration`](../recycler-view-item-decoration.md) to remove.

### Exceptions

- Missing argument or `decoration` is not a `RecyclerViewItemDecoration`: throws `TypeError`.
- `decoration` is not currently added to this list: throws `NotFoundError` `DOMException`.

## Examples

```js
const list = new RecyclerView();
const decor = new RecyclerViewItemDecoration({ offsets: { bottom: 8 } });
list.addItemDecoration(decor);
list.removeItemDecoration(decor);
```

**Effect**: The decoration is removed from `list.itemDecorations`.

## Corresponding Android API

`RecyclerView.removeItemDecoration(decor)`.

## See also

- [`addItemDecoration()`](additemdecoration.md): add an item decoration
- [`itemDecorations`](itemdecorations.md): inspect added decorations
