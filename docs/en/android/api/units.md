---
type: concept
---

# Units

Nacre's Android APIs use **native physical pixels (`px`)** directly for screen lengths and coordinates, milliseconds for time (nanoseconds for `Choreographer` frame callbacks), and degrees for angles.

## Lengths and coordinates: native pixels (`px`)

The runtime performs no implicit `dp` scaling. All view sizes, positions, spacing, drawing dimensions, and window insets are expressed directly in native physical pixels (`px`), matching the underlying Android Java/Kotlin APIs:

- View positions, sizes, and padding: `left`, `top`, `right`, `bottom`, `width`, `height`, `measuredWidth`, `measuredHeight`, `minimumWidth`, `minimumHeight`, `setPadding(left, top, right, bottom)`, `paddingLeft`, `paddingTop`, `paddingRight`, `paddingBottom`, `elevation`, `translationX`, `translationY`, `scrollX`, `scrollY`.
- Layout parameters: `LayoutParams` (`width`, `height`), `MarginLayoutParams` (`setMargins(left, top, right, bottom)`, `leftMargin`, etc.).
- Window insets and animation bounds: [`Insets`](insets.md) (`left`, `top`, `right`, `bottom`), [`WindowInsets`](window-insets.md) (`getInsets()`, etc.), [`WindowInsetsAnimation`](window-insets-animation.md) (`lowerBound`, `upperBound`).
- Touch and back gestures: [`MotionEvent`](motion-event.md) pointer coordinates, [`BackEvent`](back-event.md) `touchX` and `touchY`.
- Drawing and bitmaps: [`Bitmap`](bitmap.md), [`Canvas`](canvas.md), [`Paint`](paint.md) `strokeWidth` and `textSize`.

### Converting `dp` in JS: `activity.density`

To size layouts or spacing in density-independent pixels (`dp`), multiply by [`activity.density`](activity.md) (which matches `activity.configuration.density`):

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const dp = (n) => Math.round(n * activity.density);

  const box = new View(activity);
  box.setPadding(dp(16), dp(12), dp(16), dp(12));
  box.layoutParams = new LayoutParams(LayoutParams.MATCH_PARENT, dp(48));
});
```

**Notes**: `activity.density` is the physical-pixel multiplier for 1 dp (for example, `2.625` on a 420 dpi device). `activity.configuration` also provides dp-based reference window dimensions `screenWidthDp`, `screenHeightDp`, and `smallestScreenWidthDp`.

### Coordinate direction

The origin is at the top left, x increases to the right, and y increases downward. A view's `left`, `top`, `right`, and `bottom` are relative to its parent's top-left corner.

## Text size

[`TextView`](text-view.md) offers two ways to configure text size:

- `textSize` property: reads and writes the size directly in native pixels (`px`).
- `setTextSize(unit, size)` method: matches Android's `TextView.setTextSize(int unit, float size)`, taking a `TypedValue` unit constant as the first argument (for example, `0` for `COMPLEX_UNIT_PX`, `1` for `COMPLEX_UNIT_DIP`, `2` for `COMPLEX_UNIT_SP`).
- [`AbsoluteSizeSpan`](absolute-size-span.md): `new AbsoluteSizeSpan(size, dip?)`, where `dip` defaults to `false` (`px`) and interprets `size` as `dp` when `true`.

The system font scale factor is available on `activity.configuration.fontScale`. When display density or font scale changes, the activity dispatches `configurationchange`.

## Time: milliseconds and nanoseconds

- Animation durations (`duration`, `durationMillis`, `startDelay`), touch timestamps (`downTime`, `eventTime`), timers, `performance.now()`, and `requestAnimationFrame()` callbacks all use **milliseconds**.
- [`Choreographer`](choreographer.md) `postFrameCallback()` delivers `frameTimeNanos` in **nanoseconds**.

## Angles: degrees

Rotation angles are in degrees, with positive values clockwise (for example, `view.rotation = 90`).

## Unitless numbers

| Value | Meaning |
| --- | --- |
| Opacity `alpha` | Ratio from 0 to 1 (`View.alpha`, `WindowInsetsAnimation.alpha`), where 0 is fully transparent |
| Scale `scaleX`, `scaleY` | Multiplier, where 1 is the original size |
| Letter spacing `letterSpacing` | Multiplier of the font size (em) |
| Animation progress & interpolation | Ratio from 0 to 1 (`fraction`, `interpolatedFraction`, `BackEvent.progress`) |
| Weight `LinearLayoutParams.weight` | Share of remaining space |

## Comparison with Android native APIs

| Java | JS |
| --- | --- |
| `view.setPadding(px, px, px, px)` | `view.setPadding(px, px, px, px)` |
| `TypedValue.applyDimension(COMPLEX_UNIT_DIP, 16, metrics)` | `16 * activity.density` |
| `tv.setTextSize(TypedValue.COMPLEX_UNIT_PX, 42)` | `tv.setTextSize(0, 42)` or `tv.textSize = 42` |
| `getResources().getDisplayMetrics().density` | `activity.density` or `activity.configuration.density` |
| `v.setRotation(90)` | `v.rotation = 90` |

## See also

- [How the runtime works](how-it-works.md)
- [`Activity`](activity.md): `density` and `configuration`
- [`TextView`](text-view.md): `textSize` and `setTextSize()`
