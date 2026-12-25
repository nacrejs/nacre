---
type: reference
native: "android.animation.ValueAnimator#getAnimatedValue"
---

# `ValueAnimator`: `animatedValue` property

The read-only **`animatedValue`** property is the animation's current value: the value computed from [`values`](values.md) according to the moment it has played to and the speed curve.

## Value

A number, a string, or `null`.

- Readable: yes. Each read is the system's value at that moment.
- Writable: no. Assigning to it throws `TypeError`.
- A numeric animation reads a number; a color animation reads a color string in the form `'#rrggbb'` or `'#rrggbbaa'` (lowercase letters, and without the last two digits when opaque).
- It is `null` when no value has been computed yet.
- Read in an [`update`](../animator/update-event.md) listener during playback, it gives this frame's value.
- After it finishes it stays at the last value; when canceled with [`cancel()`](../animator/cancel.md) it stays at the value of the moment of cancellation.
- After writing [`currentPlayTime`](currentplaytime.md) to jump to a moment, it reads that moment's value.
- The value is computed as a 32-bit float, so it may differ slightly from the decimal number, for example reading 0.30000001192092896 when it should be 0.3.

## Examples

```js
const move = new ValueAnimator({ values: [0, 100], interpolator: new LinearInterpolator() });
move.currentPlayTime = 150;
console.log(move.animatedValue);
```

**Result**: The console prints `50`. The default duration is 300 ms and the speed is constant, so at 150 ms it has gone halfway.

```js
const tint = new ValueAnimator({ values: ['#000000', '#ffffff'], interpolator: new LinearInterpolator() });
tint.currentPlayTime = 0;
console.log(tint.animatedValue);
```

**Result**: The console prints `#000000`.

## Corresponding Android API

`ValueAnimator.getAnimatedValue()`. Java returns an `Object` that you have to cast to `Float` or `Integer` yourself; in JS a numeric animation gives a number, and a color animation gives a color string directly, not an ARGB integer.

## See also

- [`animatedFraction`](animatedfraction.md): the progress
- The [`update`](../animator/update-event.md) event
