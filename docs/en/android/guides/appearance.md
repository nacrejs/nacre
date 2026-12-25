# Set backgrounds, rounded corners, borders and shadows

This guide covers how to set a background on a view: a solid color, rounded corners, a border, a gradient, a shadow cast according to elevation, a ripple shown on press, and blurring a view.

A view's background is a [`Drawable`](../api/drawable.md). A `Drawable` is "something that can be drawn": it is not a view and is not in the view tree, and it is shown only when written to a view's [`background`](../api/view/background.md). Rounded corners, borders and gradients are properties of the `Drawable`, not of the view.

## Recommended practice

- **Use [`GradientDrawable`](../api/gradient-drawable.md) for backgrounds.** Solid color, rounded corners, border, dashed line and gradient are all its properties. When you only want a block of solid color with no rounded corners, [`ColorDrawable`](../api/color-drawable.md) is simpler.
- **Views with the same style share one `Drawable`.** Change a property once, and every view using it changes. To change only one of them, give it a new `Drawable`.
- **Use `elevation` for shadows, and give the view a background filled with a color.** The shape of the shadow follows the shape of the background by default.
- **Add a ripple to views that can be tapped.** Put the original background in the `content` of a [`RippleDrawable`](../api/ripple-drawable.md), then write that `RippleDrawable` to `background`.
- **Check whether `RenderEffect` exists before blurring.** There is no such class on Android 11.

## A first example

Starting from a blank app, put a white card with rounded corners and a shadow on a light gray activity, and below it a blue button that shows a ripple when pressed.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const page = new LinearLayout();
  page.orientation = 'vertical';
  page.background = new ColorDrawable('#f2f2f7');

  const card = new TextView();
  card.text = 'This month: $1,280.00';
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
  button.text = 'Repay';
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
    console.log('Repay');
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

**Effect**

- The activity is light gray. Below the status bar is a white card with 12 dp rounded corners on all four corners and a faint shadow all around.
- 16 dp below the card is a blue button with rounded corners, 48 dp high. While it is pressed and held, a patch of semi-transparent white spreads out from the finger's position; after release, the console prints `Repay`.

To try one of the sections below on its own, write these lines first, then follow them with that section's code:

```js
const card = new TextView();
card.text = 'A card';
const button = new TextView();
button.text = 'A button';
```

## Set a solid color background

```js
card.background = new ColorDrawable('#fff8e1');
```

**Effect**: After it is put in an activity, the whole area of the card is light yellow.

For how to write colors, see [Colors](../api/colors.md). The color of a `ColorDrawable` can still be changed later:

```js
const bg = new ColorDrawable('#ffffff');
card.background = bg;
bg.color = '#eeeeee';
```

**Effect**: After it is put in an activity, the card turns light gray, with no need to write `background` again.

Writing `null` to `background` removes the background, and the view goes back to transparent.

## Add rounded corners

```js
const bg = new GradientDrawable();
bg.color = '#ffffff';
bg.cornerRadius = 12;
card.background = bg;
```

**Effect**: The card is white, with 12 dp rounded corners on all four corners.

- When the radius is at least half the view's height, the two ends of the short side are semicircles, which suits capsule-shaped buttons.
- Only the background has rounded corners; the content inside the view is still square. To clip the content to rounded corners too, see [Clip the content to the shape of the background](#clip-the-content-to-the-shape-of-the-background).

### Different corners

```js
const sheet = new GradientDrawable();
sheet.color = '#ffffff';
sheet.cornerRadii = [16, 16, 16, 16, 0, 0, 0, 0];
card.background = sheet;
```

**Effect**: The top two corners have 16 dp rounded corners and the bottom two are square, which suits a panel that slides up from the bottom of the screen.

[`cornerRadii`](../api/gradient-drawable/cornerradii.md) is 8 numbers: starting at the top-left corner and going clockwise, with each corner giving the horizontal radius first, then the vertical radius. After `cornerRadius` is written, `cornerRadii` goes back to `null`, and the four corners are the same again.

## Add a border

```js
const bg = new GradientDrawable();
bg.color = '#ffffff';
bg.cornerRadius = 8;
bg.strokeWidth = 1;
bg.strokeColor = '#dddddd';
card.background = bg;
```

**Effect**: A thin 1 dp light gray line runs around the card, and the line turns with the rounded corners.

- When `strokeWidth` is 0 (the default) there is no border.
- When handed to the system the border is converted to a whole number of pixels, at least 1 pixel unless it is 0, so `0.5` can be drawn too.

### A dashed border

```js
const dashed = new GradientDrawable();
dashed.strokeWidth = 1;
dashed.strokeColor = '#3366cc';
dashed.strokeDashWidth = 6;
dashed.strokeDashGap = 3;
card.background = dashed;
```

**Effect**: A blue dashed line all around, each dash 6 dp long with 3 dp between. `color` isn't written, so inside the frame is transparent.

## Fill with a gradient

```js
const banner = new GradientDrawable();
banner.colors = ['#4facfe', '#00f2fe'];
banner.orientation = 'leftRight';
card.background = banner;
```

**Effect**: The card goes from blue on the left to cyan on the right.

- [`orientation`](../api/gradient-drawable/orientation.md) is the direction of the gradient, from the first color to the last, with 8 values: `'topBottom'` (the default), `'bottomTop'`, `'leftRight'`, `'rightLeft'`, and the four diagonals `'tlBr'`, `'brTl'`, `'trBl'`, `'blTr'` (`'tlBr'` is top-left to bottom-right).
- Only one of solid color and gradient can exist: after writing `colors`, `color` becomes `null`; after writing `color`, `colors` becomes `null`.

### Give each color a position

```js
const fade = new GradientDrawable();
fade.colors = [
  { color: '#00000000', offset: 0 },
  { color: '#00000000', offset: 0.6 },
  { color: '#00000099', offset: 1 },
];
card.background = fade;
```

**Effect**: The top 60% of the card is transparent, and from there downward it gradually darkens, which suits laying over the bottom of an image so the white text on top is readable.

`offset` is from 0 (start) to 1 (end). In one array, either every item has a position or none does.

### Radial and sweep gradients

```js
const glow = new GradientDrawable();
glow.colors = ['#ffffff', '#3366cc'];
glow.gradientType = 'radialGradient';
glow.gradientRadius = 100;
card.background = glow;
```

**Effect**: From white at the center of the card, it turns blue in rings going outward, with a radius of 100 dp.

A radial gradient must have [`gradientRadius`](../api/gradient-drawable/gradientradius.md) written: when it isn't written, the radius is 0.5 pixels. The center is in the middle by default; move it with [`gradientCenterX`](../api/gradient-drawable/gradientcenterx.md) and [`gradientCenterY`](../api/gradient-drawable/gradientcentery.md), in fractions of the width and height. `'sweepGradient'` makes the color go once around the center.

## Draw a circle

```js
const dot = new View();
dot.layout = { width: 12, height: 12 };
const circle = new GradientDrawable();
circle.shape = 'oval';
circle.color = '#ff3b30';
dot.background = circle;
```

**Effect**: After it is put in an activity, `dot` is a red dot 12 dp in diameter. When the view isn't square, it is drawn as an ellipse.

[`shape`](../api/gradient-drawable/shape.md) also has `'line'` (a horizontal line, drawn with the border) and `'ring'` (a ring).

## Cast a shadow

```js
const bg = new GradientDrawable();
bg.color = '#ffffff';
bg.cornerRadius = 12;
card.background = bg;
card.elevation = 8;
```

**Effect**: The card floats above the activity, with a patch of shadow beneath it, and the shadow's four corners are rounded too.

- [`elevation`](../api/view/elevation.md) is the height at which the view floats above its parent, in dp, default 0, with no shadow.
- The shape of the shadow is the view's **outline**, decided by [`outlineProvider`](../api/view/outlineprovider.md), which defaults to `'background'`: take the shape of the background. So to get a shadow, the view needs a background filled with a color. When there is no background but you want a shadow, write `outlineProvider = 'bounds'`, and the shadow is cast from the view's rectangle.
- The shadow is drawn outside the view's area. A parent by default clips its children inside its own padding ([`clipToPadding`](../api/view-group/cliptopadding.md) defaults to `true`), so when a view casting a shadow sits against the edge of its parent's padding, the shadow on that side may be clipped; leave a gap all around with `layout.margin`.

### Rise when pressed

```js
card.addEventListener('click', () => {
  card.translationZ = card.translationZ === 0 ? 8 : 0;
});
```

**Effect**: Each time the card is tapped, it floats 8 dp higher than its original height, or drops back.

The view's actual height is `elevation` plus [`translationZ`](../api/view/translationz.md). Write the resting height in `elevation` and temporary changes in `translationZ`; [`animate()`](../api/view/animate.md) can also animate it.

### The color of the shadow

```js
card.outlineSpotShadowColor = '#3366cc';
card.outlineAmbientShadowColor = 'rgba(0, 0, 0, 0.3)';
```

**Effect**: The shadow has a touch of blue.

The shadow is made of two parts layered together: [`outlineSpotShadowColor`](../api/view/outlinespotshadowcolor.md) is the directional part, and [`outlineAmbientShadowColor`](../api/view/outlineambientshadowcolor.md) is the part that is even all around. Both default to black.

## Clip the content to the shape of the background

When the background has rounded corners, the images and child views inside the view are still square, and the four corners show. Write [`clipToOutline`](../api/view/cliptooutline.md), and the part beyond the outline isn't drawn:

```js
const photoCard = new LinearLayout();
const bg = new GradientDrawable();
bg.color = '#ffffff';
bg.cornerRadius = 16;
photoCard.background = bg;
photoCard.clipToOutline = true;
```

**Effect**: The images and child views placed in `photoCard` are also clipped to 16 dp rounded corners on all four corners.

## Ripple on press

A [`RippleDrawable`](../api/ripple-drawable.md) normally draws its `content`, and when pressed it draws a ripple on top of it, spreading out from the finger's position:

```js
const base = new GradientDrawable();
base.color = '#3366cc';
base.cornerRadius = 8;
const ripple = new RippleDrawable('#ffffff40');
ripple.content = base;
button.background = ripple;
button.addEventListener('click', () => {
  console.log('Tapped');
});
```

**Effect**: The button is blue with rounded corners normally; while it is pressed and held, a patch of semi-transparent white spreads out, limited to within the rounded corners.

- The constructor argument is the color of the ripple, usually with opacity, such as `'#ffffff40'` or `'#00000020'`.
- The ripple is limited to the area of `content`; when there is no `content`, to the area of the view. To specify a different area, write [`mask`](../api/ripple-drawable/mask.md): the ripple is drawn only where the `mask` is opaque, and the `mask` itself isn't shown.
- For a row that has no fill color normally (an item in a list), just leave out `content`: `row.background = new RippleDrawable('#00000020')`.
- The ripple appears as the view is pressed, so the view has to be tappable: it has a `click` listener, or [`isClickable`](../api/view/isclickable.md) is `true`.

## Several views sharing one background

```js
const shared = new GradientDrawable();
shared.color = '#ffffff';
shared.cornerRadius = 8;
const rows = ['Breakfast', 'Lunch', 'Dinner'].map((name) => {
  const row = new TextView();
  row.text = name;
  row.background = shared;
  return row;
});
shared.color = '#fff8e1';
console.log(rows.length);
```

**Effect**: After they are put in an activity, all three rows have a light yellow background with rounded corners: the last color change applies to every row.

The properties of a `Drawable` can be changed at any time, and every view using it changes with it. To make only one of the rows change, give that row a new `GradientDrawable`. Lengths in a `Drawable` are in dp, and after the view is put in an activity they are converted to pixels with that activity's density.

## Make the whole background semi-transparent

```js
const bg = new GradientDrawable();
bg.color = '#3366cc';
bg.alpha = 0.5;
card.background = bg;
```

**Effect**: The card's background is a semi-transparent blue, and the text on the card isn't affected.

The [`alpha` of a `Drawable`](../api/drawable/alpha.md) applies only to that `Drawable`. To make the whole view semi-transparent along with its text, use the view's [`alpha`](../api/view/alpha.md).

## Blur a view

From Android 12, use [`RenderEffect`](../api/render-effect.md) to blur a whole view. On Android 11 there is no global `RenderEffect`, so check first:

```js
const balance = new TextView();
balance.text = 'Balance $ 12,345.00';
if (typeof RenderEffect !== 'undefined') {
  balance.renderEffect = RenderEffect.createBlurEffect({ radiusX: 8, radiusY: 8 });
}
balance.addEventListener('click', () => {
  balance.renderEffect = null;
});
```

**Effect**: From Android 12, after it is put in an activity the balance is too blurred to read, and tapping makes it clear; on Android 11 it is always clear.

- What is blurred is the content this view itself draws, not what is behind it.
- The radius is in dp; the larger it is, the blurrier; the two directions can differ.
- Write `null` to remove the blur.

## A layer over the content

[`foreground`](../api/view/foreground.md) takes a `Drawable` like `background` does, but draws it over the view's content:

```js
card.foreground = new ColorDrawable('#00000033');
```

**Effect**: The card, along with the text on it, gets a layer of 20% black over it and looks darker.

It suits dimming when "unavailable" and adding a layer of color when selected. Write `null` to remove it.

## See also

- [`Drawable`](../api/drawable.md), [`ColorDrawable`](../api/color-drawable.md), [`GradientDrawable`](../api/gradient-drawable.md), [`RippleDrawable`](../api/ripple-drawable.md), [`RenderEffect`](../api/render-effect.md)
- [`View`](../api/view.md): properties such as `background`, `elevation` and `outlineProvider`
- [Colors](../api/colors.md): how to write colors
- [Units](../api/units.md): why dp
- [Making views move](animation.md): animate elevation and opacity
