---
type: reference
native: android.graphics.drawable.ColorDrawable
---

# `ColorDrawable`

**`ColorDrawable`** is a [`Drawable`](drawable.md) that fills its bounds with a single solid color. For rounded corners, strokes, or gradients, use [`GradientDrawable`](gradient-drawable.md).

**Inheritance**: [`Drawable`](drawable.md) → `ColorDrawable`

## Constructor

```js
new ColorDrawable()
new ColorDrawable(color)
```

- With no arguments, creates a transparent `ColorDrawable`.
- `color`: 32-bit ARGB integer color (see [`Color`](color.md)).

## Instance properties

Also inherits [`Drawable`](drawable.md) properties such as `alpha` and `colorFilter`.

| Property | Description |
| --- | --- |
| `color` | Fill color as a 32-bit ARGB integer |

## Examples

```js
const cd = new ColorDrawable(Color.BLUE);
cd.color = Color.GREEN;
view.background = cd;
```

## Corresponding Android API

`android.graphics.drawable.ColorDrawable`.

## See also

- [`Drawable`](drawable.md)
- [`GradientDrawable`](gradient-drawable.md)
- [`Color`](color.md)
- [Setting backgrounds, rounded corners, borders, and shadows](../guides/appearance.md)
