---
type: reference
native: "android.graphics.drawable.GradientDrawable#setCornerRadius"
---

# `GradientDrawable`: `cornerRadius` property

The **`cornerRadius`** property is the corner radius of the four corners of the rectangle, in [dp](../units.md). All four corners are the same.

## Value

A number, in dp, 0 or greater, which can be fractional.

- Readable: yes.
- Writable: yes. It can be written at any time; every view using it changes with it.
- Default: `0`, square corners.
- Writing it sets [`cornerRadii`](cornerradii.md) to `null`: all four corners use this radius.
- When `cornerRadii` is not `null`, `cornerRadii` is what is used; this value has no effect but is kept, and is used again when `cornerRadii` goes back to `null`.
- When the radius is at least half the view's height, the two ends of the short side are semicircles, which suits capsule-shaped buttons.
- It only has an effect on a rectangle ([`shape`](shape.md) is `'rectangle'`).
- Only the background has rounded corners; the content inside the view (images, child views) is still square. To round the content too, write [`clipToOutline`](../view/cliptooutline.md) on the view.

### Invalid values

- Not a finite number: throws `TypeError`, for example `cornerRadius: expected a finite number, got "x"`.
- A negative number: throws `RangeError`, for example `cornerRadius: expected a number not less than 0, got -1`.
- After a throw the value doesn't change. A number in a string is converted as usual.

## Examples

```js
const card = new GradientDrawable();
card.color = '#ffffff';
card.cornerRadius = 12;
console.log(card.cornerRadius, card.cornerRadii);
```

**Result**: The console prints `12 null`. All four corners have 12 dp rounded corners.

```js
const pill = new TextView();
pill.text = 'Buy now';
pill.layout = { height: 40 };
pill.paddingStart = 20;
pill.paddingEnd = 20;
pill.gravity = ['centerVertical'];
const bg = new GradientDrawable();
bg.color = '#ff6b00';
bg.cornerRadius = 20;
pill.background = bg;
```

**Effect**: After it is put in an activity, it is an orange button 40 dp high with semicircular ends.

## Corresponding Android API

`GradientDrawable.setCornerRadius(float)` and `getCornerRadius()`. Java takes pixels; here it is dp.

## See also

- [`cornerRadii`](cornerradii.md): set each corner separately
- [`View`: `clipToOutline`](../view/cliptooutline.md): clip the content to the rounded corners too
