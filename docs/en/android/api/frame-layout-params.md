---
type: reference
native: android.widget.FrameLayout.LayoutParams
---

# `FrameLayoutParams`

**`FrameLayoutParams`** is the layout parameters class for children of [`FrameLayout`](frame-layout.md) (and its subclasses [`ScrollView`](scroll-view.md) and [`HorizontalScrollView`](horizontal-scroll-view.md)), adding `gravity` positioning inside the container.

**Inheritance**: [`LayoutParams`](layout-params.md) → [`MarginLayoutParams`](margin-layout-params.md) → `FrameLayoutParams`

## Constructor

```js
new FrameLayoutParams(width, height)
new FrameLayoutParams(width, height, gravity)
new FrameLayoutParams(source)
```

- `width`, `height`: `number` in native physical pixels (`px`), or `LayoutParams.MATCH_PARENT` / `LayoutParams.WRAP_CONTENT`.
- `gravity`: optional alignment bitmask integer using [`Gravity`](gravity.md) constants.
- `source`: existing [`LayoutParams`](layout-params.md) instance.

## Static properties

| Property | Description |
| --- | --- |
| `UNSPECIFIED_GRAVITY` <small>read-only</small> | Sentinel value indicating no explicit `gravity` (`-1`) |

## Instance properties

Also inherits all properties and methods from [`MarginLayoutParams`](margin-layout-params.md) and [`LayoutParams`](layout-params.md).

| Property | Description |
| --- | --- |
| `gravity` | Alignment bitmask integer using [`Gravity`](gravity.md) constants; defaults to `FrameLayoutParams.UNSPECIFIED_GRAVITY` |

## Examples

```js
const lp = new FrameLayoutParams(
  LayoutParams.WRAP_CONTENT,
  LayoutParams.WRAP_CONTENT,
  Gravity.TOP | Gravity.START,
);
lp.setMargins(8, 12, 8, 12);
frameLayout.addView(child, lp);
```

## Corresponding Android API

`android.widget.FrameLayout.LayoutParams`.

## See also

- [`FrameLayout`](frame-layout.md)
- [`Gravity`](gravity.md)
- [`MarginLayoutParams`](margin-layout-params.md)
- [`LayoutParams`](layout-params.md)
