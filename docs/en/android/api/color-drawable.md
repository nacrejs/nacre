---
type: reference
native: android.graphics.drawable.ColorDrawable
status: partial
---

# `ColorDrawable`

**`ColorDrawable`** represents a block of solid color: it fills the area it covers with one color. Used as a view's [`background`](view/background.md), it is the view's base color.

For rounded corners, a border or a gradient, use [`GradientDrawable`](gradient-drawable.md).

**Inheritance**: `EventTarget` → [`Drawable`](drawable.md) → `ColorDrawable`

## Constructor

[`ColorDrawable()`](color-drawable/constructor.md)

Creates a block of solid color. Without a color, it is fully transparent.

## Instance properties

It also inherits [`alpha`](drawable/alpha.md) from [`Drawable`](drawable.md).

| Property | Description |
| --- | --- |
| [`color`](color-drawable/color.md) | The color |

## Examples

### Set a base color for the activity

Starting from a blank app, the activity is light gray, with a line of text on a white background in the middle.

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.background = new ColorDrawable('#f2f2f7');

  const note = new TextView();
  note.text = 'A line of text on white';
  note.background = new ColorDrawable('#ffffff');
  note.layout = { width: 'matchParent' };
  note.layout.margin = 16;

  root.addView(note);
  const activity = e.activity;
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top;
  });
});
```

**Effect**: The whole activity is light gray. Below the status bar is `note`: it fills the width, with 16 dp around it and a white background.

### Change the color

```js
const bar = new View();
const fill = new ColorDrawable('#4caf50');
bar.background = fill;
fill.color = '#f44336';
console.log(fill.color);
```

**Result**: The console prints `#f44336`. The background of `bar` changes from green to red, with no need to write `background` again.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `new ColorDrawable(Color.parseColor("#336699"))` | `new ColorDrawable('#336699')` |
| `new ColorDrawable()` | `new ColorDrawable()` |
| `d.setColor(c)` / `d.getColor()` | `d.color = '#…'` / `d.color` |
| `view.setBackgroundColor(c)` | `view.background = new ColorDrawable('#…')` |

## See also

- [`GradientDrawable`](gradient-drawable.md): a shape with rounded corners, a border or a gradient
- [Colors](colors.md): how to write colors
- [Set backgrounds, rounded corners, borders and shadows](../guides/appearance.md)
