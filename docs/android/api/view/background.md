---
type: reference
native: "android.view.View#setBackground"
---

# `View`：`background` 属性

**`background`** 属性是画在视图内容后面的 [`Drawable`](../drawable.md)：底色、圆角、边框、渐变、按下时的水波都靠它。它铺满视图的整个范围。

## 值

一个 `Drawable`，或者 `null`。

- 可读：是。读回的是写进去的那个对象，`view.background === d` 是 `true`。
- 可写：是。视图自由时也能写。
- 默认值：`null`，没有背景，视图是透明的。
- 能写的是 `Drawable` 的子类：[`ColorDrawable`](../color-drawable.md)、[`GradientDrawable`](../gradient-drawable.md)、[`RippleDrawable`](../ripple-drawable.md)、[`BitmapDrawable`](../bitmap-drawable.md)、[`AnimatedImageDrawable`](../animated-image-drawable.md)。
- 同一个 `Drawable` 可以同时做几个视图的背景。改了它的属性，用着它的每个视图都跟着变，不需要重新写 `background`。
- 视图放进页面之后，运行时按这个页面的密度把 `Drawable` 里的 dp 换成像素。用户改了显示大小时会按新的密度重新换算，代码不需要处理。
- 写背景不改视图的内边距：`paddingTop` 这些还是写进去的值。
- 默认的轮廓（[`outlineProvider`](outlineprovider.md) 是 `'background'`）取的是背景的形状，阴影和 [`clipToOutline`](cliptooutline.md) 的裁切都按它。

### 写错时

不是 `Drawable` 也不是 `null` 时抛 `TypeError`，值不变：

- 颜色字符串：`background: expected a Drawable, got "#ff0000"`。底色要写成 `new ColorDrawable('#ff0000')`。
- 普通对象：`background: expected a Drawable, got Object`。
- 视图：`background: expected a Drawable, got View`。

`undefined` 得到 `null`。

## 示例

```js
const box = new View();
const fill = new ColorDrawable('#336699');
box.background = fill;
console.log(box.background === fill);
```

**结果**：控制台输出 `true`。放进页面后，`box` 是一块 `#336699` 的蓝色。

```js
const card = new GradientDrawable();
card.color = '#ffffff';
card.cornerRadius = 12;
const first = new TextView();
first.text = '第一张';
first.background = card;
const second = new TextView();
second.text = '第二张';
second.background = card;
card.color = '#f5f5f5';
```

**效果**：放进页面后，两段文字的背景都是 12 dp 圆角的浅灰色。最后一行改了 `card` 的颜色，两个视图都跟着变。

## 对应的 Android API

`View.setBackground(Drawable)` 和 `getBackground()`。没有 `setBackgroundColor()`：写 `view.background = new ColorDrawable(color)`。Java 里一个 `Drawable` 同一时刻只该给一个视图用；这里可以给几个视图，长度是 dp。

## 参见

- [`foreground`](foreground.md)：画在内容上面的 `Drawable`
- [`Drawable`](../drawable.md)：能用作背景的几种
- [设置背景、圆角、边框和阴影](../../guides/appearance.md)
