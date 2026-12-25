---
type: reference
native: "android.graphics.drawable.BitmapDrawable#setTileModeY"
---

# `BitmapDrawable`: `tileModeY` property

The **`tileModeY`** property is whether, and how, the image is repeated to fill the area vertically when the image is smaller than the area it draws.

## Value

One of these strings, or `null`:

| Value | Effect |
| --- | --- |
| `null` | No tiling: the image is stretched to the size of the area it draws |
| `'repeat'` | Repeats the image one after another to fill the area |
| `'mirror'` | Repeats to fill the area, with each two adjacent copies mirroring each other |
| `'clamp'` | Draws the image once at its own size, and fills the remaining space on the top and bottom with the pixels of the image's top row and the bottom row |
| `'decal'` | Draws the image once at its own size, and the remaining space is transparent. Only from Android 12 |

- Readable: yes.
- Writable: yes.
- Default: `null`.
- It only controls the vertical direction. For the horizontal direction see [`tileModeX`](tilemodex.md).
- The image is tiled at its own size: its own size is decided by the [`density`](../bitmap/density.md) of the [`Bitmap`](../bitmap.md).
- When used on a view's [`background`](../view/background.md), the area it draws is the whole view.

### Invalid values

Writing a name that isn't in the table: no exception; the console prints a warning that lists all the names that can be used, and `tileModeY` keeps its previous value:

```
[Nacre] tileModeY has no value "tile"; expected one of: clamp / repeat / mirror / decal, ignored
```

On Android 11, `'decal'` is also a name that isn't recognized: writing it likewise prints a warning and the value stays, and the warning lists `clamp / repeat / mirror`.

## Examples

```js
const tile = await AImageDecoder.decodeBitmap('images/pattern.png');
const pattern = new BitmapDrawable(tile);
pattern.tileModeX = 'repeat';
pattern.tileModeY = 'repeat';
console.log(pattern.tileModeY);
```

**Result**: The console prints `repeat`. After `pattern` is written to a view's `background`, the image is repeated in both directions to fill the whole view.

## Corresponding Android API

`BitmapDrawable.setTileModeY(Shader.TileMode)` and `getTileModeY()`. `Shader.TileMode.REPEAT` is written `'repeat'`, and so on; `null`, like Java's `null`, means no tiling. Java's `setTileModeXY(x, y)` is written as assigning to `tileModeX` and `tileModeY` separately.

## See also

- [`tileModeX`](tilemodex.md): the other direction
- [`BitmapDrawable`](../bitmap-drawable.md)
