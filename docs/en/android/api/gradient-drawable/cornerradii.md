---
type: reference
native: "android.graphics.drawable.GradientDrawable#setCornerRadii"
---

# `GradientDrawable`: `cornerRadii` property

The **`cornerRadii`** property sets a separate corner radius for each corner of the rectangle, in [dp](../units.md). Each corner has a horizontal and a vertical radius; when the two differ, the corner is elliptical.

## Value

`null`, or an array of exactly 8 numbers, each 0 or greater:

```
[top-left horizontal, top-left vertical, top-right horizontal, top-right vertical, bottom-right horizontal, bottom-right vertical, bottom-left horizontal, bottom-left vertical]
```

Starting at the top-left corner and going clockwise, with each corner giving horizontal first, then vertical.

- Readable: yes. What you read back is a frozen array. Changing the original array after writing it doesn't change the property.
- Writable: yes. It can be written at any time; every view using it changes with it.
- Default: `null`: all four corners use [`cornerRadius`](cornerradius.md).
- Writing `cornerRadii` doesn't change `cornerRadius`. Writing `null` goes back to the value of `cornerRadius`.
- Writing `cornerRadius` sets this property to `null`.

### Invalid values

It throws, and the value doesn't change:

- Not an array: `TypeError`, for example `cornerRadii: expected an array, got 5`.
- One item is not a finite number: `TypeError`, for example `cornerRadii: expected a finite number, got "x"`.
- A negative number: `RangeError`, for example `cornerRadii: expected a number not less than 0, got -8`.
- Not 8 items: `RangeError`, for example `cornerRadii: expected 8 values, got 3`.

`undefined` gives `null`.

## Examples

```js
const sheet = new GradientDrawable();
sheet.color = '#ffffff';
sheet.cornerRadii = [16, 16, 16, 16, 0, 0, 0, 0];
console.log(JSON.stringify(sheet.cornerRadii));
```

**Result**: The console prints `[16,16,16,16,0,0,0,0]`. The top two corners have 16 dp rounded corners and the bottom two are square, which suits a panel that slides up from the bottom.

## Corresponding Android API

`GradientDrawable.setCornerRadii(float[])` and `getCornerRadii()`. Java takes pixels; here it is dp. Java's `setCornerRadii(null)` clears the radii to 0; here, writing `null` goes back to the value of `cornerRadius`.

## See also

- [`cornerRadius`](cornerradius.md): all four corners the same
