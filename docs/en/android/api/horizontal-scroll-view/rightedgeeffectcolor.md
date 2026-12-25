---
type: reference
native: "android.widget.HorizontalScrollView#setRightEdgeEffectColor"
---

# `HorizontalScrollView`: `rightEdgeEffectColor` property

The **`rightEdgeEffectColor`** property is, on Android 11, the color of the glow that lights up on the right when you keep pulling after scrolling to the far right.

From Android 12, pulling past the end stretches the content instead, there is no glow, and this property has no effect.

## Value

A [color](../colors.md) string.

- Readable: yes. What you read back is the string you wrote; for example, writing `'rgb(0, 0, 255)'` reads back `'rgb(0, 0, 255)'`.
- Writable: yes. It can be written while the view is free.
- Default: `'#f5f5f533'`.
- It changes only the right edge and leaves [the other side](leftedgeeffectcolor.md) alone.

### Invalid values

Not a valid color: the value doesn't change, and the console prints a warning, for example:

```
[Nacre] rightEdgeEffectColor: "blue" is not a valid color, ignored
```

## Examples

```js
const scroller = new HorizontalScrollView();
scroller.rightEdgeEffectColor = '#3366cc80';
console.log(scroller.rightEdgeEffectColor);
```

**Result**: The console prints `#3366cc80`. On Android 11, pulling after scrolling to the far right lights up a translucent blue glow.

## Corresponding Android API

`HorizontalScrollView.setRightEdgeEffectColor(int)` and `getRightEdgeEffectColor()`. Java takes an integer color; JS takes a color string.

## See also

- [`leftEdgeEffectColor`](leftedgeeffectcolor.md)
- [`overScrollMode`](../view/overscrollmode.md): whether there is an end-of-scroll effect
- [Colors](../colors.md)
