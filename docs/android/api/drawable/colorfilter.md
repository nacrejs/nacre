---
type: reference
native: "android.graphics.drawable.Drawable#setColorFilter"
---

# `Drawable`：`colorFilter` 属性

**`colorFilter`** 属性用一种颜色给 [`Drawable`](../drawable.md) 画出来的东西上色：颜色按一种混合模式和它的每个像素混合。常用来把单色图标画成想要的颜色。所有 `Drawable` 都有它：[`ColorDrawable`](../color-drawable.md)、[`GradientDrawable`](../gradient-drawable.md)、[`RippleDrawable`](../ripple-drawable.md)、[`BitmapDrawable`](../bitmap-drawable.md)、[`AnimatedImageDrawable`](../animated-image-drawable.md)。

## 值

一个对象 `{ color, mode }`，或者 `null`。

**`color`**

字符串，上色用的颜色。写法见[颜色](../colors.md)。必须写。

**`mode`**

字符串，颜色和 `Drawable` 画出来的东西怎么混合。可以不写，不写是 `'srcAtop'`。常用的几种：

| 取值 | 效果 |
| --- | --- |
| `'srcAtop'` | 不透明的地方画成这个颜色，透明的地方还是透明。形状不变 |
| `'srcIn'` | 只在不透明的地方显示这个颜色，透明度按原来的透明度 |
| `'multiply'` | 颜色和原来的颜色相乘，结果更暗。白色的部分变成这个颜色，黑色的部分还是黑色 |
| `'screen'` | 和 `'multiply'` 相反，结果更亮 |
| `'src'` | 整个范围画成这个颜色，不管原来画的是什么 |
| `'dst'` | 不上色，照原样画 |

全部取值：`'clear'`、`'src'`、`'dst'`、`'srcOver'`、`'dstOver'`、`'srcIn'`、`'dstIn'`、`'srcOut'`、`'dstOut'`、`'srcAtop'`、`'dstAtop'`、`'xor'`、`'darken'`、`'lighten'`、`'multiply'`、`'screen'`、`'add'`、`'overlay'`。这是 Porter-Duff 的合成模式和几种混合模式：「src」是上色的颜色，「dst」是 `Drawable` 原来画的东西。

- 可读：是。读回的是一个冻结的对象，`color` 是写进去的字符串原样，没写 `mode` 时补上 `'srcAtop'`。没改过时每次读到同一个对象。
- 可写：是。随时能写，和 `Drawable` 有没有用在视图上无关。
- 默认值：`null`，不上色。
- 写 `null` 去掉上色。`undefined` 等于 `null`。
- 同一个 `Drawable` 用在几个视图上时，每个视图都按它上色；改了它，每个视图都跟着变。只想给其中一个 [`ImageView`](../image-view.md) 上色，用那个 `ImageView` 的 [`colorFilter`](../image-view/colorfilter.md)。
- `ImageView` 自己的 `colorFilter` 不是 `null` 时，`ImageView` 里的图按 `ImageView` 的上色，`Drawable` 的这个属性不起作用。
- 比如红色的 `ColorDrawable` 写 `{ color: '#00ff00', mode: 'srcIn' }` 之后画成绿色，写回 `null` 又画成红色。

### 写错时

- `color` 不是合法的颜色：不抛异常，控制台输出一条警告，`colorFilter` 保持原来的值，比如 `[Nacre] colorFilter: "#GGG" is not a valid color, ignored`。
- `mode` 写了不认识的名字：同样输出警告、值不变，警告列出全部可用的名字，比如 `[Nacre] colorFilter.mode has no value "tint"; expected one of: clear / src / dst / srcOver / dstOver / srcIn / dstIn / srcOut / dstOut / srcAtop / dstAtop / xor / darken / lighten / multiply / screen / add / overlay, ignored`。
- 少了 `color`：抛 `TypeError`，`colorFilter: required member color is undefined.`。
- 不是对象也不是 `null`（比如只写一个颜色字符串 `'#ff0000'`）：抛 `TypeError`，`colorFilter: expected an object { color, mode } or null, got "#ff0000"`。
- 抛了之后值不变。

## 示例

```js
const paint = new ColorDrawable('#ff0000');
paint.colorFilter = { color: '#00ff00', mode: 'srcIn' };
console.log(JSON.stringify(paint.colorFilter));
```

**结果**：控制台输出 `{"color":"#00ff00","mode":"srcIn"}`。`paint` 用作视图的背景时，画出来是绿色。

```js
async function starIcons() {
  // 文件在项目的 assets/images/star.png
  const bitmap = await AImageDecoder.decodeBitmap('images/star.png');
  const star = new BitmapDrawable(bitmap);
  star.colorFilter = { color: '#ffb300' };
  const first = new ImageView();
  const second = new ImageView();
  first.drawable = star;
  second.drawable = star;
  console.log(star.colorFilter?.mode);
}
starIcons();
```

**效果**：控制台输出 `srcAtop`。`first`、`second` 放进页面后，两个星星不透明的部分都画成琥珀色。

## 对应的 Android API

`Drawable.setColorFilter(ColorFilter)` 传一个 `PorterDuffColorFilter`，和 `getColorFilter()`。`new PorterDuffColorFilter(color, PorterDuff.Mode.SRC_IN)` 写成 `{ color, mode: 'srcIn' }`，其余模式同理；`setColorFilter(null)` 写成 `null`。读回的是 `{ color, mode }`，不是 `ColorFilter` 对象。

## 参见

- [`ImageView`：`colorFilter`](../image-view/colorfilter.md)：只给一个 `ImageView` 上色
- [`alpha`](alpha.md)：整个 `Drawable` 的不透明度
- [颜色](../colors.md)：颜色的写法
