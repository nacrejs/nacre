---
type: reference
native: android.graphics.Path
status: partial
---

# `Path`

**`Path`** 描述一组由直线段、二次/三次贝塞尔曲线和几何图元构成的多轮廓二维矢量路径，坐标系为像素（px）。

**继承关系**：没有父类。

## 构造函数

`new Path()` / `new Path(src)`

无参建空路径；传入另一个 `Path` 时复制它的全部轮廓与填充规则。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `fillType` | 填充规则：`'winding'`（默认）、`'evenOdd'`、`'inverseWinding'` 或 `'inverseEvenOdd'` |
| `isEmpty` <small>只读</small> | 当前路径是否没有任何线段或点 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `reset()` | 清空轮廓（保留 `fillType`） |
| `rewind()` | 清空轮廓但复用内部缓冲 |
| `close()` | 闭合当前子轮廓 |
| `moveTo(x, y)` / `rMoveTo(dx, dy)` | 移动当前起点（绝对 / 相对） |
| `lineTo(x, y)` / `rLineTo(dx, dy)` | 连直线段（绝对 / 相对） |
| `quadTo(x1, y1, x2, y2)` / `rQuadTo(...)` | 二次贝塞尔曲线（绝对 / 相对） |
| `cubicTo(x1, y1, x2, y2, x3, y3)` / `rCubicTo(...)` | 三次贝塞尔曲线（绝对 / 相对） |
| `arcTo(rect, startAngle, sweepAngle, options?)` | 连接圆弧段；可选 `{ forceMoveTo }` |
| `addRect(rect, options?)` | 加入矩形；可选 `{ direction: 'cw' \| 'ccw' }` |
| `addRoundRect(rect, radii, options?)` | 加入圆角矩形（统一半径、2 元 `[rx, ry]` 或 8 元四角半径数组） |
| `addOval(rect, options?)` | 加入椭圆 |
| `addCircle(x, y, radius, options?)` | 加入圆（`radius >= 0`） |
| `addArc(rect, startAngle, sweepAngle)` | 作为新轮廓加入一段圆弧 |
| `addPath(src, options?)` | 把另一条 `Path` 并入进来；可选 `{ dx, dy }` 平移 |
| `offset(dx, dy)` | 平移整条路径 |
| `op(other, op)` | 路径布尔运算：`'difference'`、`'intersect'`、`'union'`、`'xor'`、`'reverseDifference'` |
| `computeBounds()` | 返回路径紧密包围盒 `{ left, top, right, bottom }`（已冻结） |

## 对应的 Android API

`android.graphics.Path`。

## 参见

- [`Canvas`](canvas.md)
- [`Paint`](paint.md)
