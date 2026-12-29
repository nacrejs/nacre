---
type: reference
native: android.graphics.RectF
---

# `RectF`

**`RectF`** 表示用 4 个浮点坐标（`left`、`top`、`right`、`bottom`）定义的二维矩形，坐标单位为像素（px）。常用于 [`Canvas`](canvas.md)、[`Path`](path.md) 和 [`Matrix.mapRect()`](matrix.md)。

**继承关系**：没有父类。

## 构造函数

```js
new RectF()
new RectF(src)
new RectF(left, top, right, bottom)
```

- 无参创建空矩形 `(0, 0, 0, 0)`。
- `src` 可以是 [`RectF`](rect-f.md) 或 [`Rect`](rect.md)。
- 传入 4 个浮点数 `left`、`top`、`right`、`bottom`。

## 静态方法

| 方法 | 说明 |
| --- | --- |
| `RectF.intersects(a, b)` | 判断两个 `RectF` 是否相交（不修改原矩形） |

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `left` | 左边界（浮点数，px） |
| `top` | 上边界（浮点数，px） |
| `right` | 右边界（浮点数，px） |
| `bottom` | 下边界（浮点数，px） |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `width()` | 宽度（`right - left`） |
| `height()` | 高度（`bottom - top`） |
| `centerX()` / `centerY()` | 中心点坐标 |
| `isEmpty()` | 当 `left >= right` 或 `top >= bottom` 时返回 `true` |
| `setEmpty()` | 置为 `(0, 0, 0, 0)` |
| `sort()` | 若 `left > right` 或 `top > bottom`，交换使之规范化 |
| `set(src)` / `set(left, top, right, bottom)` | 重设四条边坐标；`src` 可为 `RectF` 或 `Rect` |
| `offset(dx, dy)` | 按偏移量平移 |
| `offsetTo(newLeft, newTop)` | 保持宽高不变，将左上角移至 `(newLeft, newTop)` |
| `inset(dx, dy)` | 向内缩进 |
| `round(dst)` | 四舍五入写入目标 [`Rect`](rect.md) |
| `roundOut(dst)` | 向外取整写入目标 [`Rect`](rect.md) |
| `contains(x, y)` / `contains(left, top, right, bottom)` / `contains(r)` | 判断点或矩形是否被当前矩形包含 |
| `intersect(left, top, right, bottom)` / `intersect(r)` | 若与目标相交，将当前矩形更新为交集并返回 `true` |
| `intersects(left, top, right, bottom)` | 判断是否与给定四边相交（不修改自身） |
| `union(x, y)` / `union(left, top, right, bottom)` / `union(r)` | 扩大当前矩形以包含指定点或矩形 |

## 示例

```js
const rect = new Rect(10, 20, 110, 220);
const rf = new RectF(rect);
rf.set(0, 0, 50.5, 80.5);
console.log(rf.width(), rf.height());
```

## 对应的 Android API

`android.graphics.RectF`。

## 参见

- [`Rect`](rect.md)
- [`Matrix`](matrix.md)
- [`Path`](path.md)
