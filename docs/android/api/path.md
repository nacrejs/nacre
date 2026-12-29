---
type: reference
native: android.graphics.Path
---

# `Path`

**`Path`** 描述由直线段、二次/三次贝塞尔曲线和几何图元构成的多轮廓二维矢量路径，坐标系为像素（px）。

**继承关系**：没有父类。

## 构造函数

```js
new Path()
new Path(src?)
```

无参或传 `null`/`undefined` 创建空路径；传入另一个 `Path` 时复制它的轮廓与填充规则。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `fillType` | 填充规则（`PathFillType`）：`'winding'`（默认）、`'evenOdd'`、`'inverseWinding'` 或 `'inverseEvenOdd'` |
| `isEmpty` <small>只读</small> | 当前路径是否没有任何线段或点 |
| `isInverseFillType` <small>只读</small> | `fillType` 是否为反向填充类型 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `reset()` | 清空轮廓（不保留旧内部缓冲，重置 `fillType`） |
| `rewind()` | 清空轮廓但复用内部缓冲，保留 `fillType` |
| `close()` | 闭合当前子轮廓 |
| `moveTo(x, y)` / `rMoveTo(dx, dy)` | 移动当前起点（绝对 / 相对） |
| `lineTo(x, y)` / `rLineTo(dx, dy)` | 连直线段（绝对 / 相对） |
| `quadTo(x1, y1, x2, y2)` / `rQuadTo(dx1, dy1, dx2, dy2)` | 二次贝塞尔曲线（绝对 / 相对） |
| `cubicTo(x1, y1, x2, y2, x3, y3)` / `rCubicTo(x1, y1, x2, y2, x3, y3)` | 三次贝塞尔曲线（绝对 / 相对） |
| `arcTo(left, top, right, bottom, startAngle, sweepAngle, forceMoveTo)` / `arcTo(oval, startAngle, sweepAngle, forceMoveTo)` | 连接圆弧段（`oval` 为 [`RectF`](rect-f.md)） |
| `addRect(left, top, right, bottom, dir)` / `addRect(rect, dir)` | 按方向 `dir`（`'cw'` 或 `'ccw'`）加入矩形（`rect` 为 [`RectF`](rect-f.md)） |
| `addRoundRect(left, top, right, bottom, rx, ry, dir)` / `addRoundRect(rect, rx, ry, dir)` | 加入圆角矩形（`rx`、`ry` 为圆角半径，px） |
| `addOval(left, top, right, bottom, dir)` / `addOval(oval, dir)` | 加入椭圆 |
| `addCircle(x, y, radius, dir)` | 加入圆 |
| `addArc(left, top, right, bottom, startAngle, sweepAngle)` / `addArc(oval, startAngle, sweepAngle)` | 作为新轮廓加入一段圆弧 |
| `addPath(src)` / `addPath(src, dx, dy)` / `addPath(src, matrix)` | 并入另一条 `Path`，可选平移 `(dx, dy)` 或经 [`Matrix`](matrix.md) 变换 |
| `offset(dx, dy)` | 平移整条路径 |
| `transform(matrix)` | 用 [`Matrix`](matrix.md) 就地变换路径 |
| `op(path, op)` | 路径布尔运算（`PathOp`）：`'difference'`、`'intersect'`、`'reverseDifference'`、`'union'`、`'xor'` |

## 示例

```js
const path = new Path();
path.addRect(10, 10, 40, 40, 'cw');
path.close();
console.log(path.isEmpty); // false
```

## 对应的 Android API

`android.graphics.Path`。

## 参见

- [`Canvas`](canvas.md)
- [`Paint`](paint.md)
- [`Matrix`](matrix.md)
- [`RectF`](rect-f.md)
