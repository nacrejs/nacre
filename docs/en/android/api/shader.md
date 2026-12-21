---
type: reference
native: android.graphics.Shader
---

# `Shader`

**`Shader`** is the abstract base class for paint shaders assigned to [`Paint.shader`](paint.md) for gradient or texture fills and strokes.

You can't construct `Shader` directly or extend it in JS; construct one of its subclasses:

| Subclass | Description |
| --- | --- |
| [`LinearGradient`](linear-gradient.md) | Linear gradient between two points |
| [`RadialGradient`](radial-gradient.md) | Radial gradient spreading from a center |
| [`SweepGradient`](sweep-gradient.md) | Angular sweep gradient around a center |
| [`BitmapShader`](bitmap-shader.md) | Tiled texture sampled from a `Bitmap` |

**Inheritance**: None.

## Constructor

None. Calling `new Shader()` throws `TypeError`.

## Corresponding Android API

`android.graphics.Shader`.
