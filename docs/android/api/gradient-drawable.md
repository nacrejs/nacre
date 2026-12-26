---
type: reference
native: android.graphics.drawable.GradientDrawable
status: partial
---

# `GradientDrawable`

**`GradientDrawable`** 表示一个形状：矩形、椭圆、一条线或者一个圆环，里面填纯色或者渐变，可以有圆角和边框。卡片、按钮、标签、头像的圆形底、分隔线、进度环这些，背景都用它画。

所有设置都是属性，建出来之后一项一项写。属性在任何时候都能读写；同一个 `GradientDrawable` 可以同时用在几个视图上，改了属性每个视图都跟着变。见 [`Drawable`](drawable.md#一个-drawable-用在几个视图上)。

**继承关系**：`EventTarget` → [`Drawable`](drawable.md) → `GradientDrawable`

怎么用它做圆角卡片、边框、渐变，见指南[设置背景、圆角、边框和阴影](../guides/appearance.md)。

## 构造函数

[`GradientDrawable()`](gradient-drawable/constructor.md)

创建一个矩形，没有填充、没有圆角、没有边框：画出来什么都看不见，直到写了颜色或边框。

## 实例属性

还继承 [`Drawable`](drawable.md) 的 [`alpha`](drawable/alpha.md) 和 [`level`](drawable/level.md)。

形状：

| 属性 | 说明 |
| --- | --- |
| [`shape`](gradient-drawable/shape.md) | 矩形、椭圆、线还是圆环 |

填充：

| 属性 | 说明 |
| --- | --- |
| [`color`](gradient-drawable/color.md) | 纯色填充 |
| [`colors`](gradient-drawable/colors.md) | 渐变的颜色，可以带位置 |
| [`gradientType`](gradient-drawable/gradienttype.md) | 线性、放射还是扫描渐变 |
| [`orientation`](gradient-drawable/orientation.md) | 线性渐变的方向 |
| [`gradientCenterX`](gradient-drawable/gradientcenterx.md) | 渐变中心的横坐标，宽度的比例 |
| [`gradientCenterY`](gradient-drawable/gradientcentery.md) | 渐变中心的纵坐标，高度的比例 |
| [`gradientRadius`](gradient-drawable/gradientradius.md) | 放射渐变的半径，dp |

圆角：

| 属性 | 说明 |
| --- | --- |
| [`cornerRadius`](gradient-drawable/cornerradius.md) | 四个角一样的圆角半径，dp |
| [`cornerRadii`](gradient-drawable/cornerradii.md) | 每个角单独的圆角半径，dp |

边框：

| 属性 | 说明 |
| --- | --- |
| [`strokeWidth`](gradient-drawable/strokewidth.md) | 边框的粗细，dp |
| [`strokeColor`](gradient-drawable/strokecolor.md) | 边框的颜色 |
| [`strokeDashWidth`](gradient-drawable/strokedashwidth.md) | 虚线每一段的长度，dp |
| [`strokeDashGap`](gradient-drawable/strokedashgap.md) | 虚线段之间的间隔，dp |

圆环（`shape` 是 `'ring'` 时）：

| 属性 | 说明 |
| --- | --- |
| [`innerRadius`](gradient-drawable/innerradius.md) | 内圈的半径，dp |
| [`innerRadiusRatio`](gradient-drawable/innerradiusratio.md) | 用宽度的几分之一做内圈的半径 |
| [`thickness`](gradient-drawable/thickness.md) | 圆环的粗细，dp |
| [`thicknessRatio`](gradient-drawable/thicknessratio.md) | 用宽度的几分之一做圆环的粗细 |
| [`useLevel`](gradient-drawable/uselevel.md) | 是否按 [`level`](drawable/level.md) 比例绘制 |

大小：

| 属性 | 说明 |
| --- | --- |
| [`intrinsicWidth`](gradient-drawable/intrinsicwidth.md) | 它想要的宽度，dp |
| [`intrinsicHeight`](gradient-drawable/intrinsicheight.md) | 它想要的高度，dp |

## 纯色和渐变只能有一种

填充是纯色（[`color`](gradient-drawable/color.md)）或者渐变（[`colors`](gradient-drawable/colors.md)），不能同时有：

- 写了一个颜色给 `color`，`colors` 变成 `null`。
- 写了一组颜色给 `colors`，`color` 变成 `null`。
- 给其中一个写 `null`，只去掉它自己那一种，另一种不受影响。两个都是 `null` 时没有填充，只画边框。

```js
const bg = new GradientDrawable();
bg.color = '#ffffff';
bg.colors = ['#ff0000', '#0000ff'];
console.log(bg.color);
```

**结果**：控制台输出 `null`。写了渐变之后，纯色被去掉。

## 示例

### 圆角带边框的卡片

从空白 App 开始，在页面上放一张白底、8 dp 圆角、1 dp 浅灰边框的卡片。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.paddingStart = 16;
  root.paddingEnd = 16;

  const card = new TextView();
  card.text = '收货地址：上海市浦东新区某某路 100 号';
  card.paddingStart = 16;
  card.paddingTop = 12;
  card.paddingEnd = 16;
  card.paddingBottom = 12;
  const bg = new GradientDrawable();
  bg.color = '#ffffff';
  bg.cornerRadius = 8;
  bg.strokeWidth = 1;
  bg.strokeColor = '#dddddd';
  card.background = bg;

  root.addView(card);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top + 16;
  });
});
```

**效果**：状态栏下面是一张白色的卡片，四个角是 8 dp 的圆角，边上一圈 1 dp 的浅灰色细线。

### 从左到右的渐变

```js
const banner = new View();
banner.layout = { width: 'matchParent', height: 120 };
const gradient = new GradientDrawable();
gradient.colors = ['#4facfe', '#00f2fe'];
gradient.orientation = 'leftRight';
banner.background = gradient;
```

**效果**：放进页面后，`banner` 是一条 120 dp 高的横幅，颜色从左边的蓝色渐变到右边的青色。

### 圆形

```js
const dot = new View();
dot.layout = { width: 12, height: 12 };
const circle = new GradientDrawable();
circle.shape = 'oval';
circle.color = '#ff3b30';
dot.background = circle;
```

**效果**：放进页面后，`dot` 是一个直径 12 dp 的红色圆点。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `new GradientDrawable()` | `new GradientDrawable()` |
| `new GradientDrawable(Orientation.LEFT_RIGHT, colors)` | `d.orientation = 'leftRight'; d.colors = ['#…', '#…']` |
| `d.setShape(GradientDrawable.OVAL)` | `d.shape = 'oval'` |
| `d.setColor(c)` | `d.color = '#…'` |
| `d.setColors(colors, offsets)` | `d.colors = [{ color: '#…', offset: 0 }, …]` |
| `d.setCornerRadius(px)` | `d.cornerRadius = 8`（dp） |
| `d.setCornerRadii(radii)` | `d.cornerRadii = [8, 8, 8, 8, 0, 0, 0, 0]`（dp） |
| `d.setStroke(width, color, dashWidth, dashGap)` | `d.strokeWidth`、`d.strokeColor`、`d.strokeDashWidth`、`d.strokeDashGap` 四个属性 |
| `d.setGradientCenter(x, y)` | `d.gradientCenterX = x; d.gradientCenterY = y` |
| `d.setSize(w, h)` | `d.intrinsicWidth = w; d.intrinsicHeight = h`（dp） |
| `d.setInnerRadius(-1)` 这类 −1 | `d.innerRadius = null` |

## 参见

- [设置背景、圆角、边框和阴影](../guides/appearance.md)
- [`ColorDrawable`](color-drawable.md)：只要一块纯色时用它
- [`RippleDrawable`](ripple-drawable.md)：按下时的水波，下面可以垫一个 `GradientDrawable`
- [颜色](colors.md)：颜色的写法
