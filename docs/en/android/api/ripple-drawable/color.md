---
type: reference
native: "android.graphics.drawable.RippleDrawable#setColor"
---

# `RippleDrawable`: `color` property

The **`color`** property is the color of the ripple.

## Value

A [color](../colors.md) string.

- Readable: yes. What you read back is the string you wrote, with spaces and case unchanged.
- Writable: yes. It can be written at any time; every view using it changes with it.
- Default: the color given at construction.
- The ripple is drawn over [`content`](content.md); with a semi-transparent color, the base is still visible.

### Invalid values

It doesn't throw. The console prints a warning, and the value doesn't change:

```
[Nacre] color: "nope" is not a valid color, ignored
```

## Examples

```js
const ripple = new RippleDrawable('#00000020');
ripple.color = '#ff000040';
console.log(ripple.color);
```

**Result**: The console prints `#ff000040`. From then on, the ripple shown on press is a semi-transparent red.

## Corresponding Android API

`RippleDrawable.setColor(ColorStateList)`. Here you write a color string, with no `ColorStateList`.

## See also

- [`RippleDrawable()`](constructor.md): give the color at construction
