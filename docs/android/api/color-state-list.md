---
type: reference
native: android.content.res.ColorStateList
---

# `ColorStateList`

**`ColorStateList`** 表示将视图状态映射到颜色的对象，常用于 [`View.backgroundTintList`](view.md)、[`View.foregroundTintList`](view.md)、[`ImageView.imageTintList`](image-view.md)、[`Drawable.setTintList()`](drawable.md) 与 [`GradientDrawable.setColorList()`](gradient-drawable.md)。

**继承关系**：没有父类。

## 构造函数

不能用 `new` 创建。用 `ColorStateList.valueOf(color)` 创建单色 `ColorStateList`。

## 静态方法

| 方法 | 说明 |
| --- | --- |
| `ColorStateList.valueOf(color)` | 返回始终解析为 32 位 ARGB 整数 `color` 的 `ColorStateList` |

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `defaultColor` <small>只读</small> | 默认颜色（32 位 ARGB 整数） |
| `isOpaque` <small>只读</small> | 所有状态下的颜色是否都不透明 |
| `isStateful` <small>只读</small> | 颜色是否随视图状态变化 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `withAlpha(alpha)` | 返回新的 `ColorStateList`，将 alpha 替换为 `0..255` 整数 |

## 示例

```js
const csl = ColorStateList.valueOf(Color.RED);
const half = csl.withAlpha(128);
console.log(Color.alpha(half.defaultColor)); // 128
```

## 对应的 Android API

`android.content.res.ColorStateList`。

## 参见

- [`Color`](color.md)
- [`Drawable`](drawable.md)
- [`ImageView`](image-view.md)
