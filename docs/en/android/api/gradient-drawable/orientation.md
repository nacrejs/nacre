---
type: reference
native: "android.graphics.drawable.GradientDrawable#setOrientation"
---

# `GradientDrawable`: `orientation` property

The **`orientation`** property is the direction of a linear gradient: the direction from the first color of [`colors`](colors.md) to the last.

## Value

One of the strings below:

| Value | From where to where |
| --- | --- |
| `'topBottom'` | Top to bottom |
| `'bottomTop'` | Bottom to top |
| `'leftRight'` | Left to right |
| `'rightLeft'` | Right to left |
| `'tlBr'` | Top-left corner to bottom-right corner |
| `'brTl'` | Bottom-right corner to top-left corner |
| `'trBl'` | Top-right corner to bottom-left corner |
| `'blTr'` | Bottom-left corner to top-right corner |

- Readable: yes.
- Writable: yes. It can be written at any time; every view using it changes with it.
- Default: `'topBottom'`.
- It only has an effect on a linear gradient ([`gradientType`](gradienttype.md) is `'linearGradient'`).

### Invalid values

It doesn't throw. The console prints a warning listing all the available names, and the value doesn't change. Java's constant names are also invalid:

```
[Nacre] orientation has no value "TOP_BOTTOM"; expected one of: topBottom / trBl / rightLeft / brTl / bottomTop / blTr / leftRight / tlBr, ignored
```

## Examples

```js
const bg = new GradientDrawable();
bg.colors = ['#000000ff', '#00000000'];
bg.orientation = 'bottomTop';
console.log(bg.orientation);
```

**Result**: The console prints `bottomTop`. Used as a foreground over an image, the bottom of the image is black and gradually becomes transparent going up, which makes white text on top clearer.

## Corresponding Android API

`GradientDrawable.setOrientation(GradientDrawable.Orientation)` and `getOrientation()`. `Orientation.TOP_BOTTOM` is written `'topBottom'`, `Orientation.TR_BL` is written `'trBl'`, and the others likewise.

## See also

- [`colors`](colors.md): the colors of the gradient
- [`gradientType`](gradienttype.md): the kind of gradient
