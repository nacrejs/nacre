---
type: reference
native: "android.widget.ImageView#setColorFilter"
---

# `ImageView`: `colorFilter` property

The **`colorFilter`** property tints the image in an `ImageView` with a color: the color is blended with each pixel of the image using a blend mode. It is often used to draw a single-color icon in the color you want.

## Value

An object `{ color, mode }`, or `null`.

**`color`**

A string, the color to tint with. See [Colors](../colors.md) for how to write it. Required.

**`mode`**

A string, how the color and the image are blended. Optional; if omitted it is `'srcAtop'`. The ones in common use:

| Value | Effect |
| --- | --- |
| `'srcAtop'` | Where the image is opaque it is drawn in this color, and where it is transparent it stays transparent. The image's shape doesn't change |
| `'srcIn'` | The color shows only where the image is opaque, with the image's transparency |
| `'multiply'` | The color and the image's color are multiplied, and the result is darker. White parts become this color, and black parts stay black |
| `'screen'` | The opposite of `'multiply'`, and the result is lighter |
| `'src'` | The whole area of the image is drawn in this color, whatever the image was |
| `'dst'` | No tint, only the image is shown |

All values: `'clear'`, `'src'`, `'dst'`, `'srcOver'`, `'dstOver'`, `'srcIn'`, `'dstIn'`, `'srcOut'`, `'dstOut'`, `'srcAtop'`, `'dstAtop'`, `'xor'`, `'darken'`, `'lighten'`, `'multiply'`, `'screen'`, `'add'`, `'overlay'`. These are the Porter-Duff compositing modes and a few blend modes: "src" is the tint color and "dst" is the image.

- Readable: yes. What you read back is a frozen object; `color` is the string you wrote, as is, and when `mode` wasn't written `'srcAtop'` is filled in. When it hasn't been changed you get the same object every time.
- Writable: yes. It can be written while the view is free.
- Default: `null`, no tint.
- Write `null` to remove the tint.
- It only affects the [`drawable`](drawable.md), not the view's background.
- When one animated image is used in several `ImageView`s, each `ImageView`'s `colorFilter` is independent.

### Invalid values

- `color` isn't a valid color: no exception; the console prints a warning and `colorFilter` keeps its previous value, for example `[Nacre] colorFilter: "#GGG" is not a valid color, ignored`.
- `mode` is a name that isn't recognized: likewise a warning is printed and the value stays, and the warning lists all the names that can be used, for example `[Nacre] colorFilter.mode has no value "tint"; expected one of: clear / src / dst / srcOver / dstOver / srcIn / dstIn / srcOut / dstOut / srcAtop / dstAtop / xor / darken / lighten / multiply / screen / add / overlay, ignored`.
- `color` is missing: throws `TypeError`, `colorFilter: required member color is undefined.`.
- Neither an object nor `null` (for example just a color string `'#ff0000'`): throws `TypeError`, `colorFilter: expected an object { color, mode } or null, got "#ff0000"`.
- After a throw the value doesn't change. `undefined` is the same as `null`.

## Examples

```js
const icon = new ImageView();
icon.colorFilter = { color: '#FF0000' };
console.log(JSON.stringify(icon.colorFilter));
```

**Result**: The console prints `{"color":"#FF0000","mode":"srcAtop"}`. After being put in an activity and showing an icon, the opaque parts of the icon are drawn in red.

```js
const photo = new ImageView();
photo.colorFilter = { color: 'rgba(0, 0, 255, 0.5)', mode: 'multiply' };
photo.colorFilter = null;
console.log(photo.colorFilter);
```

**Result**: The console prints `null`. The tint is removed.

## Corresponding Android API

`ImageView.setColorFilter(int color, PorterDuff.Mode mode)`, `setColorFilter(int color)` and `clearColorFilter()` are combined into this one property. `PorterDuff.Mode.SRC_ATOP` is written `'srcAtop'`, and so on. Java's one-argument `setColorFilter(color)` corresponds to writing only `color`.

## See also

- [Colors](../colors.md): how to write a color
- [`imageAlpha`](imagealpha.md): the opacity of the image
- [Showing images](../../guides/images.md)
