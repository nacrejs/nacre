---
type: reference
native: "android.graphics.drawable.RippleDrawable#setRadius"
---

# `RippleDrawable`: `radius` property

The **`radius`** property is the maximum radius the ripple spreads to, in [dp](../units.md).

## Value

A number, in dp, 0 or greater, which can be fractional; or `null`.

- Readable: yes.
- Writable: yes. It can be written at any time; every view using it changes with it.
- Default: `null`: the radius is decided by the size of the view, and the ripple can cover the whole area.
- When handed to the system it is rounded to a whole number of pixels, at least 1 pixel unless it is 0.

### Invalid values

- Not a finite number: throws `TypeError`, for example `radius: expected a finite number, got "auto"`. For "by the size of the view", write `null`, not `'auto'`.
- A negative number: throws `RangeError`, for example `radius: expected a number not less than 0, got -1`.
- After a throw the value doesn't change. `undefined` gives `null`.

## Examples

```js
const iconRipple = new RippleDrawable('#00000030');
iconRipple.radius = 24;
const icon = new ImageView();
icon.layout = { width: 48, height: 48 };
icon.background = iconRipple;
console.log(iconRipple.radius);
```

**Result**: The console prints `24`. When the icon is pressed, the ripple spreads at most to 24 dp, as a circle.

## Corresponding Android API

`RippleDrawable.setRadius(int)` and `getRadius()`. Java takes pixels and uses `RippleDrawable.RADIUS_AUTO` for "by the size of the view"; here it is dp, and `null` is used.

## See also

- [`mask`](mask.md): limit the area of the ripple with a shape
