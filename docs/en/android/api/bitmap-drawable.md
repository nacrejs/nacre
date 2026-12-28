---
type: reference
native: android.graphics.drawable.BitmapDrawable
---

# `BitmapDrawable`

**`BitmapDrawable`** is a [`Drawable`](drawable.md) that draws a [`Bitmap`](bitmap.md). Assign it to [`ImageView.drawable`](image-view.md) (or `setImageDrawable()`), or use it as [`View.background`](view.md) or `foreground`.

**Inheritance**: [`Drawable`](drawable.md) → `BitmapDrawable`

See [Displaying images](../guides/images.md) for decoding and display patterns.

## Constructor

```js
new BitmapDrawable(activity, bitmap)
```

- `activity`: an [`Activity`](activity.md) instance.
- `bitmap`: a [`Bitmap`](bitmap.md) instance.

[`AImageDecoder.decodeDrawable()`](a-image-decoder.md) also returns a `BitmapDrawable` for still images.

## Instance properties

Also inherits [`Drawable`](drawable.md) properties such as `alpha` and `colorFilter`.

| Property | Description |
| --- | --- |
| `bitmap` | The [`Bitmap`](bitmap.md) drawn by this drawable, or `null` |
| `gravity` | Gravity bitmask (from `Gravity` constants) controlling alignment when not stretched |
| `tileModeX` | Horizontal tile mode (`ShaderTileMode`): `'clamp'`, `'repeat'`, `'mirror'`, or `'decal'` (Android 12+) |
| `tileModeY` | Vertical tile mode (`ShaderTileMode`) |

## Instance methods

| Method | Description |
| --- | --- |
| `hasAntiAlias()` / `setAntiAlias(aa)` | Gets or sets edge anti-aliasing |
| `isFilterBitmap()` / `setFilterBitmap(filter)` | Gets or sets bilinear filtering when scaling |

## Examples

```js
const bmp = await AImageDecoder.decodeBitmap('images/halves.png');
const bd = new BitmapDrawable(activity, bmp);
imageView.setImageDrawable(bd);
```

## Corresponding Android API

`android.graphics.drawable.BitmapDrawable`.

## See also

- [`Bitmap`](bitmap.md)
- [`Drawable`](drawable.md)
- [`ImageView`](image-view.md)
- [`AImageDecoder`](a-image-decoder.md)
- [Displaying images](../guides/images.md)
