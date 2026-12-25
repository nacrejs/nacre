---
type: reference
native: "android.view.View#setClipBounds"
---

# `View`: `clipBounds` property

The **`clipBounds`** property is the area the view draws in: the view only draws what is inside this rectangle, and nothing outside it. The background, the content and the child views are all clipped to it.

## Value

A rectangle `{ x, y, width, height }`, or `null`. In [dp](../units.md), relative to the view's top-left corner.

**`x`**, **`y`**

Numbers, the position of the rectangle's top-left corner. They can be negative and fractional.

**`width`**, **`height`**

Numbers, the rectangle's width and height. They can't be negative.

- Readable: yes. What you read back is a frozen object holding the four numbers you wrote.
- Writable: yes. It can be written while the view is free, and takes effect once the view is put in an activity.
- Default: `null`, the whole view is drawn.
- Write `null` to remove the clipping. `undefined` is the same as `null`.
- Only JS changes it, so there is no change event.
- Measured: for a view whose background is solid red, after `clipBounds` is written as its left half, the right half is no longer drawn red.
- It only affects where the view draws: the view's size and layout don't change. Touches on the clipped part still arrive.
- The rectangle is fixed numbers and doesn't follow the view when its size changes.

### Invalid values

It throws, and the value doesn't change:

- Neither an object nor `null` (a number, for example): throws `TypeError`, `clipBounds: expected an object { x, y, width, height }, got 5`.
- A key is missing: throws `TypeError`, for example `clipBounds: height is required`.
- A key isn't a finite number: throws `TypeError`, for example `clipBounds.x: expected a finite number, got "a"`. A number in a string is converted as usual.
- The width or height is negative: throws `RangeError`, for example `clipBounds: height -1 is negative`.

## Examples

```js
const banner = new View();
banner.layout = { width: 200, height: 100 };
banner.background = new ColorDrawable('#ff0000');
banner.clipBounds = { x: 0, y: 0, width: 100, height: 100 };
console.log(JSON.stringify(banner.clipBounds));
```

**Result**: The console prints `{"x":0,"y":0,"width":100,"height":100}`. After `banner` is put in an activity, only its left half is drawn red; the right half isn't drawn, and whatever is behind it shows.

```js
const progress = 0.3;
const bar = new View();
bar.layout = { width: 300, height: 8 };
bar.background = new ColorDrawable('#34c759');
bar.clipBounds = { x: 0, y: 0, width: 300 * progress, height: 8 };
```

**Effect**: After `bar` is put in an activity, only the left 90 dp of the green progress bar shows. When the progress changes, rewrite `clipBounds` from the new progress.

## Corresponding Android API

`View.setClipBounds(Rect)` and `getClipBounds()`. Java's `Rect` is four edges, left, top, right and bottom, in pixels; here it is `{ x, y, width, height }` in dp. `setClipBounds(null)` is written `null`.

## See also

- [`clipToOutline`](cliptooutline.md): clip to the outline, for rounded corners for example
- [`frame`](frame.md): the view's size after layout
- [Units](../units.md): dp
