---
type: reference
native: android.graphics.Canvas
---

# `Canvas`

**`Canvas`** 用于在可变 [`Bitmap`](bitmap.md) 上执行二维矢量图形、位图和文字绘制，坐标系和长度单位均为像素（px）。

**继承关系**：没有父类。

## 构造函数

```js
new Canvas()
new Canvas(bitmap)
```

- 无参创建一个未绑定目标位图的 `Canvas`，可通过 `setBitmap()` 绑定。
- 传入可变软件 [`Bitmap`](bitmap.md)（例如由 `Bitmap.createBitmap()` 或 `bitmap.copy(..., true)` 创建）。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `width` <small>只读</small> | 目标位图宽度，px |
| `height` <small>只读</small> | 目标位图高度，px |
| `density` | 画布密度 |
| `saveCount` <small>只读</small> | 当前状态栈深度，初始为 `1` |

## 实例方法

### 目标位图、状态栈与变换

| 方法 | 说明 |
| --- | --- |
| `setBitmap(bitmap)` | 绑定或解除绑定目标 [`Bitmap`](bitmap.md)（传 `null` 解除） |
| `save()` | 保存当前变换和裁剪区，返回保存前的栈深 |
| `restore()` | 弹出并恢复上一层保存的状态 |
| `restoreToCount(saveCount)` | 弹栈回到指定层级 |
| `translate(dx, dy)` | 平移坐标系，px |
| `scale(sx, sy)` / `scale(sx, sy, px, py)` | 缩放坐标系（可选指定中心点 `(px, py)`） |
| `rotate(degrees)` / `rotate(degrees, px, py)` | 顺时针旋转（度，可选指定枢轴 `(px, py)`） |
| `skew(sx, sy)` | 错切变换 |
| `concat(matrix)` | 左乘一个 [`Matrix`](matrix.md)（传 `null` 无效果） |
| `setMatrix(matrix)` | 替换当前变换矩阵为 [`Matrix`](matrix.md)（传 `null` 重置为单位矩阵） |

### 裁剪

| 方法 | 说明 |
| --- | --- |
| `clipRect(rect)` / `clipRect(left, top, right, bottom)` | 将裁剪区与 [`Rect`](rect.md)、[`RectF`](rect-f.md) 或四边坐标求交，返回是否仍非空 |
| `clipOutRect(rect)` / `clipOutRect(left, top, right, bottom)` | 从裁剪区中挖去指定矩形，返回是否仍非空 |
| `clipPath(path)` | 将裁剪区与 [`Path`](path.md) 求交 |
| `clipOutPath(path)` | 从裁剪区中挖去指定 `Path` |

### 绘制

| 方法 | 说明 |
| --- | --- |
| `drawColor(color)` | 用 32 位 ARGB 整数颜色填满当前裁剪区 |
| `drawARGB(a, r, g, b)` | 用 `0..255` ARGB 分量填满当前裁剪区 |
| `drawRGB(r, g, b)` | 用 `0..255` RGB 分量（alpha 为 `255`）填满当前裁剪区 |
| `drawPaint(paint)` | 用 [`Paint`](paint.md) 填满当前裁剪区 |
| `drawPoint(x, y, paint)` | 画一个点 |
| `drawLine(startX, startY, stopX, stopY, paint)` | 画线段 |
| `drawRect(rect, paint)` / `drawRect(left, top, right, bottom, paint)` | 画矩形（接收 [`Rect`](rect.md)、[`RectF`](rect-f.md) 或四边坐标） |
| `drawRoundRect(left, top, right, bottom, rx, ry, paint)` | 画圆角矩形 |
| `drawOval(left, top, right, bottom, paint)` | 画内接椭圆 |
| `drawCircle(cx, cy, radius, paint)` | 画圆 |
| `drawArc(left, top, right, bottom, startAngle, sweepAngle, useCenter, paint)` | 画圆弧或扇形（度，0° 在 3 点钟方向顺时针） |
| `drawPath(path, paint)` | 画 [`Path`](path.md) |
| `drawBitmap(bitmap, left, top, paint?)` | 在 `(left, top)` 处绘制 `Bitmap` |
| `drawBitmap(bitmap, matrix, paint?)` | 按 [`Matrix`](matrix.md) 变换绘制 `Bitmap` |
| `drawBitmap(bitmap, src, dst, paint?)` | 从 `src`（[`Rect`](rect.md) 或 `null`）绘制并缩放到 `dst`（[`Rect`](rect.md) 或 [`RectF`](rect-f.md)） |
| `drawText(text, x, y, paint)` | 在基线位置 `(x, y)` 绘制文本 |

## 示例

```js
const bmp = Bitmap.createBitmap(64, 64, 'argb8888');
const canvas = new Canvas(bmp);
canvas.drawColor(Color.WHITE);

const paint = new Paint(Paint.ANTI_ALIAS_FLAG);
paint.color = Color.RED;
canvas.drawRect(0, 0, 32, 32, paint);
```

## 对应的 Android API

`android.graphics.Canvas`。

## 参见

- [`Bitmap`](bitmap.md)
- [`Paint`](paint.md)
- [`Path`](path.md)
- [`Matrix`](matrix.md)
- [`Rect`](rect.md)、[`RectF`](rect-f.md)
