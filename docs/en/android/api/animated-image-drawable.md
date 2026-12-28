---
type: reference
native: android.graphics.drawable.AnimatedImageDrawable
---

# `AnimatedImageDrawable`

**`AnimatedImageDrawable`** represents a playable animated image (such as animated GIF or WebP) decoded by [`AImageDecoder.decodeDrawable()`](a-image-decoder.md). Assign it via [`ImageView.setImageDrawable()`](image-view.md) or [`View.background`](view.md) and call `start()` to animate.

**Inheritance**: [`Drawable`](drawable.md) → `AnimatedImageDrawable`

See [Displaying images](../guides/images.md) for playback, looping, and stopping examples.

## Constructor

Cannot be constructed with `new`. `new AnimatedImageDrawable()` throws `TypeError`; obtain instances from [`AImageDecoder.decodeDrawable()`](a-image-decoder.md).

## Instance properties

Also inherits [`Drawable`](drawable.md) properties such as `alpha` and `colorFilter`.

| Property | Description |
| --- | --- |
| `isRunning` <small>read-only</small> | Whether the animation is currently playing |
| `repeatCount` | Number of repeats after the first pass (non-negative integer) or `'infinite'`; negative throws `RangeError`, invalid string/type throws `TypeError` |

## Instance methods

| Method | Description |
| --- | --- |
| `start()` | Starts playback |
| `stop()` | Stops playback |
| `addEventListener(type, callback, options?)` | Registers an event listener (supports `{ once }`) |
| `removeEventListener(type, callback)` | Removes an event listener |
| `dispatchEvent(event)` | Dispatches an [`Event`](event.md) |

## Events

| Event | Event class | When dispatched |
| --- | --- | --- |
| `animationstart` | [`Event`](event.md) | When animation playback starts |
| `animationend` | [`Event`](event.md) | When animation playback completes or `stop()` is called |

## Examples

```js
const d = await AImageDecoder.decodeDrawable('images/spin.gif');
if (d instanceof AnimatedImageDrawable) {
  d.repeatCount = 2;
  d.addEventListener('animationend', () => console.log('done'), { once: true });
  imageView.setImageDrawable(d);
  d.start();
}
```

## Corresponding Android API

`android.graphics.drawable.AnimatedImageDrawable`.

## See also

- [`AImageDecoder`](a-image-decoder.md)
- [`Drawable`](drawable.md)
- [`ImageView`](image-view.md)
- [Displaying images](../guides/images.md)
