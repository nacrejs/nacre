---
type: reference
native: "android.graphics.drawable.GradientDrawable#setOrientation"
---

# `GradientDrawable`：`orientation` 属性

**`orientation`** 属性是线性渐变的方向：从 [`colors`](colors.md) 的第一个颜色走到最后一个颜色的方向。

## 值

下面的字符串之一：

| 取值 | 从哪到哪 |
| --- | --- |
| `'topBottom'` | 从上到下 |
| `'bottomTop'` | 从下到上 |
| `'leftRight'` | 从左到右 |
| `'rightLeft'` | 从右到左 |
| `'tlBr'` | 从左上角到右下角 |
| `'brTl'` | 从右下角到左上角 |
| `'trBl'` | 从右上角到左下角 |
| `'blTr'` | 从左下角到右上角 |

- 可读：是。
- 可写：是。随时能写；用着它的每个视图都跟着变。
- 默认值：`'topBottom'`。
- 只对线性渐变（[`gradientType`](gradienttype.md) 是 `'linearGradient'`）起作用。

### 写错时

不抛异常。控制台输出一条警告，列出全部可用的名字，值不变。Java 的常量名也是写错：

```
[Nacre] orientation has no value "TOP_BOTTOM"; expected one of: topBottom / trBl / rightLeft / brTl / bottomTop / blTr / leftRight / tlBr, ignored
```

## 示例

```js
const bg = new GradientDrawable();
bg.colors = ['#000000ff', '#00000000'];
bg.orientation = 'bottomTop';
console.log(bg.orientation);
```

**结果**：控制台输出 `bottomTop`。放在图片上做前景时，图片底部是黑色，往上渐渐变透明，压在上面的白字更清楚。

## 对应的 Android API

`GradientDrawable.setOrientation(GradientDrawable.Orientation)` 和 `getOrientation()`。`Orientation.TOP_BOTTOM` 写成 `'topBottom'`，`Orientation.TR_BL` 写成 `'trBl'`，其余同理。

## 参见

- [`colors`](colors.md)：渐变的颜色
- [`gradientType`](gradienttype.md)：渐变的种类
