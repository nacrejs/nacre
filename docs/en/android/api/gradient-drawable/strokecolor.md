---
type: reference
native: "android.graphics.drawable.GradientDrawable#setStroke"
---

# `GradientDrawable`: `strokeColor` property

The **`strokeColor`** property is the color of the shape's border.

## Value

A [color](../colors.md) string.

- Readable: yes. What you read back is the string you wrote, with spaces and case unchanged.
- Writable: yes. It can be written at any time; every view using it changes with it.
- Default: `'#000000'`, black.
- When [`strokeWidth`](strokewidth.md) is 0 there is no border, and this color has no effect.

### Invalid values

It doesn't throw. The console prints a warning, and the value doesn't change:

```
[Nacre] strokeColor: "black" is not a valid color, ignored
```

## Examples

```js
const selected = new GradientDrawable();
selected.cornerRadius = 8;
selected.strokeWidth = 2;
selected.strokeColor = '#3366cc';
const option = new TextView();
option.text = 'Standard delivery';
option.background = selected;
console.log(selected.strokeColor);
```

**Result**: The console prints `#3366cc`. After it is put in an activity, `option` has a 2 dp blue border with rounded corners all around, and is transparent in the middle.

## Corresponding Android API

The second parameter of `GradientDrawable.setStroke(int width, int color, …)`. The color is written as a CSS string, see [Colors](../colors.md).

## See also

- [`strokeWidth`](strokewidth.md): the thickness of the border
