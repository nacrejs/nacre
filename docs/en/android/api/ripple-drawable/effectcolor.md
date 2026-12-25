---
type: reference
native: "android.graphics.drawable.RippleDrawable#setEffectColor"
---

# `RippleDrawable`: `effectColor` property

The **`effectColor`** property is the color of the sparkling grain inside the ripple. From Android 12, as the ripple spreads, a sparkling grain texture is drawn on top of the ripple's color.

> **Note**: This property exists only from Android 12. On Android 11 `RippleDrawable` has no `effectColor`; check `'effectColor' in RippleDrawable.prototype` before using it.

## Value

A [color](../colors.md) string.

- Readable: yes. What you read back is the string you wrote, with spaces and case unchanged.
- Writable: yes. It can be written at any time; every view using it changes with it.
- Default: `'#ffffff8d'`, a semi-transparent white.
- Write `'transparent'` to draw no grain, leaving the ripple in its [`color`](color.md) alone.
- Only JS changes it, so there is no change event.

### Invalid values

It doesn't throw. The console prints a warning, and the value doesn't change:

```
[Nacre] effectColor: "#GGG" is not a valid color, ignored
```

## Examples

```js
const ripple = new RippleDrawable('#3366cc40');
if ('effectColor' in RippleDrawable.prototype) {
  ripple.effectColor = 'transparent';
  console.log(ripple.effectColor);
}
```

**Result**: From Android 12 the console prints `transparent`, and the ripple on a press is only semi-transparent blue, without grain; on Android 11 it prints nothing.

## Corresponding Android API

`RippleDrawable.setEffectColor(ColorStateList)` and `getEffectColor()`. Here you write a color string instead of a `ColorStateList`.

## See also

- [`color`](color.md): the ripple's color
- [Colors](../colors.md): how to write a color
