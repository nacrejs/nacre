---
type: reference
native: "android.view.View#setElevation"
---

# `View`：`elevation` 属性

**`elevation`** 属性是视图浮起的高度，单位是 [dp](../units.md)。高度大于 0 时，系统在视图下面画阴影，阴影的形状是视图的轮廓（[`outlineProvider`](outlineprovider.md)）。

## 值

数，dp，可以是小数和负数。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`0`，没有阴影。
- 视图实际的高度是 `elevation` 加上 [`translationZ`](translationz.md)。同一个父视图里，高的视图画在低的上面。
- 默认的轮廓是背景的形状，所以要有阴影，视图要有一个填了颜色的 [`background`](background.md)，比如一个设了 `color` 的 [`GradientDrawable`](../gradient-drawable.md)；圆角的背景投出圆角的阴影。
- 阴影的颜色见 [`outlineAmbientShadowColor`](outlineambientshadowcolor.md) 和 [`outlineSpotShadowColor`](outlinespotshadowcolor.md)。
- [`ObjectAnimator`](../object-animator.md) 能改它。视图在页面上时读到的是系统现在的值，动画跑到一半读到的是中间值；视图拿下来时，那一刻的值留在 JS 里。

### 写错时

不是有限的数（`'abc'`、`NaN`、`undefined`）：抛 `TypeError`，比如 `elevation: expected a finite number, got undefined`，值不变。字符串里的数照常转换：`'12'` 得到 12。

## 示例

```js
const card = new TextView();
card.text = '浮起来的卡片';
const bg = new GradientDrawable();
bg.color = '#ffffff';
bg.cornerRadius = 12;
card.background = bg;
card.elevation = 8;
console.log(card.elevation);
```

**结果**：控制台输出 `8`。放进页面后，白色的圆角卡片下面有一圈圆角的阴影。

## 对应的 Android API

`View.setElevation(float)` 和 `getElevation()`。Java 收像素，这里是 dp。Java 的 `getZ()` 在这里没有单独的属性，它等于 `elevation + translationZ`。

## 参见

- [`translationZ`](translationz.md)：在 `elevation` 之上再抬高
- [`outlineProvider`](outlineprovider.md)：阴影的形状从哪来
- [设置背景、圆角、边框和阴影](../../guides/appearance.md)
