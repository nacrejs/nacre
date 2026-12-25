---
type: reference
native: "android.widget.ScrollView#setTopEdgeEffectColor"
---

# `ScrollView`: `topEdgeEffectColor` property

The **`topEdgeEffectColor`** property is, on Android 11, the color of the glow that lights up at the top edge when you keep pulling after scrolling to the top.

From Android 12 on, pulling after scrolling to the end stretches the content and there is no glow, so this property has no effect.

## Value

A [color](../colors.md) string.

- Readable: yes. What is read back is the string you wrote; for example, writing `'rgb(0, 0, 255)'` reads back `'rgb(0, 0, 255)'`.
- Writable: yes. It can be written while the view is free.
- Default: `'#f5f5f533'`.
- It changes only the top edge and leaves [the other edge](bottomedgeeffectcolor.md) alone.

### Invalid values

Not a valid color: the value doesn't change, and the console prints a warning, for example:

```
[Nacre] topEdgeEffectColor: "blue" is not a valid color, ignored
```

## Examples

```js
const scroller = new ScrollView();
scroller.topEdgeEffectColor = '#3366cc80';
console.log(scroller.topEdgeEffectColor);
```

**Result**: The console prints `#3366cc80`. On Android 11, when you pull after scrolling to the top, a translucent blue lights up at the top edge.

## Corresponding Android API

`ScrollView.setTopEdgeEffectColor(int)` and `getTopEdgeEffectColor()`. Java takes an integer color; JS takes a color string.

## See also

- [`bottomEdgeEffectColor`](bottomedgeeffectcolor.md)
- [`overScrollMode`](../view/overscrollmode.md): whether there is an effect at the end
- [Colors](../colors.md)
