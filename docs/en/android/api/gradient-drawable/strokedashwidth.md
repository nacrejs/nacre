---
type: reference
native: "android.graphics.drawable.GradientDrawable#setStroke"
---

# `GradientDrawable`: `strokeDashWidth` property

The **`strokeDashWidth`** property makes the border a dashed line: it is the length of each solid dash, in [dp](../units.md). The gap between dashes is [`strokeDashGap`](strokedashgap.md).

## Value

A number, in dp, 0 or greater, which can be fractional.

- Readable: yes.
- Writable: yes. It can be written at any time; every view using it changes with it.
- Default: `0`, a solid line.
- When it isn't 0 the border is dashed. When [`strokeWidth`](strokewidth.md) is 0 there is no border, and this value has no effect.

### Invalid values

- Not a finite number: throws `TypeError`, for example `strokeDashWidth: expected a finite number, got "x"`.
- A negative number: throws `RangeError`, for example `strokeDashWidth: expected a number not less than 0, got -1`.
- After a throw the value doesn't change.

## Examples

```js
const dropZone = new GradientDrawable();
dropZone.cornerRadius = 12;
dropZone.strokeWidth = 1.5;
dropZone.strokeColor = '#999999';
dropZone.strokeDashWidth = 6;
dropZone.strokeDashGap = 4;
console.log(dropZone.strokeDashWidth, dropZone.strokeDashGap);
```

**Result**: The console prints `6 4`. The border is a gray dashed line: 6 dp per dash, with 4 dp between.

## Corresponding Android API

The third parameter of `GradientDrawable.setStroke(int width, int color, float dashWidth, float dashGap)`. Java takes pixels; here it is dp.

## See also

- [`strokeDashGap`](strokedashgap.md): the gap between dashes
- [`strokeWidth`](strokewidth.md)
