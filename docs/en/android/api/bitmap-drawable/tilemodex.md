---
type: reference
native: "android.graphics.drawable.BitmapDrawable#setTileModeX"
---

# `BitmapDrawable`: `tileModeX` property

The **`tileModeX`** property is whether, and how, the image is repeated to fill the area horizontally when the image is smaller than the area it draws.

## Value

One of these strings, or `null`:

| Value | Effect |
| --- | --- |
| `null` | No tiling: the image is stretched to the size of the area it draws |
| `'repeat'` | Repeats the image one after another to fill the area |
| `'mirror'` | Repeats to fill the area, with each two adjacent copies mirroring each other |
| `'clamp'` | Draws the image once at its own size, and fills the remaining space on the left and right with the pixels of the image's leftmost column and the rightmost column |
| `'decal'` | Draws the image once at its own size, and the remaining space is transparent. Only from Android 12 |

- Readable: yes.
- Writable: yes.
- Default: `null`.
- It only controls the horizontal direction. For the vertical direction see [`tileModeY`](tilemodey.md).
- The image is tiled at its own size: its own size is decided by the [`density`](../bitmap/density.md) of the [`Bitmap`](../bitmap.md).
- When used on a view's [`background`](../view/background.md), the area it draws is the whole view.

### Invalid values

Writing a name that isn't in the table: no exception; the console prints a warning that lists all the names that can be used, and `tileModeX` keeps its previous value:

```
[Nacre] tileModeX has no value "tile"; expected one of: clamp / repeat / mirror / decal, ignored
```

On Android 11, `'decal'` is also a name that isn't recognized: writing it likewise prints a warning and the value stays, and the warning lists `clamp / repeat / mirror`.

## Examples

```js
const tile = await AImageDecoder.decodeBitmap('images/pattern.png');
const pattern = new BitmapDrawable(tile);
pattern.tileModeX = 'repeat';
pattern.tileModeY = 'repeat';
console.log(pattern.tileModeX);
```

**Result**: The console prints `repeat`. After `pattern` is written to a view's `background`, the image is repeated in both directions to fill the whole view.

## Corresponding Android API

`BitmapDrawable.setTileModeX(Shader.TileMode)` and `getTileModeX()`. `Shader.TileMode.REPEAT` is written `'repeat'`, and so on; `null`, like Java's `null`, means no tiling. Java's `setTileModeXY(x, y)` is written as assigning to `tileModeX` and `tileModeY` separately.

## See also

- [`tileModeY`](tilemodey.md): the other direction
- [`BitmapDrawable`](../bitmap-drawable.md)
