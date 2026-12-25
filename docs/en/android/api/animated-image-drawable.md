---
type: reference
native: android.graphics.drawable.AnimatedImageDrawable
status: partial
---

# `AnimatedImageDrawable`

**`AnimatedImageDrawable`** is an animated image: an image such as a multi-frame GIF or an animated WebP that plays frame by frame over time. It is a [`Drawable`](drawable.md); write it to an [`ImageView`](image-view.md)'s [`drawable`](image-view/drawable.md) or a view's [`background`](view/background.md) and it shows on the view, and call [`start()`](animated-image-drawable/start.md) to start playing.

The same animated image can be used on several views at once. These views show the same frame and play and stop together: `start()`, `stop()`, [`repeatCount`](animated-image-drawable/repeatcount.md) and the events exist only once, and each event is dispatched only once, not once per view. Each `ImageView`'s [`imageAlpha`](image-view/imagealpha.md) and [`colorFilter`](image-view/colorfilter.md) are independent.

It is not a view and isn't either free or attached: you can use it as soon as you have it, and you can call `start()` and `stop()` even when it hasn't been written to any view, but it has to be drawn on the screen for you to see it move.

**Inheritance**: `EventTarget` → [`Drawable`](drawable.md) → `AnimatedImageDrawable`

To play an animated image, make it play only a few times, or stop it, see the guide [Showing images](../guides/images.md).

## Constructor

It can't be created with `new`. `new AnimatedImageDrawable()` throws:

```
TypeError: Illegal constructor: AnimatedImageDrawable is created by AImageDecoder.decodeDrawable()
```

An animated image comes from decoding an animated image file with [`AImageDecoder.decodeDrawable()`](a-image-decoder/decodedrawable.md).

## Instance properties

Also inherits [`alpha`](drawable/alpha.md) (the opacity, 0 to 1) and [`colorFilter`](drawable/colorfilter.md) (a tint with one color) from [`Drawable`](drawable.md).

| Property | Description |
| --- | --- |
| [`repeatCount`](animated-image-drawable/repeatcount.md) | How many more times to repeat after the first pass, or loop forever |
| [`isRunning`](animated-image-drawable/isrunning.md) <small>read-only</small> | Whether it is playing |
| [`isAutoMirrored`](animated-image-drawable/isautomirrored.md) | Whether it is drawn flipped left to right when the view lays out right to left. Each view decides from its own direction |

## Instance methods

| Method | Description |
| --- | --- |
| [`start()`](animated-image-drawable/start.md) | Starts playing |
| [`stop()`](animated-image-drawable/stop.md) | Stops playing |

## Events

| Event | Dispatched when |
| --- | --- |
| [`animationstart`](animated-image-drawable/animationstart-event.md) | Playing starts |
| [`animationend`](animated-image-drawable/animationend-event.md) | It has finished playing, or is stopped by `stop()` |

## Examples

### Playing an animated image

Starting from an empty app, play `assets/images/loading.gif` in a loop on the activity.

```js
application.addEventListener('activitycreate', async (e) => {
  const loading = new ImageView();
  loading.layout = { width: 64, height: 64 };
  e.activity.contentView = loading;

  const d = await AImageDecoder.decodeDrawable('images/loading.gif');
  loading.drawable = d;
  if (d instanceof AnimatedImageDrawable) {
    d.repeatCount = 'infinite';
    d.start();
  }
});
```

**Effect**: When decoding finishes, `loading.gif` plays in a loop in the 64 × 64 dp view on the activity.

### Playing once, then doing the next thing

```js
const d = await AImageDecoder.decodeDrawable('images/success.gif');
if (d instanceof AnimatedImageDrawable) {
  d.repeatCount = 0;
  d.addEventListener('animationend', () => {
    console.log('Finished playing');
  }, { once: true });
  d.start();
}
```

**Effect**: After `d` is written to a view that is on an activity, the animated image plays once and stops on the last frame, and the console prints `Finished playing`.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `(AnimatedImageDrawable) ImageDecoder.decodeDrawable(source)` | `await AImageDecoder.decodeDrawable(input)`, checked with `instanceof AnimatedImageDrawable` |
| `d.setRepeatCount(AnimatedImageDrawable.REPEAT_INFINITE)` | `d.repeatCount = 'infinite'` |
| `d.getRepeatCount()` | `d.repeatCount` |
| `d.isRunning()` | `d.isRunning` |
| `d.setAutoMirrored(true)` | `d.isAutoMirrored = true` |
| `d.start()` / `d.stop()` | `d.start()` / `d.stop()` |
| `d.registerAnimationCallback(callback)` | `d.addEventListener('animationstart', …)`, `d.addEventListener('animationend', …)` |

## See also

- [`AImageDecoder.decodeDrawable()`](a-image-decoder/decodedrawable.md): decodes an animated image
- [`ImageView`](image-view.md): shows an animated image
- [`Drawable`](drawable.md): `alpha`
- [Showing images](../guides/images.md)
