---
type: reference
native: android.graphics.Matrix
---

# `Matrix`

**`Matrix`** 表示 3×3 的二维坐标变换矩阵，可用于 [`Canvas`](canvas.md)、[`Path.transform()`](path.md)、[`Path.addPath()`](path.md) 和 [`Shader.setLocalMatrix()`](shader.md)。

**继承关系**：没有父类。

## 构造函数

```js
new Matrix()
new Matrix(src)
```

- 无参创建单位矩阵。
- 传入另一个 `Matrix` 时复制它的矩阵值。

## 静态属性

用于索引 `getValues()` 返回的长度为 9 的数组：

| 常量 | 说明 |
| --- | --- |
| `Matrix.MSCALE_X` | 水平缩放系数下标 |
| `Matrix.MSKEW_X` | 水平错切系数下标 |
| `Matrix.MTRANS_X` | 水平平移量下标 |
| `Matrix.MSKEW_Y` | 竖直错切系数下标 |
| `Matrix.MSCALE_Y` | 竖直缩放系数下标 |
| `Matrix.MTRANS_Y` | 竖直平移量下标 |
| `Matrix.MPERSP_0` | 透视第 0 项下标 |
| `Matrix.MPERSP_1` | 透视第 1 项下标 |
| `Matrix.MPERSP_2` | 透视第 2 项下标 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `reset()` | 重置为单位矩阵 |
| `set(src)` | 从另一个 `Matrix` 复制值 |
| `invert(inverse)` | 计算逆矩阵并写入 `inverse`；不可逆返回 `false` |
| `isIdentity()` | 是否为单位矩阵 |
| `isAffine()` | 是否为仿射变换矩阵 |
| `getValues()` | 返回长度为 9 的数字数组 |
| `setValues(values)` | 写入长度为 9 的数字数组（长度不为 9 抛 `TypeError`） |
| `preTranslate(dx, dy)` / `postTranslate(dx, dy)` | 前乘或后乘平移矩阵 |
| `preScale(sx, sy, px?, py?)` / `postScale(sx, sy, px?, py?)` | 前乘或后乘缩放矩阵（可选中心 `(px, py)`） |
| `preRotate(degrees, px?, py?)` / `postRotate(degrees, px?, py?)` | 前乘或后乘旋转矩阵（度，可选中心 `(px, py)`） |
| `preSkew(kx, ky, px?, py?)` / `postSkew(kx, ky, px?, py?)` | 前乘或后乘错切矩阵（可选中心 `(px, py)`） |
| `preConcat(other)` / `postConcat(other)` | 前乘或后乘另一个 `Matrix` |
| `mapRadius(radius)` | 计算给定半径经过矩阵变换后的平均半径 |
| `mapRect(rect)` / `mapRect(dst, src)` | 把 [`RectF`](rect-f.md) 经矩阵变换后的外接矩形写回 `rect` 或 `dst` |

## 示例

```js
const mat = new Matrix();
mat.postTranslate(12, 34);
const vals = mat.getValues();
console.log(vals[Matrix.MTRANS_X], vals[Matrix.MTRANS_Y]);
```

## 对应的 Android API

`android.graphics.Matrix`。

## 参见

- [`Canvas`](canvas.md)
- [`Path`](path.md)
- [`Shader`](shader.md)
- [`RectF`](rect-f.md)
