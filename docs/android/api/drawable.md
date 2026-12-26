---
type: reference
native: android.graphics.drawable.Drawable
status: partial
---

# `Drawable`

**`Drawable`** 表示能画在视图上的一样东西：一块颜色、一个带圆角和边框的形状、按下时的水波、一张图片。它本身不是视图，不在视图树上，由视图的属性引用：

- 视图的 [`background`](view/background.md)（画在内容后面）和 [`foreground`](view/foreground.md)（画在内容上面）
- [`ImageView`](image-view.md) 的 `drawable`（要显示的图片）
- [`RippleDrawable`](ripple-drawable.md) 的 [`content`](ripple-drawable/content.md) 和 [`mask`](ripple-drawable/mask.md)
- 滚动条的滑块和轨道，比如 [`verticalScrollbarThumbDrawable`](view/verticalscrollbarthumbdrawable.md)

`Drawable` 是抽象类，不能直接 `new`，用的是它的子类。

**继承关系**：`EventTarget` → `Drawable`

怎么用它们做背景、圆角、边框、渐变和水波，见指南[设置背景、圆角、边框和阴影](../guides/appearance.md)。

## 构造函数

不能用 `new` 创建。`new Drawable()` 抛 `TypeError`：

```
Illegal constructor: Drawable is abstract and cannot be constructed; use ColorDrawable, GradientDrawable or RippleDrawable
```

直接继承 `Drawable` 的 JS 类 `new` 时也抛这个错。继承它的子类可以：`class Card extends GradientDrawable {}` 能 `new`。

## 子类

| 类 | 画什么 |
| --- | --- |
| [`ColorDrawable`](color-drawable.md) | 用一种颜色填满 |
| [`GradientDrawable`](gradient-drawable.md) | 矩形、椭圆、线、圆环，填纯色或渐变，带圆角和边框 |
| [`RippleDrawable`](ripple-drawable.md) | 按下时的水波，下面可以垫另一个 `Drawable` |
| [`BitmapDrawable`](bitmap-drawable.md) | 一张位图 |
| [`AnimatedImageDrawable`](animated-image-drawable.md) | 一张动图（GIF、动态 WebP 等） |

## 实例属性

| 属性 | 说明 |
| --- | --- |
| [`alpha`](drawable/alpha.md) | 整个 `Drawable` 的不透明度，0–1 |
| [`level`](drawable/level.md) | 级别，0–10000 整数（配合 `useLevel` 按比例绘制） |
| [`colorFilter`](drawable/colorfilter.md) | 用一种颜色给画出来的东西上色 |

子类各自的属性见它们的类页。

## 事件

`Drawable` 自己不派发事件。它继承 `EventTarget`，是因为子类 [`AnimatedImageDrawable`](animated-image-drawable.md) 会派发动图开始播放、结束播放的事件。

## 一个 `Drawable` 用在几个视图上

`Drawable` 的属性在任何时候都能读写，读回的是写进去的值，和它有没有用在视图上无关。

- **同一个 `Drawable` 可以同时用在几个视图上。** 比如一组卡片共用一个背景。
- **改了它的属性，用着它的每个视图都跟着变。** 不需要重新写 `background`。
- **长度是 dp。** 视图放进页面之后，运行时按这个页面的密度把 dp 换成像素；用户改了显示大小时按新的密度重新换算，代码不需要处理。
- 只想改其中一个视图，就给那个视图换一个新的 `Drawable`。

## 示例

### 页面上的一张卡片

从空白 App 开始，在页面上放一张白色的圆角卡片，卡片下面是浅灰色的页面底色。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.paddingStart = 16;
  root.paddingEnd = 16;
  root.background = new ColorDrawable('#f2f2f7');

  const card = new TextView();
  card.text = '本月账单 ¥ 1,280.00';
  card.textSize = 18;
  card.paddingStart = 16;
  card.paddingTop = 16;
  card.paddingEnd = 16;
  card.paddingBottom = 16;
  const cardBg = new GradientDrawable();
  cardBg.color = '#ffffff';
  cardBg.cornerRadius = 12;
  card.background = cardBg;

  root.addView(card);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top + 16;
  });
});
```

**效果**

- 页面是浅灰色的。
- 状态栏下面是一张白色的卡片，四个角是 12 dp 的圆角，文字和卡片边缘隔 16 dp。

### 几张卡片共用一个背景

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
console.log(rows.every((row) => row.background === shared));
```

**结果**：控制台输出 `true`。放进页面后，三行的背景都是浅黄色：最后一次改颜色对每一行都生效。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `view.setBackgroundColor(Color.WHITE)` | `view.background = new ColorDrawable('#ffffff')` |
| `view.setBackground(drawable)` | `view.background = drawable` |
| `drawable.setAlpha(128)` | `drawable.alpha = 0.5` |
| `drawable.setColorFilter(new PorterDuffColorFilter(c, PorterDuff.Mode.SRC_IN))` | `drawable.colorFilter = { color: '#…', mode: 'srcIn' }` |
| `drawable.mutate()` | 不需要：同一个 `Drawable` 用在几个视图上，改它就是改所有的；要分开就各用一个 |

## 参见

- [设置背景、圆角、边框和阴影](../guides/appearance.md)
- [`View`](view.md)：`background`、`foreground`
- [颜色](colors.md)：颜色的写法
