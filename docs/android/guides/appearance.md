# 设置背景、圆角、边框和阴影

这一篇讲怎么给视图设背景：纯色、圆角、边框、渐变，按高度投阴影，按下时的水波，把视图模糊。

视图的背景是一个 [`Drawable`](../api/drawable.md)。`Drawable` 是「一块能画出来的东西」：它不是视图，不在视图树上，写进视图的 [`background`](../api/view/background.md) 才显示出来。圆角、边框、渐变都是 `Drawable` 的属性，不是视图的属性。

## 推荐的做法

- **背景用 [`GradientDrawable`](../api/gradient-drawable.md)。** 纯色、圆角、边框、虚线、渐变都是它的属性。只要一块没有圆角的纯色时，用 [`ColorDrawable`](../api/color-drawable.md) 更简单。
- **样式一样的视图共用一个 `Drawable`。** 改一次属性，用着它的视图都跟着变。只想改其中一个，给它换一个新的 `Drawable`。
- **阴影用 `elevation`，再给视图一个填了颜色的背景。** 阴影的形状默认取背景的形状。
- **能点的视图加水波。** 把原来的背景放进 [`RippleDrawable`](../api/ripple-drawable.md) 的 `content`，再把这个 `RippleDrawable` 写进 `background`。
- **模糊之前先判断有没有 `RenderEffect`。** Android 11 上没有这个类。

## 第一个例子

从空白 App 开始，在浅灰色的页面上放一张带阴影的白色圆角卡片，下面是一个按下时有水波的蓝色按钮。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const page = new LinearLayout();
  page.orientation = 'vertical';
  page.background = new ColorDrawable('#f2f2f7');

  const card = new TextView();
  card.text = '本月账单 ¥ 1,280.00';
  card.textSize = 18;
  card.paddingStart = 16;
  card.paddingTop = 16;
  card.paddingEnd = 16;
  card.paddingBottom = 16;
  card.layout = { width: 'matchParent', margin: { start: 16, end: 16 } };
  const cardBg = new GradientDrawable();
  cardBg.color = '#ffffff';
  cardBg.cornerRadius = 12;
  card.background = cardBg;
  card.elevation = 4;

  const button = new TextView();
  button.text = '去还款';
  button.textColor = '#ffffff';
  button.textSize = 17;
  button.gravity = ['centerHorizontal', 'centerVertical'];
  button.layout = { width: 'matchParent', height: 48, margin: { top: 16, start: 16, end: 16 } };
  const buttonBg = new GradientDrawable();
  buttonBg.color = '#3366cc';
  buttonBg.cornerRadius = 8;
  const ripple = new RippleDrawable('#ffffff40');
  ripple.content = buttonBg;
  button.background = ripple;
  button.addEventListener('click', () => {
    console.log('去还款');
  });

  page.addView(card);
  page.addView(button);
  activity.contentView = page;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    page.paddingTop = insets.systemBars.top + 16;
  });
});
```

**效果**

- 页面是浅灰色的。状态栏下面是一张白色的卡片，四个角是 12 dp 的圆角，四周有一圈淡淡的阴影。
- 卡片下面隔 16 dp 是一个 48 dp 高的蓝色圆角按钮。按住时一片半透明的白色从手指的位置扩散开；松手后控制台输出 `去还款`。

单独试下面某一节时，先写这几行，再把那一节的代码接在后面：

```js
const card = new TextView();
card.text = '一张卡片';
const button = new TextView();
button.text = '一个按钮';
```

## 设纯色背景

```js
card.background = new ColorDrawable('#fff8e1');
```

**效果**：放进页面后，卡片的整个范围是浅黄色。

颜色的写法见[颜色](../api/colors.md)。`ColorDrawable` 的颜色以后还能改：

```js
const bg = new ColorDrawable('#ffffff');
card.background = bg;
bg.color = '#eeeeee';
```

**效果**：放进页面后，卡片变成浅灰色，不需要重新写 `background`。

`background` 写 `null` 去掉背景，视图变回透明。

## 加圆角

```js
const bg = new GradientDrawable();
bg.color = '#ffffff';
bg.cornerRadius = 12;
card.background = bg;
```

**效果**：卡片是白色的，四个角是 12 dp 的圆角。

- 半径大于等于视图高度的一半时，短边两头是半圆，适合做胶囊形的按钮。
- 只有背景是圆角，视图里的内容还是方的。要让内容也裁成圆角，见[让内容也裁成背景的形状](#让内容也裁成背景的形状)。

### 每个角不一样

```js
const sheet = new GradientDrawable();
sheet.color = '#ffffff';
sheet.cornerRadii = [16, 16, 16, 16, 0, 0, 0, 0];
card.background = sheet;
```

**效果**：上面两个角是 16 dp 的圆角，下面两个角是直角，适合从屏幕底部弹出的面板。

[`cornerRadii`](../api/gradient-drawable/cornerradii.md) 是 8 个数：从左上角开始顺时针，每个角先写水平半径、再写竖直半径。写了 `cornerRadius` 之后 `cornerRadii` 变回 `null`，四个角又一样了。

## 加边框

```js
const bg = new GradientDrawable();
bg.color = '#ffffff';
bg.cornerRadius = 8;
bg.strokeWidth = 1;
bg.strokeColor = '#dddddd';
card.background = bg;
```

**效果**：卡片四周一圈 1 dp 的浅灰色细线，线也跟着圆角拐弯。

- `strokeWidth` 是 0（默认）时没有边框。
- 边框交给系统时换成整数像素，不是 0 的至少 1 像素，所以 `0.5` 也画得出来。

### 虚线边框

```js
const dashed = new GradientDrawable();
dashed.strokeWidth = 1;
dashed.strokeColor = '#3366cc';
dashed.strokeDashWidth = 6;
dashed.strokeDashGap = 3;
card.background = dashed;
```

**效果**：一圈蓝色的虚线，每段 6 dp 长、隔 3 dp。没写 `color`，框里面是透明的。

## 填渐变

```js
const banner = new GradientDrawable();
banner.colors = ['#4facfe', '#00f2fe'];
banner.orientation = 'leftRight';
card.background = banner;
```

**效果**：卡片从左边的蓝色渐变到右边的青色。

- [`orientation`](../api/gradient-drawable/orientation.md) 是渐变的方向，从第一个颜色到最后一个，有 8 个：`'topBottom'`（默认）、`'bottomTop'`、`'leftRight'`、`'rightLeft'`，四个斜向的 `'tlBr'`、`'brTl'`、`'trBl'`、`'blTr'`（`'tlBr'` 是左上到右下）。
- 纯色和渐变只能有一种：写了 `colors`，`color` 变成 `null`；写了 `color`，`colors` 变成 `null`。

### 指定每个颜色的位置

```js
const fade = new GradientDrawable();
fade.colors = [
  { color: '#00000000', offset: 0 },
  { color: '#00000000', offset: 0.6 },
  { color: '#00000099', offset: 1 },
];
card.background = fade;
```

**效果**：卡片上面 60% 是透明的，从那里往下渐渐变暗，适合压在图片底部、让上面的白字看得清。

`offset` 是 0（起点）到 1（终点）。一个数组里要么每项都带位置，要么都不带。

### 放射和扫描的渐变

```js
const glow = new GradientDrawable();
glow.colors = ['#ffffff', '#3366cc'];
glow.gradientType = 'radialGradient';
glow.gradientRadius = 100;
card.background = glow;
```

**效果**：从卡片中心的白色一圈一圈向外变成蓝色，半径 100 dp。

放射渐变一定要写 [`gradientRadius`](../api/gradient-drawable/gradientradius.md)：没写时半径是 0.5 像素。中心默认在正中，用 [`gradientCenterX`](../api/gradient-drawable/gradientcenterx.md)、[`gradientCenterY`](../api/gradient-drawable/gradientcentery.md) 挪，单位是宽高的比例。`'sweepGradient'` 是颜色绕着中心转一圈。

## 画圆形

```js
const dot = new View();
dot.layout = { width: 12, height: 12 };
const circle = new GradientDrawable();
circle.shape = 'oval';
circle.color = '#ff3b30';
dot.background = circle;
```

**效果**：放进页面后，`dot` 是一个直径 12 dp 的红色圆点。视图不是正方形时画成椭圆。

[`shape`](../api/gradient-drawable/shape.md) 还有 `'line'`（一条横线，用边框画）和 `'ring'`（圆环）。

## 投阴影

```js
const bg = new GradientDrawable();
bg.color = '#ffffff';
bg.cornerRadius = 12;
card.background = bg;
card.elevation = 8;
```

**效果**：卡片浮在页面上，下面有一片阴影，阴影的四个角也是圆角。

- [`elevation`](../api/view/elevation.md) 是视图浮在父视图上面的高度，单位 dp，默认 0，没有阴影。
- 阴影的形状是视图的**轮廓**，由 [`outlineProvider`](../api/view/outlineprovider.md) 决定，默认是 `'background'`：取背景的形状。所以要有阴影，视图要有一个填了颜色的背景。没有背景又要阴影时，写 `outlineProvider = 'bounds'`，按视图的矩形投。
- 阴影画在视图的范围外面。父视图默认把子视图裁在自己的内边距里面（[`clipToPadding`](../api/view-group/cliptopadding.md) 默认是 `true`），投阴影的视图贴着父视图内边距的边时，那一边的阴影可能被裁掉，四周用 `layout.margin` 留出空隙。

### 按下时浮起来

```js
card.addEventListener('click', () => {
  card.translationZ = card.translationZ === 0 ? 8 : 0;
});
```

**效果**：每点一次卡片，在原来的高度上多浮起 8 dp 或落回去。

视图实际的高度是 `elevation` 加 [`translationZ`](../api/view/translationz.md)。`elevation` 写静止时的高度，`translationZ` 写临时的变化，[`animate()`](../api/view/animate.md) 也能让它动起来。

### 阴影的颜色

```js
card.outlineSpotShadowColor = '#3366cc';
card.outlineAmbientShadowColor = 'rgba(0, 0, 0, 0.3)';
```

**效果**：阴影带一点蓝色。

阴影由两部分叠成：[`outlineSpotShadowColor`](../api/view/outlinespotshadowcolor.md) 是有方向的那一部分，[`outlineAmbientShadowColor`](../api/view/outlineambientshadowcolor.md) 是四周均匀的那一部分。两个默认都是黑色。

## 让内容也裁成背景的形状

背景是圆角时，视图里的图片、子视图还是方的，四个角会露出来。写 [`clipToOutline`](../api/view/cliptooutline.md)，超出轮廓的部分就不画：

```js
const photoCard = new LinearLayout();
const bg = new GradientDrawable();
bg.color = '#ffffff';
bg.cornerRadius = 16;
photoCard.background = bg;
photoCard.clipToOutline = true;
```

**效果**：`photoCard` 里放的图片和子视图，四个角也被裁成 16 dp 的圆角。

## 按下时的水波

[`RippleDrawable`](../api/ripple-drawable.md) 平时画它的 `content`，按下时在上面画一片从手指位置扩散开的水波：

```js
const base = new GradientDrawable();
base.color = '#3366cc';
base.cornerRadius = 8;
const ripple = new RippleDrawable('#ffffff40');
ripple.content = base;
button.background = ripple;
button.addEventListener('click', () => {
  console.log('点了');
});
```

**效果**：按钮平时是蓝色的圆角；按住时一片半透明的白色扩散开，限在圆角里。

- 构造的参数是水波的颜色，一般带透明度，比如 `'#ffffff40'`、`'#00000020'`。
- 水波限在 `content` 的范围里；没有 `content` 时限在视图的范围里。要另外指定范围，写 [`mask`](../api/ripple-drawable/mask.md)：水波只画在 `mask` 不透明的地方，`mask` 自己不显示。
- 平时没有底色的一行（列表里的一项），不写 `content` 就行：`row.background = new RippleDrawable('#00000020')`。
- 水波跟着视图被按下出现，视图要能被点：加了 `click` 监听器，或者 [`isClickable`](../api/view/isclickable.md) 是 `true`。

## 几个视图共用一个背景

```js
const shared = new GradientDrawable();
shared.color = '#ffffff';
shared.cornerRadius = 8;
const rows = ['早餐', '午餐', '晚餐'].map((name) => {
  const row = new TextView();
  row.text = name;
  row.background = shared;
  return row;
});
shared.color = '#fff8e1';
console.log(rows.length);
```

**效果**：放进页面后，三行都是浅黄色的圆角背景：最后一次改颜色对每一行都生效。

`Drawable` 的属性随时能改，改了用着它的每个视图都跟着变。只想让其中一行变，给那一行换一个新的 `GradientDrawable`。`Drawable` 里的长度是 dp，视图放进页面后按那个页面的密度换成像素。

## 整个背景半透明

```js
const bg = new GradientDrawable();
bg.color = '#3366cc';
bg.alpha = 0.5;
card.background = bg;
```

**效果**：卡片的背景是半透明的蓝色，卡片上的文字不受影响。

[`Drawable` 的 `alpha`](../api/drawable/alpha.md) 只作用于这个 `Drawable`。要让整个视图连同文字一起半透明，用视图的 [`alpha`](../api/view/alpha.md)。

## 把视图模糊

从 Android 12 起，用 [`RenderEffect`](../api/render-effect.md) 把整个视图模糊。Android 11 上全局没有 `RenderEffect`，先判断：

```js
const balance = new TextView();
balance.text = '余额 ¥ 12,345.00';
if (typeof RenderEffect !== 'undefined') {
  balance.renderEffect = RenderEffect.createBlurEffect({ radiusX: 8, radiusY: 8 });
}
balance.addEventListener('click', () => {
  balance.renderEffect = null;
});
```

**效果**：Android 12 起，放进页面后余额模糊得看不清，点一下变清楚；Android 11 上一直是清楚的。

- 模糊的是这个视图自己画出来的内容，不是它后面的东西。
- 半径的单位是 dp，越大越模糊；两个方向可以不一样。
- 写 `null` 去掉模糊。

## 盖在内容上面的一层

[`foreground`](../api/view/foreground.md) 和 `background` 一样收一个 `Drawable`，但画在视图的内容上面：

```js
card.foreground = new ColorDrawable('#00000033');
```

**效果**：卡片连同上面的文字，盖上一层 20% 的黑色，看起来变暗了。

适合做「不可用」时变暗、选中时加一层颜色。写 `null` 去掉。

## 参见

- [`Drawable`](../api/drawable.md)、[`ColorDrawable`](../api/color-drawable.md)、[`GradientDrawable`](../api/gradient-drawable.md)、[`RippleDrawable`](../api/ripple-drawable.md)、[`RenderEffect`](../api/render-effect.md)
- [`View`](../api/view.md)：`background`、`elevation`、`outlineProvider` 这些属性
- [颜色](../api/colors.md)：颜色的写法
- [单位](../api/units.md)：为什么是 dp
- [让视图动起来](animation.md)：让高度、透明度动起来
