---
type: reference
native: android.graphics.ComposeShader
---

# `ComposeShader`

**`ComposeShader`** combines two [`Shader`](shader.md) instances using a Porter-Duff blending mode for [`Paint.shader`](paint.md).

**Inheritance**: [`Shader`](shader.md) → `ComposeShader`

## Constructor

```js
new ComposeShader(shaderA, shaderB, mode)
```

- `shaderA`, `shaderB`: two [`Shader`](shader.md) instances.
- `mode`: Porter-Duff mode (`PorterDuffMode`): `'add'`, `'clear'`, `'darken'`, `'dst'`, `'dstAtop'`, `'dstIn'`, `'dstOut'`, `'dstOver'`, `'lighten'`, `'multiply'`, `'overlay'`, `'screen'`, `'src'`, `'srcAtop'`, `'srcIn'`, `'srcOut'`, `'srcOver'`, `'xor'`.

## Examples

```js
const bshader = new BitmapShader(bmp, 'repeat', 'repeat');
const lg = new LinearGradient(0, 0, 100, 100, [Color.RED, Color.BLUE], null, 'clamp');
const composed = new ComposeShader(bshader, lg, 'multiply');
```

## Corresponding Android API

`android.graphics.ComposeShader`.

## See also

- [`Shader`](shader.md)
- [`Paint`](paint.md)
