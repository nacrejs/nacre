---
type: reference
native: androidx.recyclerview.widget.RecyclerView.ItemDecoration
---

# `RecyclerItemDecoration`

**`RecyclerItemDecoration`** adds spacing offsets (in `px`) around [`RecyclerView`](recycler-view.md) items, supporting fixed offsets or a dynamic `getItemOffsets` callback receiving the item view, adapter position, and total item count.

Attach it with `recyclerView.addItemDecoration()` and call `dispose()` when no longer needed to release native callback references.

## Constructor

```js
new RecyclerItemDecoration(options?)
```

`options` is an optional plain object or `null` (non-object values throw `TypeError`), supporting:

| Option | Type | Description |
| --- | --- | --- |
| `left` | `number` | Optional static left offset (`px`, default `0`) |
| `top` | `number` | Optional static top offset (`px`, default `0`) |
| `right` | `number` | Optional static right offset (`px`, default `0`) |
| `bottom` | `number` | Optional static bottom offset (`px`, default `0`) |
| `getItemOffsets` | `(view: View, position: number, itemCount: number) => RecyclerItemOffsets \| null \| undefined` | Optional callback returning per-item `{ left?, top?, right?, bottom? }` (`px`) |

## Instance methods

| Method | Description |
| --- | --- |
| `setOffsets(offsets)` | Updates static offsets `{ left?, top?, right?, bottom? }` (`px`) |
| `dispose()` | Releases native callback references |

## Examples

```js
const deco = new RecyclerItemDecoration({
  getItemOffsets(view, position, itemCount) {
    return {
      left: 16,
      top: position === 0 ? 24 : 8,
      right: 16,
      bottom: position === itemCount - 1 ? 24 : 8,
    };
  },
});
recyclerView.addItemDecoration(deco);
```

## Corresponding Android API

`androidx.recyclerview.widget.RecyclerView.ItemDecoration`.

## See also

- [`DividerItemDecoration`](divider-item-decoration.md)
- [`RecyclerView`](recycler-view.md)
- [Building a list](../guides/lists.md)
