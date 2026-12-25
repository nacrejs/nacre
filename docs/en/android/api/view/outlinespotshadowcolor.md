---
type: reference
native: "android.view.View#setOutlineSpotShadowColor"
---

# `View`: `outlineSpotShadowColor` property

The **`outlineSpotShadowColor`** property is the color of the **spot light** part of the [`elevation`](elevation.md) shadow. The spot light shines down from above the screen, and this part of the shadow falls mainly below the view. The other part of the shadow is the [ambient shadow](outlineambientshadowcolor.md).

## Value

A [color](../colors.md) string.

- Readable: yes. What you read back is the string you wrote, with spaces and case unchanged.
- Writable: yes. It can be written while the view is free.
- Default: `'#000000'`, black.
- When the view has no height (`elevation` and `translationZ` are both 0) there is no shadow, and this color has no effect.

### Invalid values

It doesn't throw. The console prints a warning and the value doesn't change, for example `[Nacre] outlineSpotShadowColor: "#xyz" is not a valid color, ignored`.

## Examples

```js
const button = new TextView();
button.text = 'Buy';
const bg = new GradientDrawable();
bg.color = '#3366cc';
bg.cornerRadius = 8;
button.background = bg;
button.elevation = 6;
button.outlineSpotShadowColor = '#3366cc';
console.log(button.outlineSpotShadowColor);
```

**Result**: The console prints `#3366cc`. After it is put in an activity, the shadow under the blue button has a blue tint.

## Corresponding Android API

`View.setOutlineSpotShadowColor(int)` and `getOutlineSpotShadowColor()`. The color is written as a CSS string, see [Colors](../colors.md).

## See also

- [`outlineAmbientShadowColor`](outlineambientshadowcolor.md): the color of the ambient shadow
- [`elevation`](elevation.md): the height of the shadow
