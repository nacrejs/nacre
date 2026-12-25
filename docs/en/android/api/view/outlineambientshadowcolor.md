---
type: reference
native: "android.view.View#setOutlineAmbientShadowColor"
---

# `View`: `outlineAmbientShadowColor` property

The **`outlineAmbientShadowColor`** property is the color of the **ambient light** part of the [`elevation`](elevation.md) shadow. The ambient shadow spreads evenly around the view, not leaning to any side. The other part of the shadow is the [spot shadow](outlinespotshadowcolor.md).

## Value

A [color](../colors.md) string.

- Readable: yes. What you read back is the string you wrote, with spaces and case unchanged.
- Writable: yes. It can be written while the view is free.
- Default: `'#000000'`, black.
- When the view has no height (`elevation` and `translationZ` are both 0) there is no shadow, and this color has no effect.

### Invalid values

It doesn't throw. The console prints a warning and the value doesn't change, for example `[Nacre] outlineAmbientShadowColor: "#xyz" is not a valid color, ignored`.

## Examples

```js
const card = new View();
card.elevation = 8;
card.outlineAmbientShadowColor = 'rgba(0, 0, 0, 0.3)';
console.log(card.outlineAmbientShadowColor);
```

**Result**: The console prints `rgba(0, 0, 0, 0.3)`. After it is put in an activity, the shadow around `card` becomes lighter.

## Corresponding Android API

`View.setOutlineAmbientShadowColor(int)` and `getOutlineAmbientShadowColor()`. The color is written as a CSS string, see [Colors](../colors.md).

## See also

- [`outlineSpotShadowColor`](outlinespotshadowcolor.md): the color of the spot shadow
- [`elevation`](elevation.md): the height of the shadow
