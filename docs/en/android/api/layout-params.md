---
type: reference
native: android.view.ViewGroup.LayoutParams
---

# `LayoutParams`

**`LayoutParams`** is the base class for view layout parameters, describing a child view's requested `width` and `height` inside its parent container. Pass an instance to `viewGroup.addView(child, params)` or assign it to `view.layoutParams`.

Specific containers commonly use subclasses such as [`MarginLayoutParams`](margin-layout-params.md), [`LinearLayoutParams`](linear-layout-params.md), [`FrameLayoutParams`](frame-layout-params.md), [`ConstraintLayoutParams`](constraint-layout-params.md), or [`StaggeredGridLayoutManagerParams`](staggered-grid-layout-manager-params.md). Reading `view.layoutParams` returns the exact concrete subclass instance.

**Inheritance**: `LayoutParams`

## Constructor

```js
new LayoutParams(width, height)
new LayoutParams(source)
```

- `width`, `height`: `number` in native physical pixels (`px`), or `LayoutParams.MATCH_PARENT` (`-1`) / `LayoutParams.WRAP_CONTENT` (`-2`).
- `source`: existing [`LayoutParams`](layout-params.md) instance to copy `width` and `height` from.

## Static properties

| Property | Value | Description |
| --- | --- | --- |
| `MATCH_PARENT` <small>read-only</small> | `-1` | Match the available space of the parent container |
| `WRAP_CONTENT` <small>read-only</small> | `-2` | Size to fit the view's content |

## Instance properties

| Property | Description |
| --- | --- |
| `width` | Requested width (`px`, `MATCH_PARENT`, or `WRAP_CONTENT`) |
| `height` | Requested height (`px`, `MATCH_PARENT`, or `WRAP_CONTENT`) |

## Examples

```js
const lp = new LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
view.layoutParams = lp;
```

## Corresponding Android API

`android.view.ViewGroup.LayoutParams`.

## See also

- [`MarginLayoutParams`](margin-layout-params.md)
- [`LinearLayoutParams`](linear-layout-params.md)
- [`FrameLayoutParams`](frame-layout-params.md)
- [`ConstraintLayoutParams`](constraint-layout-params.md)
- [`View`](view.md)
