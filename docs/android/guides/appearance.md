# 设置背景、圆角、边框和阴影

这一篇讲怎么给视图设背景和前景：纯色、圆角、边框、渐变、圆环、按轮廓裁剪与投阴影，以及用 [`Canvas`](../api/canvas.md) 自绘位图外观。

视图的背景是一个 [`Drawable`](../api/drawable.md)，写进视图的 [`background`](../api/view.md) 或 [`foreground`](../api/view.md) 属性。颜色用 32 位 ARGB 整数表示（见 [`Color`](../api/color.md)），Drawing 和 `Drawable` 中的尺寸单位均为原生像素（px）。

## 推荐的做法

- **纯色背景用 [`ColorDrawable`](../api/color-drawable.md)**；需要圆角、边框、虚线、渐变或圆形/圆环时用 [`GradientDrawable`](../api/gradient-drawable.md)。
- **需要把子内容也裁进圆角时**，给视图设 `clipToOutline = true`。
- **做阴影使用 `View.elevation`**，并为视图提供不透明的填充背景。
- **自定义复杂矢量或纹理绘制**，在可变 [`Bitmap`](../api/bitmap.md) 上用 [`Canvas`](../api/canvas.md)、[`Paint`](../api/paint.md) 和 [`Path`](../api/path.md) 画好后，包进 [`BitmapDrawable`](../api/bitmap-drawable.md)。

## 第一个例子

从空白 App 开始，在浅灰色的页面上放一张带圆角、边框和阴影的白色卡片。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const px = (dp) => Math.round(dp * activity.density);

  const page = new LinearLayout(activity);
  page.orientation = 'vertical';
  page.background = new ColorDrawable(Color.parseColor('#f2f2f7'));
  page.setPadding(px(16), px(24), px(16), px(16));

  const card = new TextView(activity);
  card.text = '本月账单 ¥ 1,280.00';
  card.textSize = px(18);
  card.setPadding(px(16), px(16), px(16), px(16));
  card.layoutParams = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);

  const cardBg = new GradientDrawable();
  cardBg.setColor(Color.WHITE);
  cardBg.cornerRadius = px(12);
  cardBg.setStroke(px(1), Color.parseColor('#e0e0e0'));
  card.background = cardBg;
  card.elevation = px(4);

  page.addView(card);
  activity.setContentView(page);
});
```

## 设纯色背景

```js
card.background = new ColorDrawable(Color.parseColor('#fff8e1'));
```

[`ColorDrawable`](../api/color-drawable.md) 的 `color` 可以随时修改，使用该背景的视图会自动更新：

```js
const bg = new ColorDrawable(Color.WHITE);
card.background = bg;
bg.color = Color.LTGRAY;
```

把 `background` 设为 `null` 可恢复透明。

## 加圆角

```js
const bg = new GradientDrawable();
bg.setColor(Color.WHITE);
bg.cornerRadius = px(12);
card.background = bg;
```

四个角半径不同时，用 `setCornerRadii()` 传入 8 个数字（按左上、右上、右下、左下顺序，每个角先水平半径、后竖直半径，单位 px）：

```js
const sheet = new GradientDrawable();
sheet.setColor(Color.WHITE);
const r = px(16);
sheet.setCornerRadii([r, r, r, r, 0, 0, 0, 0]);
card.background = sheet;
```

## 加边框与虚线边框

用 `GradientDrawable.setStroke(width, color, dashWidth?, dashGap?)` 设置实线或虚线边框（单位 px）：

```js
const dashed = new GradientDrawable();
dashed.cornerRadius = px(8);
dashed.setStroke(px(1), Color.parseColor('#3366cc'), px(6), px(3));
card.background = dashed;
```

## 填渐变

可以用构造函数 `new GradientDrawable(orientation, colors)` 或 `setColors(colors, offsets?)` 设置渐变：

```js
const banner = new GradientDrawable('leftRight', [
  Color.parseColor('#4facfe'),
  Color.parseColor('#00f2fe'),
]);
banner.cornerRadius = px(8);
card.background = banner;
```

带停止点偏移（`0`–`1`）或径向/扫描渐变：

```js
const glow = new GradientDrawable();
glow.gradientType = 'radialGradient';
glow.gradientRadius = px(100);
glow.setGradientCenter(0.5, 0.5);
glow.setColors([Color.WHITE, Color.BLUE], [0.2, 1]);
card.background = glow;
```

## 圆形与按 `level` 绘制的圆环

```js
const dot = new View(activity);
dot.layoutParams = new LinearLayoutParams(px(12), px(12));
const circle = new GradientDrawable();
circle.shape = 'oval';
circle.setColor(Color.RED);
dot.background = circle;
```

配合 `shape = 'ring'`、`useLevel = true` 和 `level`（`0..10000`）可以绘制按比例扫过的圆环：

```js
const ring = new GradientDrawable();
ring.shape = 'ring';
ring.useLevel = true;
ring.innerRadiusRatio = 3;
ring.thicknessRatio = 10;
ring.setColor(Color.GREEN);
ring.level = 7500; // 扫过 75%（270°）
```

## 裁剪内容与投阴影

背景是圆角时，默认只裁背景本身；设 `clipToOutline = true` 可以把视图内容和子视图一起按背景轮廓裁成圆角：

```js
const card = new LinearLayout(activity);
const bg = new GradientDrawable();
bg.setColor(Color.WHITE);
bg.cornerRadius = px(16);
card.background = bg;
card.clipToOutline = true;
card.elevation = px(6);
```

## 透明度、着色与前景

- [`Drawable.alpha`](../api/drawable.md) 为 `0..255` 整数，只调整该 `Drawable` 的不透明度；[`View.alpha`](../api/view.md) 为 `0..1` 浮点数，作用于整个视图及内容。
- [`View.backgroundTintList`](../api/view.md) 与 [`View.foregroundTintList`](../api/view.md) 接收 [`ColorStateList`](../api/color-state-list.md) 进行整体着色。
- [`View.foreground`](../api/view.md) 绘制在视图内容之上，例如为不可用或选中状态叠加一层半透明遮罩：`card.foreground = new ColorDrawable(Color.argb(0x33, 0, 0, 0))`。

## 用 `Canvas` 和 `Paint` 自绘

```js
const bmp = Bitmap.createBitmap(120, 120, 'argb8888');
const canvas = new Canvas(bmp);
const paint = new Paint(Paint.ANTI_ALIAS_FLAG);
paint.shader = new LinearGradient(0, 0, 120, 120, Color.RED, Color.BLUE, 'clamp');
canvas.drawCircle(60, 60, 50, paint);

const view = new View(activity);
view.background = new BitmapDrawable(activity, bmp);
```

## 参见

- [`Drawable`](../api/drawable.md)、[`ColorDrawable`](../api/color-drawable.md)、[`GradientDrawable`](../api/gradient-drawable.md)、[`BitmapDrawable`](../api/bitmap-drawable.md)
- [`Color`](../api/color.md)、[`ColorStateList`](../api/color-state-list.md)
- [`Canvas`](../api/canvas.md)、[`Paint`](../api/paint.md)、[`Path`](../api/path.md)、[`Shader`](../api/shader.md)
- [`View`](../api/view.md)
