---
type: reference
native: android.graphics.Shader
---

# `Shader`

**`Shader`** is the abstract base class for paint shaders assigned to [`Paint.shader`](paint.md) to fill or stroke geometry with gradients, bitmap textures, or composed shaders.

`new Shader()` throws `TypeError`. Use one of its subclasses:

| Subclass | Description |
| --- | --- |
| [`LinearGradient`](linear-gradient.md) | Linear gradient between two points |
| [`RadialGradient`](radial-gradient.md) | Radial gradient radiating from a center |
| [`SweepGradient`](sweep-gradient.md) | Angular sweep gradient around a center |
| [`BitmapShader`](bitmap-shader.md) | Tiled texture sampled from a `Bitmap` |
| [`ComposeShader`](compose-shader.md) | Combines two `Shader` instances using a Porter-Duff mode |

**Inheritance**: none.

## Constructor

None. Calling `new Shader()` throws `TypeError`.

## Instance methods

| Method | Description |
| --- | --- |
| `getLocalMatrix(localM)` | Copies the shader's local [`Matrix`](matrix.md) into `localM`; returns `false` if identity/unset |
| `setLocalMatrix(localM)` | Sets the shader's local [`Matrix`](matrix.md), or `null` to reset |

## Corresponding Android API

`android.graphics.Shader`.

## See also

- [`Paint`](paint.md)
- [`Matrix`](matrix.md)
