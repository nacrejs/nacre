---
type: reference
native: android.view.ViewGroup.MarginLayoutParams
---

# `MarginLayoutParams`

**`MarginLayoutParams`** extends [`LayoutParams`](layout-params.md) with outer margins (`leftMargin`, `topMargin`, `rightMargin`, `bottomMargin`), all measured in native physical pixels (`px`).

**Inheritance**: [`LayoutParams`](layout-params.md) → `MarginLayoutParams`

## Constructor

```js
new MarginLayoutParams(width, height)
new MarginLayoutParams(source)
```

- `width`, `height`: `number` in native physical pixels (`px`), or `LayoutParams.MATCH_PARENT` / `LayoutParams.WRAP_CONTENT`.
- `source`: existing [`LayoutParams`](layout-params.md) instance.

## Instance properties

Also inherits `width` and `height` from [`LayoutParams`](layout-params.md).

| Property | Description |
| --- | --- |
| `leftMargin` | Left margin (`px`) |
| `topMargin` | Top margin (`px`) |
| `rightMargin` | Right margin (`px`) |
| `bottomMargin` | Bottom margin (`px`) |

## Instance methods

| Method | Description |
| --- | --- |
| `setMargins(left, top, right, bottom)` | Sets all four margins at once (`px`) |

## Examples

```js
const lp = new MarginLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
lp.setMargins(16, 12, 16, 12);
```

## Corresponding Android API

`android.view.ViewGroup.MarginLayoutParams`.

## See also

- [`LayoutParams`](layout-params.md)
- [`LinearLayoutParams`](linear-layout-params.md)
- [`FrameLayoutParams`](frame-layout-params.md)
- [`ConstraintLayoutParams`](constraint-layout-params.md)
- [`StaggeredGridLayoutManagerParams`](staggered-grid-layout-manager-params.md)
