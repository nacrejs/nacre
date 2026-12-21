---
type: reference
native: android.graphics.BitmapShader
---

# `BitmapShader`

**`BitmapShader`** uses a [`Bitmap`](bitmap.md) as a tiled pattern shader for [`Paint.shader`](paint.md).

**Inheritance**: [`Shader`](shader.md) → `BitmapShader`

## Constructor

`new BitmapShader(bitmap, options?)`

- `bitmap`: A non-recycled [`Bitmap`](bitmap.md); recycled bitmaps throw `InvalidStateError`.
- `options.tileModeX` / `options.tileModeY`: Horizontal and vertical tiling modes; default `'clamp'`.

## Corresponding Android API

`android.graphics.BitmapShader`.
