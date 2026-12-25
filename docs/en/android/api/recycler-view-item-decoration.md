---
type: reference
native: androidx.recyclerview.widget.RecyclerView.ItemDecoration
status: partial
---

# `RecyclerViewItemDecoration`

**`RecyclerViewItemDecoration`** provides item layout offsets (`offsets` / `offsetsByViewType`) and natively painted solid-color dividers (`divider`) for [`RecyclerView`](recycler-view.md). Add it to a list with [`addItemDecoration()`](recycler-view/additemdecoration.md), and the list applies all decorations in order during layout and drawing.

It is a pure JS state object that can be created and modified while views are free, and shared across multiple lists. Updating its properties automatically invalidates and redraws every attached list using it.

**Inheritance**: no parent class.

## Constructor

`new RecyclerViewItemDecoration(options?)`

- `options`: optional object containing `offsets`, `offsetsByViewType`, and `divider`. `null` or omitted is treated as an empty object; non-objects throw `TypeError`.

## Instance properties

| Property | Description |
| --- | --- |
| `offsets` | Default per-side item offsets in dp, read back as a frozen `{ left, top, right, bottom }` |
| `offsetsByViewType` | Per-`viewType` offset overrides in dp, read back as a frozen object |
| `divider` | Declarative solid-color divider configuration, or `null` |

### `offsets`

`{ left?: number, top?: number, right?: number, bottom?: number } | null`, defaults to `{ left: 0, top: 0, right: 0, bottom: 0 }`.

- Missing sides default to `0`; negative values are allowed.
- Non-finite numbers (`NaN`, `Infinity`, or values that cannot be converted to a finite number) throw `TypeError`.
- Writing `null` or `undefined` resets all sides to `0`.

### `offsetsByViewType`

`Record<string, { left?: number, top?: number, right?: number, bottom?: number }> | null`, defaults to `{}`.

- When an item's `viewType` is present in this map, its four-side offsets override the default `offsets`.
- Both the outer record and each entry are frozen on read. Writing `null` or `undefined` resets to `{}`.

### `divider`

Solid-color divider configuration object or `null` (defaults to `null`):

| Field | Description |
| --- | --- |
| `color` | Required CSS color string (see [Colors](colors.md)) |
| `thickness` | Thickness in dp, defaults to `1`; negative throws `RangeError` |
| `orientation` | Divider axis: `'vertical'` (horizontal lines between vertical rows, default), `'horizontal'` (vertical lines between horizontal columns), or `'both'` |
| `insetStart` | Start inset along the divider line in dp, defaults to `0`; negative throws `RangeError` |
| `insetEnd` | End inset along the divider line in dp, defaults to `0`; negative throws `RangeError` |
| `showBeforeFirst` | Whether to draw before the first item/row/column, defaults to `false` |
| `showAfterLast` | Whether to draw after the last item/row/column, defaults to `false` |
| `drawOver` | When `true`, draws over items in `onDrawOver` without reserving layout space; when `false` (default), draws underneath in `onDraw` and reserves `thickness` space |
| `viewTypes` | Restricts dividers to these `viewType`s; `null` (default) applies to all |

Invalid `color` or `orientation` throws `TypeError` in the constructor; in the `decor.divider = ...` property setter it logs a `[Nacre]` warning and leaves the previous value unchanged.

## Examples

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();

const decor = new RecyclerViewItemDecoration({
  offsets: { left: 16, right: 16 },
  offsetsByViewType: { header: { top: 12, bottom: 8 } },
  divider: {
    color: '#e0e0e0',
    thickness: 1,
    insetStart: 16,
    insetEnd: 16,
  },
});
list.addItemDecoration(decor);
```

**Effect**: Rows get 16 dp left/right offsets, `header` items get extra vertical offsets, and a 1 dp gray divider is drawn between items.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `RecyclerView.ItemDecoration` | `new RecyclerViewItemDecoration(options)` |
| `rv.addItemDecoration(decor, index)` | `rv.addItemDecoration(decor, index)` |
| `rv.removeItemDecoration(decor)` | `rv.removeItemDecoration(decor)` |
| `rv.invalidateItemDecorations()` | `rv.invalidateItemDecorations()` |

## See also

- [`RecyclerView`](recycler-view.md): the list view
- [`addItemDecoration()`](recycler-view/additemdecoration.md): add an item decoration
- [`removeItemDecoration()`](recycler-view/removeitemdecoration.md): remove an item decoration
- [`invalidateItemDecorations()`](recycler-view/invalidateitemdecorations.md): refresh item decorations
