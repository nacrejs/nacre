---
type: reference
native: "android.graphics.drawable.GradientDrawable#setUseLevel"
---

# `GradientDrawable`：`useLevel` 属性

**`useLevel`** 属性决定是否按 [`level`](../drawable/level.md)（0–10000）比例裁剪绘制，最常见的是把 `shape: 'ring'` 的圆环画成一段弧线。

## 值

布尔值，写进去的值按 `Boolean()` 转换。

- 可读：是。
- 可写：是。
- 默认值：`false`（画完整图形，不管 `level`）。

## 示例

```js
const progress = new GradientDrawable();
progress.shape = 'ring';
progress.thickness = 4;
progress.useLevel = true;
progress.level = 7500;
progress.color = '#1e88e5';
```

**效果**：画出一个 75% 弧长的圆环。

## 对应的 Android API

`GradientDrawable.setUseLevel(boolean)`。

## 参见

- [`Drawable`：`level`](../drawable/level.md)
