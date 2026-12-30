---
type: reference
native: android.graphics.drawable.RippleDrawable
---

# `RippleDrawable`

**`RippleDrawable`** provides Android's native touch-feedback ripple effect for a view's [`background`](view.md#instance-properties) or `foreground`.

**Inheritance**: [`Drawable`](drawable.md) → `RippleDrawable`

## Constructor

```js
new RippleDrawable(color, content, mask)
```

- `color`: [`ColorStateList`](color-state-list.md) for the ripple tint.
- `content`: optional content [`Drawable`](drawable.md) or `null`.
- `mask`: optional mask [`Drawable`](drawable.md) clipping the ripple area, or `null`.

## Static constants

| Constant | Description |
| --- | --- |
| `RADIUS_AUTO` | Automatically computes ripple radius from bounds (`-1`) |

## Instance properties

Also inherits properties from [`Drawable`](drawable.md).

| Property | Description |
| --- | --- |
| `radius` | Maximum ripple radius in `px`, or `RippleDrawable.RADIUS_AUTO` |

## Instance methods

Also inherits methods from [`Drawable`](drawable.md).

| Method | Description |
| --- | --- |
| `setColor(color)` | Updates the ripple [`ColorStateList`](color-state-list.md) |

## Examples

```js
const ripple = new RippleDrawable(
  ColorStateList.valueOf(0x33000000),
  new ColorDrawable(Color.WHITE),
  null,
);
view.background = ripple;
```

## Corresponding Android API

`android.graphics.drawable.RippleDrawable`.

## See also

- [`Drawable`](drawable.md)
- [`ColorStateList`](color-state-list.md)
- [`ColorDrawable`](color-drawable.md)
