---
type: reference
native: android.graphics.drawable.RippleDrawable
status: partial
---

# `RippleDrawable`

**`RippleDrawable`** represents the ripple shown on press: when the user presses and holds a view, a patch of color spreads out from the finger's position, and fades out after release. The ripple is drawn on top of [`content`](ripple-drawable/content.md), which is the base that is always shown, such as a button's fill color.

The ripple appears only when the view is pressed, so the view has to be tappable: it has a [`click`](view/click-event.md) listener, or [`isClickable`](view/isclickable.md) is `true`.

**Inheritance**: `EventTarget` → [`Drawable`](drawable.md) → `RippleDrawable`

To make a button with a ripple, see the guide [Set backgrounds, rounded corners, borders and shadows](../guides/appearance.md#ripple-on-press).

## Constructor

[`RippleDrawable()`](ripple-drawable/constructor.md)

Creates a ripple from one color, with no base and no mask.

## Instance properties

It also inherits [`alpha`](drawable/alpha.md) and [`colorFilter`](drawable/colorfilter.md) from [`Drawable`](drawable.md).

| Property | Description |
| --- | --- |
| [`color`](ripple-drawable/color.md) | The color of the ripple |
| [`effectColor`](ripple-drawable/effectcolor.md) | The color of the sparkling grain inside the ripple. Android 12 and later only |
| [`radius`](ripple-drawable/radius.md) | The maximum radius the ripple spreads to, in dp |
| [`content`](ripple-drawable/content.md) | The `Drawable` drawn under the ripple |
| [`mask`](ripple-drawable/mask.md) | The `Drawable` that limits where the ripple is drawn |
| [`isAutoMirrored`](ripple-drawable/isautomirrored.md) | Whether it is drawn flipped left to right when the view lays out right to left |

## Where the ripple is drawn

- With a `mask`, the ripple is drawn only where the `mask` is opaque. The `mask` itself isn't shown; it only limits the area.
- Without a `mask` but with `content`, the ripple is limited to the area of `content`.
- With neither, the ripple is limited to the area of the view.

When `content` is a [`GradientDrawable`](gradient-drawable.md) with rounded corners, the ripple is also limited to within the rounded corners.

## Examples

### A button with a ripple

Starting from a blank app, make a blue button with rounded corners that shows a white ripple when pressed.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.paddingStart = 24;
  root.paddingEnd = 24;

  const button = new TextView();
  button.text = 'Confirm payment';
  button.textColor = '#ffffff';
  button.textSize = 17;
  button.gravity = ['centerHorizontal', 'centerVertical'];
  button.layout = { width: 'matchParent', height: 48 };

  const base = new GradientDrawable();
  base.color = '#3366cc';
  base.cornerRadius = 8;
  const ripple = new RippleDrawable('#ffffff40');
  ripple.content = base;
  button.background = ripple;

  button.addEventListener('click', () => {
    console.log('Pay');
  });

  root.addView(button);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top + 24;
  });
});
```

**Effect**

- Below the status bar is a blue button with rounded corners, filling the width and 48 dp high, with the text "Confirm payment" in the middle.
- While the button is pressed and held, a patch of semi-transparent white spreads out from the finger's position, limited to within the rounded corners; after release it fades out, and the console prints `Pay`.

### A transparent base

```js
const row = new TextView();
row.text = 'Log out';
row.background = new RippleDrawable('#00000020');
row.addEventListener('click', () => {
  console.log('Log out');
});
```

**Effect**: `row` has no fill color normally; when pressed, a light gray ripple appears within its area.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `new RippleDrawable(ColorStateList.valueOf(c), content, mask)` | `const r = new RippleDrawable('#…'); r.content = content; r.mask = mask` |
| `r.setColor(ColorStateList.valueOf(c))` | `r.color = '#…'` |
| `r.setRadius(px)` / `RippleDrawable.RADIUS_AUTO` | `r.radius = 40` (dp) / `r.radius = null` |
| `r.setDrawableByLayerId(android.R.id.mask, d)` | `r.mask = d` |
| `r.setEffectColor(ColorStateList.valueOf(c))` (Android 12 and later) | `r.effectColor = '#…'` |
| `r.setAutoMirrored(true)` | `r.isAutoMirrored = true` |

## See also

- [Set backgrounds, rounded corners, borders and shadows](../guides/appearance.md#ripple-on-press)
- [`GradientDrawable`](gradient-drawable.md): often used as the base under a ripple
- [`View`: `foreground`](view/foreground.md): put the ripple above the content
