---
type: concept
---

# Units

In Nacre's Android API, lengths on the screen are always in dp, times in milliseconds, and angles in degrees. Every numeric property in the documentation is labeled with its unit; this page gives the definition of each unit and how to convert it.

## Lengths and coordinates: dp

Lengths, coordinates, sizes, and spacing on the screen are all in **dp** (density-independent pixels). This includes padding (`paddingTop`), margins (`layout.margin`), a view's position and size (`frame`), corner radii, shadow offsets, scroll positions, and window insets.

dp is a length unit independent of the screen's pixel density. How many pixels 1 dp takes on the screen is determined by the device, and the runtime converts automatically when it hands values to the system. Layout code uses only dp and doesn't need to adjust numbers per device.

### How many pixels 1 dp is

The [`density`](configuration/density.md) in an activity's configuration says how many pixels 1 dp takes in each direction:

```js
application.addEventListener('activitycreate', (e) => {
  console.log(e.activity.configuration.density);
});
```

**Result**

- On a Pixel 6 (with the display size at the factory setting) it prints `2.625`: 1 dp is 2.625 pixels.

To draw a line 1 pixel high, write the height as `1 / density` dp:

```js
application.addEventListener('activitycreate', (e) => {
  const density = e.activity.configuration.density ?? 1;
  const line = new View();
  line.layout = { width: 'matchParent', height: 1 / density };
});
```

**Effect**: After `line` is put in an activity, it is exactly 1 pixel high.

### Fractions

dp can be fractional, and the value you write reads back unchanged. When handing values to the system, where the system needs whole pixels (padding, a view's width and height), the value is rounded to the nearest integer, and a nonzero value is at least 1 pixel; where the system accepts fractions (translation, corner radii), the value is converted as a fraction directly, so an animation that changes position frame by frame doesn't stutter.

### When the user changes the display size

When the user changes "Display size" in the system settings, `density` changes with it. The runtime hands every dp value written on the activity's views to the system again at the new density; the values in JS don't change, and your code doesn't need to handle it. To know that the density changed, listen for the activity's [`configurationchange`](activity/configurationchange-event.md) event.

### Coordinate direction

The origin is at the top left, x increases to the right, and y increases downward. A view's [`frame`](view/frame.md) is relative to its parent's top left.

### Left and right versus start and end

Most properties related to the horizontal direction use start and end for the two sides, not left and right: `paddingStart`, `paddingEnd`, `margin.start`. In languages written left to right, start is the left side; when the system language is written right to left, such as Arabic or Hebrew, start is the right side.

## Text size: dp, following the system's font size

The unit of [`TextView`](text-view.md)'s text size `textSize` is also dp, and what you write is the size when the system font size is at its default.

When `fontScaling` is `true` (the default), the text size scales up and down with the font size the user sets in the system settings: if the user makes the font larger, text written with the same `textSize = 16` is displayed larger. Line height, the distance from the first line's and last line's baselines, and the range of auto-sizing also change along with it. When `fontScaling` is `false`, these are fixed dp.

To read how large the text size is actually drawn, read [`resolvedTextSize`](text-view/resolvedtextsize.md).

## Pixels in images

A bitmap's ([`Bitmap`](bitmap.md)) width and height, the size specified when decoding, and the crop range are in **pixels**: they say how many dots there are in the image data, and have nothing to do with the screen. How large the image is when displayed on the screen is determined by the size of the view displaying it, and that size is in dp.

## Time: milliseconds

Durations and instants are in milliseconds, consistent with timers and `performance.now()`:

- An animation's duration `duration` and delay `startDelay`.
- The instant of a touch event (`eventTime` of [`MotionEvent`](motion-event.md)). It uses the same clock as `performance.now()`, so you can subtract them directly.
- The instant received by a [`requestAnimationFrame()`](request-animation-frame.md) callback.

## Angles: degrees

Rotation angles are in degrees, and positive is clockwise. For example, `rotation = 90` rotates 90° clockwise.

## Speed: dp per second

The speed of finger movement (measured by [`VelocityTracker`](velocity-tracker.md), carried by fling events) is in dp/second.

## Numbers without a unit

| Value | What it is |
| --- | --- |
| Opacity `alpha` | A ratio from 0 to 1, where 0 is fully transparent |
| Scale `scaleX`, `scaleY` | A multiplier, where 1 is the original size |
| Letter spacing `letterSpacing` | A multiple of the text size (em), where 0.1 is one tenth of the text size |
| Animation progress, the input and output of interpolators | A ratio from 0 to 1 |
| Weight `layout.weight` | The number of shares when dividing the remaining space |

## Comparison with Android's native style

| Java | JS |
| --- | --- |
| `TypedValue.applyDimension(COMPLEX_UNIT_DIP, 16, metrics)` to convert to pixels, then `setPadding(px, …)` | `view.paddingStart = 16` |
| `tv.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16)` | `tv.textSize = 16` (`fontScaling` is `true`) |
| `tv.setTextSize(TypedValue.COMPLEX_UNIT_DIP, 16)` | `tv.textSize = 16; tv.fontScaling = false` |
| `getResources().getDisplayMetrics().density` | `activity.configuration.density` |
| `v.setRotation(90)` | `v.rotation = 90` |

## See also

- [How the runtime works](how-it-works.md)
- [`Configuration`](configuration.md): `density` and other configuration
- [`TextView`](text-view.md): text size and `fontScaling`
