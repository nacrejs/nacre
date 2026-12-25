---
type: reference
native: "android.graphics.drawable.BitmapDrawable#setGravity"
---

# `BitmapDrawable`: `gravity` property

The **`gravity`** property says where the image goes in the area it is drawn in: stretched to fill it, or at its own size against an edge or centered.

## Value

An array of strings. Each direction takes at most one name, and you can add two clipping switches:

| Direction | Name | Effect |
| --- | --- | --- |
| Horizontal | `'left'` | At its own width, against the left side, whatever the view's direction |
| Horizontal | `'right'` | At its own width, against the right side, whatever the view's direction |
| Horizontal | `'start'` | At its own width, against the starting side. The left side when the view lays out left to right |
| Horizontal | `'end'` | At its own width, against the ending side. The right side when the view lays out left to right |
| Horizontal | `'centerHorizontal'` | At its own width, centered horizontally |
| Horizontal | `'fillHorizontal'` | Stretched horizontally to the width of the area |
| Vertical | `'top'` | At its own height, against the top |
| Vertical | `'bottom'` | At its own height, against the bottom |
| Vertical | `'centerVertical'` | At its own height, centered vertically |
| Vertical | `'fillVertical'` | Stretched vertically to the height of the area |
| Clipping | `'clipHorizontal'` | When the image is wider than the area, the parts beyond the left and right edges are clipped |
| Clipping | `'clipVertical'` | When the image is taller than the area, the parts beyond the top and bottom edges are clipped |

- Readable: yes. What you read back is a frozen copy of the array you wrote, in the same order. Changing the original array after writing doesn't change `gravity`.
- Writable: yes. It can be written at any time, whether or not the `BitmapDrawable` is used on a view.
- Default: `['fillHorizontal', 'fillVertical']`: the image is stretched to the size of the area.
- When only one direction is written, the other direction is at the image's own size, against the left or the top.
- The image's own size is decided by the [`density`](../bitmap/density.md) of the [`Bitmap`](../bitmap.md).
- Used as a view's [`background`](../view/background.md), the area is the whole view. Used as the `drawable` of an [`ImageView`](../image-view.md), the area is the image's own size unless [`scaleType`](../image-view/scaletype.md) is `'fitXY'`, and `gravity` has no visible effect.
- When either [`tileModeX`](tilemodex.md) or [`tileModeY`](tilemodey.md) isn't `null` (tiling), `gravity` is ignored.
- Only JS changes it, so there is no change event.

### Invalid values

The whole assignment has no effect, and the value doesn't change:

- An unrecognized name (including `'center'` and `'fill'`) prints a warning, for example `[Nacre] gravity has no value "center"; expected one of: left / right / centerHorizontal / fillHorizontal / start / end / top / bottom / centerVertical / fillVertical / clipHorizontal / clipVertical, ignored`. To center in both directions, write `['centerHorizontal', 'centerVertical']`.
- Two names written for the same direction print a warning, for example `[Nacre] gravity: "top" and "bottom" are both vertical; give at most one per direction, ignored`.
- Not an array (writing only `'center'`, for example): throws `TypeError`, `gravity: expected an array of gravity names, got "center"`.

## Examples

```js
async function splashBackground() {
  // The file is at assets/images/logo.png in the project
  const bitmap = await AImageDecoder.decodeBitmap('images/logo.png');
  bitmap.density = 160;
  const logo = new BitmapDrawable(bitmap);
  logo.gravity = ['centerHorizontal', 'centerVertical'];
  const splash = new FrameLayout();
  splash.background = logo;
  console.log(logo.gravity.join(', '));
  return splash;
}
splashBackground();
```

**Effect**: The console prints `centerHorizontal, centerVertical`. After `splash` is put in an activity, the logo is drawn in the center of the background at 1 dp per pixel, not stretched.

## Corresponding Android API

`BitmapDrawable.setGravity(int)` and `getGravity()`. Java's bitmask `Gravity.CENTER_HORIZONTAL | Gravity.BOTTOM` is written here as the array `['centerHorizontal', 'bottom']`; `Gravity.CENTER` is written `['centerHorizontal', 'centerVertical']`, and the default `Gravity.FILL` is written `['fillHorizontal', 'fillVertical']`. `Gravity.LEFT` and `Gravity.RIGHT` are written `'left'` and `'right'`, and `Gravity.START` and `Gravity.END` are written `'start'` and `'end'`.

## See also

- [`tileModeX`](tilemodex.md), [`tileModeY`](tilemodey.md): tiling
- [`TextView`: `gravity`](../text-view/gravity.md): the same names, in an array written the same way
- [Enums](../enums.md#choosing-several-at-once-an-array-of-strings): the rules for arrays
