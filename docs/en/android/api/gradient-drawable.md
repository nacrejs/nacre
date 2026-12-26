---
type: reference
native: android.graphics.drawable.GradientDrawable
status: partial
---

# `GradientDrawable`

**`GradientDrawable`** represents a shape: a rectangle, an oval, a line or a ring, filled with a solid color or a gradient, optionally with rounded corners and a border. Cards, buttons, tags, the round base of an avatar, dividers and progress rings all use it to draw their backgrounds.

All settings are properties; after creating one, you write them one by one. Properties can be read and written at any time; the same `GradientDrawable` can be used on several views at once, and changing a property changes every view. See [`Drawable`](drawable.md#one-drawable-used-by-several-views).

**Inheritance**: `EventTarget` → [`Drawable`](drawable.md) → `GradientDrawable`

For how to use it for rounded cards, borders and gradients, see the guide [Set backgrounds, rounded corners, borders and shadows](../guides/appearance.md).

## Constructor

[`GradientDrawable()`](gradient-drawable/constructor.md)

Creates a rectangle with no fill, no rounded corners and no border: nothing is visible when it is drawn, until you write a color or a border.

## Instance properties

It also inherits [`alpha`](drawable/alpha.md) and [`level`](drawable/level.md) from [`Drawable`](drawable.md).

Shape:

| Property | Description |
| --- | --- |
| [`shape`](gradient-drawable/shape.md) | Rectangle, oval, line or ring |

Fill:

| Property | Description |
| --- | --- |
| [`color`](gradient-drawable/color.md) | Solid color fill |
| [`colors`](gradient-drawable/colors.md) | The colors of a gradient, optionally with positions |
| [`gradientType`](gradient-drawable/gradienttype.md) | Linear, radial or sweep gradient |
| [`orientation`](gradient-drawable/orientation.md) | The direction of a linear gradient |
| [`gradientCenterX`](gradient-drawable/gradientcenterx.md) | The x coordinate of the gradient center, as a fraction of the width |
| [`gradientCenterY`](gradient-drawable/gradientcentery.md) | The y coordinate of the gradient center, as a fraction of the height |
| [`gradientRadius`](gradient-drawable/gradientradius.md) | The radius of a radial gradient, in dp |

Rounded corners:

| Property | Description |
| --- | --- |
| [`cornerRadius`](gradient-drawable/cornerradius.md) | One corner radius for all four corners, in dp |
| [`cornerRadii`](gradient-drawable/cornerradii.md) | A separate corner radius for each corner, in dp |

Border:

| Property | Description |
| --- | --- |
| [`strokeWidth`](gradient-drawable/strokewidth.md) | The thickness of the border, in dp |
| [`strokeColor`](gradient-drawable/strokecolor.md) | The color of the border |
| [`strokeDashWidth`](gradient-drawable/strokedashwidth.md) | The length of each dash of a dashed line, in dp |
| [`strokeDashGap`](gradient-drawable/strokedashgap.md) | The gap between dashes, in dp |

Ring (when `shape` is `'ring'`):

| Property | Description |
| --- | --- |
| [`innerRadius`](gradient-drawable/innerradius.md) | The radius of the inner circle, in dp |
| [`innerRadiusRatio`](gradient-drawable/innerradiusratio.md) | Use a fraction of the width as the radius of the inner circle |
| [`thickness`](gradient-drawable/thickness.md) | The thickness of the ring, in dp |
| [`thicknessRatio`](gradient-drawable/thicknessratio.md) | Use a fraction of the width as the thickness of the ring |
| [`useLevel`](gradient-drawable/uselevel.md) | Whether drawing uses [`level`](drawable/level.md) |

Size:

| Property | Description |
| --- | --- |
| [`intrinsicWidth`](gradient-drawable/intrinsicwidth.md) | The width it wants, in dp |
| [`intrinsicHeight`](gradient-drawable/intrinsicheight.md) | The height it wants, in dp |

## Only one of solid color and gradient

The fill is either a solid color ([`color`](gradient-drawable/color.md)) or a gradient ([`colors`](gradient-drawable/colors.md)), not both:

- Writing a color to `color` sets `colors` to `null`.
- Writing a set of colors to `colors` sets `color` to `null`.
- Writing `null` to one removes only that kind; the other is unaffected. When both are `null` there is no fill, and only the border is drawn.

```js
const bg = new GradientDrawable();
bg.color = '#ffffff';
bg.colors = ['#ff0000', '#0000ff'];
console.log(bg.color);
```

**Result**: The console prints `null`. After the gradient is written, the solid color is removed.

## Examples

### A card with rounded corners and a border

Starting from a blank app, put a card on the activity with a white background, 8 dp rounded corners and a 1 dp light gray border.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.paddingStart = 16;
  root.paddingEnd = 16;

  const card = new TextView();
  card.text = 'Shipping address: 100 Example Road, Pudong, Shanghai';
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

**Effect**: Below the status bar is a white card with 8 dp rounded corners on all four corners and a thin 1 dp light gray line around the edge.

### A left-to-right gradient

```js
const banner = new View();
banner.layout = { width: 'matchParent', height: 120 };
const gradient = new GradientDrawable();
gradient.colors = ['#4facfe', '#00f2fe'];
gradient.orientation = 'leftRight';
banner.background = gradient;
```

**Effect**: After it is put in an activity, `banner` is a banner 120 dp high, with the color going from blue on the left to cyan on the right.

### A circle

```js
const dot = new View();
dot.layout = { width: 12, height: 12 };
const circle = new GradientDrawable();
circle.shape = 'oval';
circle.color = '#ff3b30';
dot.background = circle;
```

**Effect**: After it is put in an activity, `dot` is a red dot 12 dp in diameter.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `new GradientDrawable()` | `new GradientDrawable()` |
| `new GradientDrawable(Orientation.LEFT_RIGHT, colors)` | `d.orientation = 'leftRight'; d.colors = ['#…', '#…']` |
| `d.setShape(GradientDrawable.OVAL)` | `d.shape = 'oval'` |
| `d.setColor(c)` | `d.color = '#…'` |
| `d.setColors(colors, offsets)` | `d.colors = [{ color: '#…', offset: 0 }, …]` |
| `d.setCornerRadius(px)` | `d.cornerRadius = 8` (dp) |
| `d.setCornerRadii(radii)` | `d.cornerRadii = [8, 8, 8, 8, 0, 0, 0, 0]` (dp) |
| `d.setStroke(width, color, dashWidth, dashGap)` | Four properties: `d.strokeWidth`, `d.strokeColor`, `d.strokeDashWidth`, `d.strokeDashGap` |
| `d.setGradientCenter(x, y)` | `d.gradientCenterX = x; d.gradientCenterY = y` |
| `d.setSize(w, h)` | `d.intrinsicWidth = w; d.intrinsicHeight = h` (dp) |
| −1 as in `d.setInnerRadius(-1)` | `d.innerRadius = null` |

## See also

- [Set backgrounds, rounded corners, borders and shadows](../guides/appearance.md)
- [`ColorDrawable`](color-drawable.md): use it when you only want a block of solid color
- [`RippleDrawable`](ripple-drawable.md): a ripple shown on press, which can sit on top of a `GradientDrawable`
- [Colors](colors.md): how to write colors
