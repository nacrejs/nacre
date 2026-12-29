---
type: reference
native: android.graphics.BitmapShader
---

# `BitmapShader`

**`BitmapShader`** uses a [`Bitmap`](bitmap.md) as a tiled texture shader for [`Paint.shader`](paint.md).

**Inheritance**: [`Shader`](shader.md) → `BitmapShader`

## Constructor

```js
new BitmapShader(bitmap, tileX, tileY)
```

- `bitmap`: a [`Bitmap`](bitmap.md) instance.
- `tileX`, `tileY`: horizontal and vertical tile modes (`ShaderTileMode`): `'clamp'`, `'repeat'`, `'mirror'`, or `'decal'` (Android 12+).

## Examples

```js
const bshader = new BitmapShader(bmp, 'repeat', 'repeat');
```

## Corresponding Android API

`android.graphics.BitmapShader`.

## See also

- [`Shader`](shader.md)
- [`Bitmap`](bitmap.md)
- [`Paint`](paint.md)
