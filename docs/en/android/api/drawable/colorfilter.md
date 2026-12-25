---
type: reference
native: "android.graphics.drawable.Drawable#setColorFilter"
---

# `Drawable`: `colorFilter` property

The **`colorFilter`** property tints what a [`Drawable`](../drawable.md) draws with a color: the color is blended with each of its pixels using a blend mode. It is often used to draw a single-color icon in the color you want. Every `Drawable` has it: [`ColorDrawable`](../color-drawable.md), [`GradientDrawable`](../gradient-drawable.md), [`RippleDrawable`](../ripple-drawable.md), [`BitmapDrawable`](../bitmap-drawable.md), [`AnimatedImageDrawable`](../animated-image-drawable.md).

## Value

An object `{ color, mode }`, or `null`.

**`color`**

A string, the color to tint with. See [Colors](../colors.md) for how to write it. Required.

**`mode`**

A string, how the color and what the `Drawable` draws are blended. Optional; if omitted it is `'srcAtop'`. The ones in common use:

| Value | Effect |
| --- | --- |
| `'srcAtop'` | Opaque parts are drawn in this color, and transparent parts stay transparent. The shape doesn't change |
| `'srcIn'` | The color shows only where it was opaque, with the original transparency |
| `'multiply'` | The color and the original color are multiplied, and the result is darker. White parts become this color, and black parts stay black |
| `'screen'` | The opposite of `'multiply'`, and the result is lighter |
| `'src'` | The whole area is drawn in this color, whatever was drawn there |
| `'dst'` | No tint; drawn as is |

All values: `'clear'`, `'src'`, `'dst'`, `'srcOver'`, `'dstOver'`, `'srcIn'`, `'dstIn'`, `'srcOut'`, `'dstOut'`, `'srcAtop'`, `'dstAtop'`, `'xor'`, `'darken'`, `'lighten'`, `'multiply'`, `'screen'`, `'add'`, `'overlay'`. These are the Porter-Duff compositing modes and a few blend modes: "src" is the tint color and "dst" is what the `Drawable` originally draws.

- Readable: yes. What you read back is a frozen object; `color` is the string you wrote, as is, and when `mode` wasn't written `'srcAtop'` is filled in. When it hasn't been changed you get the same object every time.
- Writable: yes. It can be written at any time, whether or not the `Drawable` is used on a view.
- Default: `null`, no tint.
- Write `null` to remove the tint. `undefined` is the same as `null`.
- When one `Drawable` is used on several views, every view is tinted by it, and when it changes every view changes with it. To tint only one [`ImageView`](../image-view.md), use that `ImageView`'s [`colorFilter`](../image-view/colorfilter.md).
- When an `ImageView`'s own `colorFilter` isn't `null`, the image in that `ImageView` is tinted with the `ImageView`'s, and this property of the `Drawable` has no effect.
- For example, a red `ColorDrawable` with `{ color: '#00ff00', mode: 'srcIn' }` is drawn green, and drawn red again after writing `null`.

### Invalid values

- `color` isn't a valid color: no exception; the console prints a warning and `colorFilter` keeps its previous value, for example `[Nacre] colorFilter: "#GGG" is not a valid color, ignored`.
- `mode` is a name that isn't recognized: likewise a warning is printed and the value stays, and the warning lists all the names that can be used, for example `[Nacre] colorFilter.mode has no value "tint"; expected one of: clear / src / dst / srcOver / dstOver / srcIn / dstIn / srcOut / dstOut / srcAtop / dstAtop / xor / darken / lighten / multiply / screen / add / overlay, ignored`.
- `color` is missing: throws `TypeError`, `colorFilter: required member color is undefined.`.
- Neither an object nor `null` (for example just a color string `'#ff0000'`): throws `TypeError`, `colorFilter: expected an object { color, mode } or null, got "#ff0000"`.
- After a throw the value doesn't change.

## Examples

```js
const paint = new ColorDrawable('#ff0000');
paint.colorFilter = { color: '#00ff00', mode: 'srcIn' };
console.log(JSON.stringify(paint.colorFilter));
```

**Result**: The console prints `{"color":"#00ff00","mode":"srcIn"}`. Used as a view's background, `paint` is drawn green.

```js
async function starIcons() {
  // The file is at assets/images/star.png in the project
  const bitmap = await AImageDecoder.decodeBitmap('images/star.png');
  const star = new BitmapDrawable(bitmap);
  star.colorFilter = { color: '#ffb300' };
  const first = new ImageView();
  const second = new ImageView();
  first.drawable = star;
  second.drawable = star;
  console.log(star.colorFilter?.mode);
}
starIcons();
```

**Effect**: The console prints `srcAtop`. After `first` and `second` are put in an activity, the opaque parts of both stars are drawn amber.

## Corresponding Android API

`Drawable.setColorFilter(ColorFilter)` with a `PorterDuffColorFilter`, and `getColorFilter()`. `new PorterDuffColorFilter(color, PorterDuff.Mode.SRC_IN)` is written `{ color, mode: 'srcIn' }`, and the other modes likewise; `setColorFilter(null)` is written `null`. What reads back is `{ color, mode }`, not a `ColorFilter` object.

## See also

- [`ImageView`: `colorFilter`](../image-view/colorfilter.md): tint only one `ImageView`
- [`alpha`](alpha.md): the opacity of the whole `Drawable`
- [Colors](../colors.md): how to write a color
