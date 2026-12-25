---
type: reference
native: "android.widget.TextView#setShadowLayer"
---

# `TextView`：`textShadow` 属性

**`textShadow`** 属性是文字的阴影：在每个字的后面按偏移和模糊画一份阴影色的字。

## 值

`null`，或者一个有四项的对象 `{ radius, dx, dy, color }`：

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `radius` | 数，0 或更大 | 模糊半径，dp。越大阴影越散 |
| `dx` | 数 | 水平偏移，dp。正数往右 |
| `dy` | 数 | 竖直偏移，dp。正数往下 |
| `color` | [颜色](../colors.md)字符串 | 阴影的颜色 |

- 可读：是。读回的是一份冻结的副本，只有这四项，`color` 是写进去的字符串。写进去之后再改原来的对象，属性不变。
- 可写：是。视图自由时也能写。
- 默认值：`null`，没有阴影。
- 四项都要写。要去掉阴影，写 `null`。
- 偏移和半径是 dp，不跟着系统的字体大小变化。

### 写错时

- 不是对象也不是 `null`：抛 `TypeError`，比如 `textShadow: expected null or { radius, dx, dy, color }, got 5`。
- 少了一项：抛 `TypeError`，比如 `textShadow: required member color is missing; expected { radius, dx, dy, color }`。
- `radius`、`dx`、`dy` 不是有限的数：抛 `TypeError`，比如 `textShadow.dx: expected a finite number, got NaN`。
- `radius` 是负数：抛 `RangeError`，比如 `textShadow.radius: -1 is negative; expected 0 or more`。
- `color` 不是合法的颜色：不抛异常，控制台输出一条警告，比如 `[Nacre] textShadow.color: "nope" is not a valid color, ignored`。
- 以上每一种，值都保持原来的。

## 示例

```js
const caption = new TextView();
caption.text = '在图片上的文字';
caption.textColor = '#ffffff';
caption.textShadow = { radius: 4, dx: 0, dy: 1, color: '#00000080' };
const shadow = caption.textShadow;
if (shadow !== null) console.log(shadow.radius, shadow.color);
```

**结果**：控制台输出 `4 #00000080`。放进页面后，白字的四周有一圈往下偏 1 dp 的半透明黑色阴影，压在浅色的图片上也看得清。

```js
const title = new TextView();
title.textShadow = { radius: 2, dx: 1, dy: 1, color: '#000' };
title.textShadow = null;
console.log(title.textShadow);
```

**结果**：控制台输出 `null`。阴影去掉了。

## 对应的 Android API

`TextView.setShadowLayer(float radius, float dx, float dy, int color)`，读是 `getShadowRadius()`、`getShadowDx()`、`getShadowDy()`、`getShadowColor()`。JS 里四项合成一个属性，长度是 dp，不是像素；去掉阴影写 `null`。

## 参见

- [`textColor`](textcolor.md)：文字的颜色
- [颜色](../colors.md)：颜色的写法
- [设置背景、圆角、边框和阴影](../../guides/appearance.md)：视图本身的阴影
