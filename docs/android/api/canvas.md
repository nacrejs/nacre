---
type: reference
native: android.graphics.Canvas
status: partial
---

# `Canvas`

**`Canvas`** 在一块可变软件 [`Bitmap`](bitmap.md) 上做二维矢量、位图和文字绘制。坐标系和长度单位是像素（px），和 `Bitmap` 像素网格一致。

通过 `Canvas` 画完后，已经把这块 `Bitmap` 包进 [`BitmapDrawable`](bitmap-drawable.md) 并显示出来的视图会自动重绘。

**继承关系**：没有父类。

## 构造函数

`new Canvas(bitmap)`

`bitmap` 必须是可变的软件 [`Bitmap`](bitmap.md)（比如 `Bitmap.createBitmap({ width, height })` 或 `bitmap.copy({ isMutable: true })`）：

- 传不可变位图抛 `DOMException`（`NoModificationAllowedError`）。
- 传 `'hardware'` 配置或已回收的 `Bitmap` 抛 `DOMException`（`InvalidStateError`）。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `width` <small>只读</small> | 目标位图宽度，px |
| `height` <small>只读</small> | 目标位图高度，px |
| `saveCount` <small>只读</small> | 当前矩阵与裁剪栈深度，初始为 `1` |

## 实例方法

目标位图一旦调用过 [`recycle()`](bitmap/recycle.md)，之后再调绘制、变换或裁剪方法会抛 `InvalidStateError`。

### 状态栈与变换

| 方法 | 说明 |
| --- | --- |
| `save()` | 保存当前变换和裁剪区，返回本次保存前的栈深 |
| `saveLayer(paint, bounds?)` | 新建离屏层；`paint` 可为 `null` |
| `restore()` | 弹出并恢复上一层保存的状态 |
| `restoreToCount(saveCount)` | 弹栈回到指定层级（必须大于等于 `1`） |
| `translate(dx, dy)` | 平移坐标系，px |
| `scale(sx, sy, options?)` | 缩放坐标系；可选 `{ px, py }` 指定中心 |
| `rotate(degrees, options?)` | 顺时针旋转（度）；可选 `{ px, py }` 指定枢轴 |
| `skew(sx, sy)` | 错切变换 |

### 裁剪

| 方法 | 说明 |
| --- | --- |
| `clipRect(rect)` | 将当前裁剪区与矩形 `{ left, top, right, bottom }` 求交 |
| `clipOutRect(rect)` | 从当前裁剪区中挖去该矩形 |
| `clipPath(path)` | 将当前裁剪区与 [`Path`](path.md) 求交 |
| `clipOutPath(path)` | 从当前裁剪区中挖去该 `Path` |

### 绘制

| 方法 | 说明 |
| --- | --- |
| `drawColor(color, options?)` | 用 CSS 颜色填满当前裁剪区；可选 `{ mode }` 指定混合模式 |
| `drawPoint(x, y, paint)` | 按 [`Paint`](paint.md) 画一个点 |
| `drawLine(startX, startY, stopX, stopY, paint)` | 画线段 |
| `drawRect(rect, paint)` | 画矩形 `{ left, top, right, bottom }` |
| `drawRoundRect(rect, rx, ry, paint)` | 画圆角矩形 |
| `drawCircle(cx, cy, radius, paint)` | 画圆 |
| `drawOval(rect, paint)` | 画矩形内接椭圆 |
| `drawArc(rect, startAngle, sweepAngle, useCenter, paint)` | 画圆弧或扇形（度，0° 在 3 点钟方向顺时针） |
| `drawPath(path, paint)` | 画 [`Path`](path.md) |
| `drawBitmap(bitmap, left, top, paint?)` | 画软件 `Bitmap`（`'hardware'` 或已回收会抛 `InvalidStateError`） |
| `drawBitmapRect(bitmap, src, dst, paint?)` | 从 `src`（`{ x, y, width, height }` 或 `null`）缩放到 `dst` |
| `drawText(text, x, y, paint)` | 在基线位置 `(x, y)` 画文字 |
| `drawTextOnPath(text, path, paint, options?)` | 沿着 `Path` 排布画文字；可选 `{ hOffset, vOffset }` |

## 示例

```js
const bmp = Bitmap.createBitmap({ width: 120, height: 120 });
const canvas = new Canvas(bmp);
const paint = new Paint();
paint.isAntiAlias = true;
paint.color = '#1976d2';
canvas.drawCircle(60, 60, 48, paint);

const view = new ImageView();
view.drawable = new BitmapDrawable(bmp);
```

## 对应的 Android API

`android.graphics.Canvas`。

## 参见

- [`Bitmap`](bitmap.md)
- [`Paint`](paint.md)
- [`Path`](path.md)
- [`Shader`](shader.md)
