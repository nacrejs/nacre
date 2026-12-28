---
type: reference
native: androidx.recyclerview.widget.DividerItemDecoration
---

# `DividerItemDecoration`

**`DividerItemDecoration`** is a [`RecyclerItemDecoration`](recycler-item-decoration.md) subclass that draws dividers between [`RecyclerView`](recycler-view.md) items, with a customizable `drawable` (such as a [`ColorDrawable`](color-drawable.md) or [`GradientDrawable`](gradient-drawable.md)).

**Inheritance**: [`RecyclerItemDecoration`](recycler-item-decoration.md) → `DividerItemDecoration`

## Constructor

```js
new DividerItemDecoration(activity, orientation?)
```

- `activity`: [`Activity`](activity.md). Required.
- `orientation`: optional `'vertical'` (default, horizontal lines between vertical rows) or `'horizontal'` (vertical lines between horizontal columns).

## Instance properties

| Property | Description |
| --- | --- |
| `drawable` | The [`Drawable`](drawable.md) rendered as the divider, or `null` |

## Instance methods

Also inherits `setOffsets()` and `dispose()` from [`RecyclerItemDecoration`](recycler-item-decoration.md).

| Method | Description |
| --- | --- |
| `setOrientation(orientation)` | Sets orientation to `'vertical'` or `'horizontal'`; invalid values throw `TypeError` |

## Examples

```js
const divider = new DividerItemDecoration(activity, 'vertical');
divider.drawable = new ColorDrawable(0xffe0e0e0 | 0);
recyclerView.addItemDecoration(divider);
```

## Corresponding Android API

`androidx.recyclerview.widget.DividerItemDecoration`.

## See also

- [`RecyclerItemDecoration`](recycler-item-decoration.md)
- [`RecyclerView`](recycler-view.md)
- [`ColorDrawable`](color-drawable.md)
- [Building a list](../guides/lists.md)
