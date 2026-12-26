---
type: reference
native: android.graphics.drawable.Drawable
status: partial
---

# `Drawable`

**`Drawable`** represents something that can be drawn on a view: a block of color, a shape with rounded corners and a border, a ripple shown on press, an image. It is not a view and is not in the view tree; views refer to it through properties:

- A view's [`background`](view/background.md) (drawn behind the content) and [`foreground`](view/foreground.md) (drawn over the content)
- The `drawable` of an [`ImageView`](image-view.md) (the image to show)
- The [`content`](ripple-drawable/content.md) and [`mask`](ripple-drawable/mask.md) of a [`RippleDrawable`](ripple-drawable.md)
- The thumb and track of scrollbars, such as [`verticalScrollbarThumbDrawable`](view/verticalscrollbarthumbdrawable.md)

`Drawable` is an abstract class and can't be created with `new` directly; you use its subclasses.

**Inheritance**: `EventTarget` → `Drawable`

For how to use them for backgrounds, rounded corners, borders, gradients and ripples, see the guide [Set backgrounds, rounded corners, borders and shadows](../guides/appearance.md).

## Constructor

It can't be created with `new`. `new Drawable()` throws `TypeError`:

```
Illegal constructor: Drawable is abstract and cannot be constructed; use ColorDrawable, GradientDrawable or RippleDrawable
```

A JS class that extends `Drawable` directly also throws this error on `new`. Subclasses of it can: `class Card extends GradientDrawable {}` can be created with `new`.

## Subclasses

| Class | What it draws |
| --- | --- |
| [`ColorDrawable`](color-drawable.md) | Fills with one color |
| [`GradientDrawable`](gradient-drawable.md) | A rectangle, oval, line or ring, filled with a solid color or a gradient, with rounded corners and a border |
| [`RippleDrawable`](ripple-drawable.md) | A ripple shown on press, which can sit on top of another `Drawable` |
| [`BitmapDrawable`](bitmap-drawable.md) | A bitmap |
| [`AnimatedImageDrawable`](animated-image-drawable.md) | An animated image (GIF, animated WebP and so on) |

## Instance properties

| Property | Description |
| --- | --- |
| [`alpha`](drawable/alpha.md) | The opacity of the whole `Drawable`, 0–1 |
| [`level`](drawable/level.md) | Level, an integer 0–10000 (used with `useLevel` for proportional drawing) |
| [`colorFilter`](drawable/colorfilter.md) | Tints what it draws with a color |

For the properties of each subclass, see its class page.

## Events

`Drawable` itself dispatches no events. It inherits `EventTarget` because its subclass [`AnimatedImageDrawable`](animated-image-drawable.md) dispatches events for an animated image starting and ending playback.

## One `Drawable` used by several views

The properties of a `Drawable` can be read and written at any time, and what you read back is what you wrote, whether or not it is used on a view.

- **The same `Drawable` can be used on several views at once.** For example, a group of cards sharing one background.
- **When you change its properties, every view using it changes.** There is no need to write `background` again.
- **Lengths are in dp.** After a view is put in an activity, the runtime converts dp to pixels with that activity's density; when the user changes the display size it converts again with the new density, and your code doesn't need to handle it.
- To change only one of the views, give that view a new `Drawable`.

## Examples

### A card on the activity

Starting from a blank app, put a white card with rounded corners on the activity, on a light gray activity background.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.paddingStart = 16;
  root.paddingEnd = 16;
  root.background = new ColorDrawable('#f2f2f7');

  const card = new TextView();
  card.text = 'This month: $1,280.00';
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

**Effect**

- The activity is light gray.
- Below the status bar is a white card with 12 dp rounded corners on all four corners, with 16 dp between the text and the card's edges.

### Several cards sharing one background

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
console.log(rows.every((row) => row.background === shared));
```

**Result**: The console prints `true`. After they are put in an activity, all three rows have a light yellow background: the last color change applies to every row.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `view.setBackgroundColor(Color.WHITE)` | `view.background = new ColorDrawable('#ffffff')` |
| `view.setBackground(drawable)` | `view.background = drawable` |
| `drawable.setAlpha(128)` | `drawable.alpha = 0.5` |
| `drawable.setColorFilter(new PorterDuffColorFilter(c, PorterDuff.Mode.SRC_IN))` | `drawable.colorFilter = { color: '#…', mode: 'srcIn' }` |
| `drawable.mutate()` | Not needed: when the same `Drawable` is used on several views, changing it changes all of them; to separate them, use one each |

## See also

- [Set backgrounds, rounded corners, borders and shadows](../guides/appearance.md)
- [`View`](view.md): `background`, `foreground`
- [Colors](colors.md): how to write colors
