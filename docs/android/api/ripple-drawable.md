---
type: reference
native: android.graphics.drawable.RippleDrawable
---

# `RippleDrawable`

**`RippleDrawable`** 是 Android 原生水波纹按压反馈绘制对象，可作为 [`View.background`](view.md#实例属性) 或 `foreground` 使用。

**继承关系**：[`Drawable`](drawable.md) → `RippleDrawable`

## 构造函数

```js
new RippleDrawable(color, content, mask)
```

- `color`：[`ColorStateList`](color-state-list.md)，水波纹颜色。
- `content`：[`Drawable`](drawable.md) 或 `null`，内容层。
- `mask`：[`Drawable`](drawable.md) 或 `null`，裁切水波纹范围的遮罩层。

## 静态常量

| 常量 | 说明 |
| --- | --- |
| `RADIUS_AUTO` | 自动根据边界计算水波纹最大半径（`-1`） |

## 实例属性

还继承 [`Drawable`](drawable.md) 的属性。

| 属性 | 说明 |
| --- | --- |
| `radius` | 水波纹展开的最大半径（`px`），或 `RippleDrawable.RADIUS_AUTO` |

## 实例方法

还继承 [`Drawable`](drawable.md) 的方法。

| 方法 | 说明 |
| --- | --- |
| `setColor(color)` | 更新水波纹的 [`ColorStateList`](color-state-list.md) |

## 示例

```js
const ripple = new RippleDrawable(
  ColorStateList.valueOf(0x33000000),
  new ColorDrawable(Color.WHITE),
  null,
);
view.background = ripple;
```

## 对应的 Android API

`android.graphics.drawable.RippleDrawable`。

## 参见

- [`Drawable`](drawable.md)
- [`ColorStateList`](color-state-list.md)
- [`ColorDrawable`](color-drawable.md)
