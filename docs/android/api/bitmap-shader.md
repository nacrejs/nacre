---
type: reference
native: android.graphics.BitmapShader
---

# `BitmapShader`

**`BitmapShader`** 把一张 [`Bitmap`](bitmap.md) 当作着色器纹理平铺填充或描边几何图形，赋给 [`Paint.shader`](paint.md)。

**继承关系**：[`Shader`](shader.md) → `BitmapShader`

## 构造函数

```js
new BitmapShader(bitmap, tileX, tileY)
```

- `bitmap`：[`Bitmap`](bitmap.md) 实例。
- `tileX`、`tileY`：横向与纵向平铺模式（`ShaderTileMode`）：`'clamp'`、`'repeat'`、`'mirror'`，Android 12 起还支持 `'decal'`。

## 示例

```js
const bshader = new BitmapShader(bmp, 'repeat', 'repeat');
```

## 对应的 Android API

`android.graphics.BitmapShader`。

## 参见

- [`Shader`](shader.md)
- [`Bitmap`](bitmap.md)
- [`Paint`](paint.md)
