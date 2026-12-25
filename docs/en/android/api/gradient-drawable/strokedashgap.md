---
type: reference
native: "android.graphics.drawable.GradientDrawable#setStroke"
---

# `GradientDrawable`: `strokeDashGap` property

The **`strokeDashGap`** property is the gap between dashes in a dashed border, in [dp](../units.md). The length of each dash is [`strokeDashWidth`](strokedashwidth.md).

## Value

A number, in dp, 0 or greater, which can be fractional.

- Readable: yes.
- Writable: yes. It can be written at any time; every view using it changes with it.
- Default: `0`.
- When `strokeDashWidth` is 0 the border is solid, and this value has no effect.

### Invalid values

- Not a finite number: throws `TypeError`, for example `strokeDashGap: expected a finite number, got "x"`.
- A negative number: throws `RangeError`, for example `strokeDashGap: expected a number not less than 0, got -1`.
- After a throw the value doesn't change.

## Examples

```js
const dotted = new GradientDrawable();
dotted.strokeWidth = 2;
dotted.strokeColor = '#ff9500';
dotted.strokeDashWidth = 2;
dotted.strokeDashGap = 3;
console.log(dotted.strokeDashGap);
```

**Result**: The console prints `3`. The border is a series of short orange dashes of 2 dp, one every 3 dp, which looks like a dotted line.

## Corresponding Android API

The fourth parameter of `GradientDrawable.setStroke(int width, int color, float dashWidth, float dashGap)`. Java takes pixels; here it is dp.

## See also

- [`strokeDashWidth`](strokedashwidth.md): the length of each dash
