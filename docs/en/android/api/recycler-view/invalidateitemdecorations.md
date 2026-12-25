---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#invalidateItemDecorations"
---

# `RecyclerView`: `invalidateItemDecorations()` method

**`invalidateItemDecorations()`** asks an attached list to recompute item offsets and redraw all item decorations.

Modifying properties on [`RecyclerViewItemDecoration`](../recycler-view-item-decoration.md) automatically invalidates attached lists; call this method when you need to trigger a refresh explicitly.

## Syntax

```js
invalidateItemDecorations()
```

### Exceptions

- List is free (not attached to an activity): throws `InvalidStateError` `DOMException`.

## Examples

```js
list.invalidateItemDecorations();
```

**Effect**: The attached list refreshes its decorations on the next layout and draw pass.

## Corresponding Android API

`RecyclerView.invalidateItemDecorations()`.

## See also

- [`RecyclerViewItemDecoration`](../recycler-view-item-decoration.md): item decoration class
- [`addItemDecoration()`](additemdecoration.md): add an item decoration
