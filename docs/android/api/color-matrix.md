---
type: reference
native: android.graphics.ColorMatrix
---

# `ColorMatrix`

**`ColorMatrix`** 表示用于变换 RGBA 颜色与透明度的 4×5 颜色矩阵（按行优先展平为 20 个数字的数组），配合 [`ColorMatrixColorFilter`](color-matrix-color-filter.md) 使用。

**继承关系**：没有父类。

## 构造函数

```js
new ColorMatrix()
new ColorMatrix(src)
new ColorMatrix(array)
```

- 无参创建单位矩阵。
- 传入另一个 `ColorMatrix` 时复制其矩阵。
- 传入长度为 20 的数字数组（长度不为 20 抛 `TypeError`）。

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `reset()` | 重置为单位矩阵 |
| `set(src)` | 从另一个 `ColorMatrix` 复制值 |
| `getArray()` | 返回长度为 20 的数组 |
| `setValues(array)` | 写入长度为 20 的数组（长度不为 20 抛 `TypeError`） |
| `setSaturation(sat)` | 设为饱和度矩阵；`0` 为灰度，`1` 为原色 |
| `setScale(rScale, gScale, bScale, aScale)` | 设为 RGBA 缩放矩阵 |
| `setRotate(axis, degrees)` | 绕指定颜色轴（`0` 红、`1` 绿、`2` 蓝）旋转色相（度） |
| `preConcat(prematrix)` | 前乘另一个 `ColorMatrix` |
| `postConcat(postmatrix)` | 后乘另一个 `ColorMatrix` |

## 示例

```js
const cm = new ColorMatrix();
cm.setSaturation(0);
const filter = new ColorMatrixColorFilter(cm);
```

## 对应的 Android API

`android.graphics.ColorMatrix`。

## 参见

- [`ColorMatrixColorFilter`](color-matrix-color-filter.md)
- [`ColorFilter`](color-filter.md)
