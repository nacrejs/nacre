---
type: reference
native: android.graphics.ComposeShader
---

# `ComposeShader`

**`ComposeShader`** 按指定的 Porter-Duff 混合模式将两个 [`Shader`](shader.md) 合成为一个新的着色器，赋给 [`Paint.shader`](paint.md)。

**继承关系**：[`Shader`](shader.md) → `ComposeShader`

## 构造函数

```js
new ComposeShader(shaderA, shaderB, mode)
```

- `shaderA`、`shaderB`：两个 [`Shader`](shader.md) 实例。
- `mode`：Porter-Duff 混合模式（`PorterDuffMode`）：`'add'`、`'clear'`、`'darken'`、`'dst'`、`'dstAtop'`、`'dstIn'`、`'dstOut'`、`'dstOver'`、`'lighten'`、`'multiply'`、`'overlay'`、`'screen'`、`'src'`、`'srcAtop'`、`'srcIn'`、`'srcOut'`、`'srcOver'`、`'xor'`。

## 示例

```js
const bshader = new BitmapShader(bmp, 'repeat', 'repeat');
const lg = new LinearGradient(0, 0, 100, 100, [Color.RED, Color.BLUE], null, 'clamp');
const composed = new ComposeShader(bshader, lg, 'multiply');
```

## 对应的 Android API

`android.graphics.ComposeShader`。

## 参见

- [`Shader`](shader.md)
- [`Paint`](paint.md)
