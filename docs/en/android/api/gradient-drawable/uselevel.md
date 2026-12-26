---
type: reference
native: "android.graphics.drawable.GradientDrawable#setUseLevel"
---

# `GradientDrawable`: `useLevel` property

The **`useLevel`** property controls whether drawing scales with [`level`](../drawable/level.md) (0–10000), typically to draw a `'ring'` shape as a partial arc.

## Value

A boolean; written values are converted using `Boolean()`.

- Readable: yes.
- Writable: yes.
- Default: `false` (draws the full shape regardless of `level`).

## Example

```js
const progress = new GradientDrawable();
progress.shape = 'ring';
progress.thickness = 4;
progress.useLevel = true;
progress.level = 7500;
progress.color = '#1e88e5';
```

**Effect**: Draws a 75% arc of the ring.

## Corresponding Android API

`GradientDrawable.setUseLevel(boolean)`.

## See also

- [`Drawable`: `level`](../drawable/level.md)
