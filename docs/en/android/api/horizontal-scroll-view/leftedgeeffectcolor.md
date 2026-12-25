---
type: reference
native: "android.widget.HorizontalScrollView#setLeftEdgeEffectColor"
---

# `HorizontalScrollView`: `leftEdgeEffectColor` property

The **`leftEdgeEffectColor`** property is, on Android 11, the color of the glow that lights up on the left when you keep pulling after scrolling to the far left.

From Android 12, pulling past the end stretches the content instead, there is no glow, and this property has no effect.

## Value

A [color](../colors.md) string.

- Readable: yes. What you read back is the string you wrote; for example, writing `'rgb(0, 0, 255)'` reads back `'rgb(0, 0, 255)'`.
- Writable: yes. It can be written while the view is free.
- Default: `'#f5f5f533'`.
- It changes only the left edge and leaves [the other side](rightedgeeffectcolor.md) alone.

### Invalid values

Not a valid color: the value doesn't change, and the console prints a warning, for example:

```
[Nacre] leftEdgeEffectColor: "blue" is not a valid color, ignored
```

## Examples

```js
const scroller = new HorizontalScrollView();
scroller.leftEdgeEffectColor = '#3366cc80';
console.log(scroller.leftEdgeEffectColor);
```

**Result**: The console prints `#3366cc80`. On Android 11, pulling after scrolling to the far left lights up a translucent blue glow.

## Corresponding Android API

`HorizontalScrollView.setLeftEdgeEffectColor(int)` and `getLeftEdgeEffectColor()`. Java takes an integer color; JS takes a color string.

## See also

- [`rightEdgeEffectColor`](rightedgeeffectcolor.md)
- [`overScrollMode`](../view/overscrollmode.md): whether there is an end-of-scroll effect
- [Colors](../colors.md)
