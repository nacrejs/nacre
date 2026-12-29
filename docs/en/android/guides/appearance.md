# Setting backgrounds, rounded corners, borders, and shadows

This guide explains how to style views with backgrounds and foregrounds: solid colors, rounded corners, borders, gradients, rings, outline clipping, elevation shadows, and custom [`Canvas`](../api/canvas.md) drawing.

View backgrounds and foregrounds are [`Drawable`](../api/drawable.md) instances assigned to [`View.background`](../api/view.md) or [`View.foreground`](../api/view.md). Colors are 32-bit ARGB integers (see [`Color`](../api/color.md)), and drawing/drawable dimensions are in native pixels (px).

## Recommended practices

- **Use [`ColorDrawable`](../api/color-drawable.md)** for plain solid fills; use [`GradientDrawable`](../api/gradient-drawable.md) for rounded corners, strokes, dashes, gradients, ovals, or rings.
- **Set `clipToOutline = true`** when you want child content clipped to a rounded background outline.
- **Use `View.elevation`** with an opaque background fill to cast shadows.
- **For custom vector or shader artwork**, draw onto a mutable [`Bitmap`](../api/bitmap.md) with [`Canvas`](../api/canvas.md), [`Paint`](../api/paint.md), and [`Path`](../api/path.md), then wrap it in a [`BitmapDrawable`](../api/bitmap-drawable.md).

## First example

Place a rounded, bordered, elevated white card on a light gray page.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const px = (dp) => Math.round(dp * activity.density);

  const page = new LinearLayout(activity);
  page.orientation = 'vertical';
  page.background = new ColorDrawable(Color.parseColor('#f2f2f7'));
  page.setPadding(px(16), px(24), px(16), px(16));

  const card = new TextView(activity);
  card.text = 'Monthly statement $1,280.00';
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

## Solid color backgrounds

```js
card.background = new ColorDrawable(Color.parseColor('#fff8e1'));
```

Update `ColorDrawable.color` at any time to redraw attached views:

```js
const bg = new ColorDrawable(Color.WHITE);
card.background = bg;
bg.color = Color.LTGRAY;
```

Assign `null` to `background` to remove the background.

## Rounded corners

```js
const bg = new GradientDrawable();
bg.setColor(Color.WHITE);
bg.cornerRadius = px(12);
card.background = bg;
```

For per-corner radii, pass 8 numbers (top-left, top-right, bottom-right, bottom-left, each as `[rx, ry]` in px) to `setCornerRadii()`:

```js
const sheet = new GradientDrawable();
sheet.setColor(Color.WHITE);
const r = px(16);
sheet.setCornerRadii([r, r, r, r, 0, 0, 0, 0]);
card.background = sheet;
```

## Borders and dashed strokes

Use `GradientDrawable.setStroke(width, color, dashWidth?, dashGap?)` in px:

```js
const dashed = new GradientDrawable();
dashed.cornerRadius = px(8);
dashed.setStroke(px(1), Color.parseColor('#3366cc'), px(6), px(3));
card.background = dashed;
```

## Gradients

Pass `orientation` and `colors` to `new GradientDrawable(orientation, colors)` or call `setColors(colors, offsets?)`:

```js
const banner = new GradientDrawable('leftRight', [
  Color.parseColor('#4facfe'),
  Color.parseColor('#00f2fe'),
]);
banner.cornerRadius = px(8);
card.background = banner;
```

With normalized `0`–`1` stop offsets or radial/sweep types:

```js
const glow = new GradientDrawable();
glow.gradientType = 'radialGradient';
glow.gradientRadius = px(100);
glow.setGradientCenter(0.5, 0.5);
glow.setColors([Color.WHITE, Color.BLUE], [0.2, 1]);
card.background = glow;
```

## Ovals and level-driven rings

```js
const dot = new View(activity);
dot.layoutParams = new LinearLayoutParams(px(12), px(12));
const circle = new GradientDrawable();
circle.shape = 'oval';
circle.setColor(Color.RED);
dot.background = circle;
```

Combine `shape = 'ring'`, `useLevel = true`, and `level` (`0..10000`) to sweep a partial ring:

```js
const ring = new GradientDrawable();
ring.shape = 'ring';
ring.useLevel = true;
ring.innerRadiusRatio = 3;
ring.thicknessRatio = 10;
ring.setColor(Color.GREEN);
ring.level = 7500; // 75% sweep (270 deg)
```

## Outline clipping and shadows

Set `clipToOutline = true` so child views and contents clip to the rounded background outline:

```js
const card = new LinearLayout(activity);
const bg = new GradientDrawable();
bg.setColor(Color.WHITE);
bg.cornerRadius = px(16);
card.background = bg;
card.clipToOutline = true;
card.elevation = px(6);
```

## Alpha, tinting, and foregrounds

- [`Drawable.alpha`](../api/drawable.md) (`0..255` integer) controls only the drawable's opacity; [`View.alpha`](../api/view.md) (`0..1` float) affects the entire view and its contents.
- [`View.backgroundTintList`](../api/view.md) and [`View.foregroundTintList`](../api/view.md) accept a [`ColorStateList`](../api/color-state-list.md).
- [`View.foreground`](../api/view.md) draws on top of the view's contents, such as a dimming overlay: `card.foreground = new ColorDrawable(Color.argb(0x33, 0, 0, 0))`.

## Custom drawing with `Canvas` and `Paint`

```js
const bmp = Bitmap.createBitmap(120, 120, 'argb8888');
const canvas = new Canvas(bmp);
const paint = new Paint(Paint.ANTI_ALIAS_FLAG);
paint.shader = new LinearGradient(0, 0, 120, 120, Color.RED, Color.BLUE, 'clamp');
canvas.drawCircle(60, 60, 50, paint);

const view = new View(activity);
view.background = new BitmapDrawable(activity, bmp);
```

## See also

- [`Drawable`](../api/drawable.md), [`ColorDrawable`](../api/color-drawable.md), [`GradientDrawable`](../api/gradient-drawable.md), [`BitmapDrawable`](../api/bitmap-drawable.md)
- [`Color`](../api/color.md), [`ColorStateList`](../api/color-state-list.md)
- [`Canvas`](../api/canvas.md), [`Paint`](../api/paint.md), [`Path`](../api/path.md), [`Shader`](../api/shader.md)
- [`View`](../api/view.md)
