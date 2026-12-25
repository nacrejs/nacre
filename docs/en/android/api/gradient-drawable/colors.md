---
type: reference
native: "android.graphics.drawable.GradientDrawable#setColors"
---

# `GradientDrawable`: `colors` property

The **`colors`** property is the gradient fill of a [`GradientDrawable`](../gradient-drawable.md): the set of colors the gradient passes through, where each color can be given a position.

## Value

`null`, or an array, written in one of two ways:

- **Colors only**: `['#ff0000', '#00ff00', '#0000ff']`. The colors are spread evenly along the gradient, the first at the start and the last at the end.
- **Colors with positions**: `[{ color: '#ff0000', offset: 0 }, { color: '#00ff00', offset: 0.2 }, { color: '#0000ff', offset: 1 }]`. `offset` is the position of this color on the gradient, 0 at the start and 1 at the end.

Only one way can be used in one array. At least two colors.

- Readable: yes. What you read back is a frozen array, with each item as you wrote it: a color is the string you wrote, and each item with a position is also a frozen object. If nothing is written in between, every read returns the same array. Changing the original array after writing it doesn't change the property.
- Writable: yes. It can be written at any time; every view using it changes with it.
- Default: `null`, no gradient.
- Writing a set of colors sets the solid color [`color`](color.md) to `null`: only one of solid color and gradient can exist. Writing `null` removes only the gradient.
- For the gradient's type, direction and center, see [`gradientType`](gradienttype.md), [`orientation`](orientation.md) and [`gradientCenterX`](gradientcenterx.md).

### Invalid values

- One color is not valid: it doesn't throw; the console prints a warning, the whole array has no effect, and the value doesn't change. For example `[Nacre] colors: "nope" is not a valid color, ignored`.
- Not an array (for example a color string): throws `TypeError`, for example `colors: expected an array, got "#000000"`.
- Fewer than two colors: throws `RangeError`, for example `colors: a gradient needs at least 2 colors, got 1`. An empty array is also this case.
- Some have positions and some don't: throws `TypeError`: `colors: either every color has an offset ({ color, offset }) or none does`.
- An item with a position is missing `color` or `offset`: throws `TypeError`, for example `colors: required member color is undefined.`.
- `offset` is not a finite number: throws `TypeError`, for example `colors: expected a finite number, got "x"`.
- `offset` is not between 0 and 1: throws `RangeError`, for example `colors: expected a number between 0 and 1, got 1.5`.
- After a throw the value doesn't change. A string in `offset` is converted as usual: `'0'` gives 0.

## Examples

```js
const bg = new GradientDrawable();
bg.colors = ['#ff9a9e', '#fad0c4'];
console.log(JSON.stringify(bg.colors), Object.isFrozen(bg.colors));
```

**Result**: The console prints `["#ff9a9e","#fad0c4"] true`. After it is put in an activity, it goes from pink to light orange, top to bottom.

```js
const bar = new GradientDrawable();
bar.orientation = 'leftRight';
bar.colors = [
  { color: '#34c759', offset: 0 },
  { color: '#34c759', offset: 0.7 },
  { color: '#e5e5ea', offset: 0.7 },
  { color: '#e5e5ea', offset: 1 },
];
```

**Effect**: The left 70% is green and the right 30% is gray, with no transition in the middle: two colors meet at the same position. It can be used to draw a progress bar.

## Corresponding Android API

`GradientDrawable.setColors(int[])` and `setColors(int[], float[])`, and `getColors()`. The two arrays are merged into one: each item is a color, or `{ color, offset }`. Java's constructor `GradientDrawable(Orientation, int[])` is written here as setting `orientation` and `colors` after creating it.

## See also

- [`color`](color.md): solid color fill
- [`gradientType`](gradienttype.md): linear, radial or sweep
- [`orientation`](orientation.md): the direction of a linear gradient
