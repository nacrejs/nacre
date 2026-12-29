---
type: concept
---

# Colors

In Nacre's Android APIs, colors are **32-bit ARGB integers** (`number`), matching Android's `android.graphics.Color`. You can construct or parse them using the static constants and methods on `Color`.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const label = new TextView(activity);
  label.text = 'Colored text';
  label.setTextColor(Color.parseColor('#FF3366CC'));
  label.background = new ColorDrawable(Color.argb(40, 51, 102, 204));
  activity.setContentView(label);
});
```

## `Color` constants and methods

`Color` cannot be constructed with `new` (`new Color()` throws `TypeError`); all members are static:

### Static constants

| Constant | Meaning |
| --- | --- |
| `Color.BLACK` | Opaque black |
| `Color.BLUE` | Opaque blue |
| `Color.CYAN` | Opaque cyan |
| `Color.DKGRAY` | Opaque dark gray |
| `Color.GRAY` | Opaque gray |
| `Color.GREEN` | Opaque green |
| `Color.LTGRAY` | Opaque light gray |
| `Color.MAGENTA` | Opaque magenta |
| `Color.RED` | Opaque red |
| `Color.TRANSPARENT` | Fully transparent (`0x00000000`) |
| `Color.WHITE` | Opaque white |
| `Color.YELLOW` | Opaque yellow |

### Constructing and extracting components

| Method | Description |
| --- | --- |
| `Color.argb(alpha, red, green, blue)` | Packs four 0–255 integers into a 32-bit ARGB integer |
| `Color.rgb(red, green, blue)` | Packs red, green, and blue (0–255) into an opaque color integer (`alpha = 255`) |
| `Color.parseColor(colorString)` | Parses `#RRGGBB`, `#AARRGGBB`, or standard Android color names (such as `'red'`, `'blue'`); throws if invalid |
| `Color.alpha(color)` | Extracts the 0–255 alpha component |
| `Color.red(color)` | Extracts the 0–255 red component |
| `Color.green(color)` | Extracts the 0–255 green component |
| `Color.blue(color)` | Extracts the 0–255 blue component |

> **Note**: `Color.parseColor()` follows Android's convention where 8-digit hex puts alpha **first** (`#AARRGGBB`), opposite to CSS `#RRGGBBAA`. Semi-transparent red is `'#80FF0000'`, not `'#FF000080'`.

## Passing integers directly

You can also pass signed 32-bit integers directly (typically written `0xff112233 | 0` or produced via `Color.argb` / `Color.parseColor`):

```js
const c = Color.argb(0xff, 0x12, 0x34, 0x56);
console.log(Color.alpha(c), Color.red(c), Color.green(c), Color.blue(c));
// 255 18 52 86
```

For tint properties that expect a color state list (such as `ImageView.imageTintList`, `View.backgroundTintList`, or `View.foregroundTintList`), use `ColorStateList.valueOf(color)` or `colorStateList.withAlpha(alpha)`.

## Dark mode

Views and color values do not update automatically when the system switches to dark mode. Read `activity.configuration.isNightModeActive` and re-apply colors inside the activity's `configurationchange` event:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout(activity);
  const label = new TextView(activity);
  label.text = 'Follows dark mode';
  root.addView(label);
  activity.setContentView(root);

  const applyTheme = () => {
    const dark = activity.configuration.isNightModeActive;
    root.background = new ColorDrawable(dark ? Color.parseColor('#FF121212') : Color.WHITE);
    label.setTextColor(dark ? Color.WHITE : Color.BLACK);
  };
  applyTheme();
  activity.addEventListener('configurationchange', applyTheme);
});
```

## Comparison with Android native APIs

| Java | JS |
| --- | --- |
| `tv.setTextColor(Color.parseColor("#3366CC"))` | `tv.setTextColor(Color.parseColor('#3366CC'))` |
| `tv.setTextColor(Color.argb(128, 255, 0, 0))` | `tv.setTextColor(Color.argb(128, 255, 0, 0))` |
| `Color.TRANSPARENT` | `Color.TRANSPARENT` |
| `view.setBackground(new ColorDrawable(Color.RED))` | `view.background = new ColorDrawable(Color.RED)` |

## See also

- [`ColorDrawable`](color-drawable.md): solid-color background drawable
- [`GradientDrawable`](gradient-drawable.md): rounded corners, strokes, and gradients
- [`Activity`](activity.md): `configuration.isNightModeActive` and `configurationchange`
- [Backgrounds, corners, borders, and shadows](../guides/appearance.md)
