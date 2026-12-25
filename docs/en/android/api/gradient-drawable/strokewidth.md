---
type: reference
native: "android.graphics.drawable.GradientDrawable#setStroke"
---

# `GradientDrawable`: `strokeWidth` property

The **`strokeWidth`** property is the thickness of the shape's border, in [dp](../units.md). The border is drawn once around the edge of the shape, and for a shape with rounded corners the border has rounded corners too.

## Value

A number, in dp, 0 or greater, which can be fractional.

- Readable: yes. What you read back is the number you wrote.
- Writable: yes. It can be written at any time; every view using it changes with it.
- Default: `0`, no border.
- When handed to the system it is rounded to a whole number of pixels, at least 1 pixel unless it is 0. Writing `0.5` is 1 pixel on a Pixel 6 (1 dp is 2.625 pixels).
- The color of the border is [`strokeColor`](strokecolor.md); to draw it dashed, use [`strokeDashWidth`](strokedashwidth.md) and [`strokeDashGap`](strokedashgap.md).
- When [`shape`](shape.md) is `'line'`, that line is drawn with the border.

### Invalid values

- Not a finite number: throws `TypeError`, for example `strokeWidth: expected a finite number, got "x"`.
- A negative number: throws `RangeError`, for example `strokeWidth: expected a number not less than 0, got -1`.
- After a throw the value doesn't change. A number in a string is converted as usual.

## Examples

```js
const input = new GradientDrawable();
input.color = '#ffffff';
input.cornerRadius = 6;
input.strokeWidth = 1;
input.strokeColor = '#cccccc';
console.log(input.strokeWidth, input.strokeColor);
```

**Result**: The console prints `1 #cccccc`. A white background, 6 dp rounded corners and a 1 dp light gray border all around, which suits the background of an input field.

## Corresponding Android API

The first parameter of `GradientDrawable.setStroke(int width, int color, float dashWidth, float dashGap)`. Java sets four things at once; here it is split into four properties, `strokeWidth`, `strokeColor`, `strokeDashWidth` and `strokeDashGap`, so changing one doesn't mean writing the other three again. Java takes pixels; here it is dp.

## See also

- [`strokeColor`](strokecolor.md): the color of the border
- [`strokeDashWidth`](strokedashwidth.md): draw it dashed
