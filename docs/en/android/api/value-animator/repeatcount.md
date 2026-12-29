---
type: reference
native: "android.animation.ValueAnimator#setRepeatCount"
---

# `ValueAnimator`: `repeatCount` property

The **`repeatCount`** property is how many times the animation repeats after the first pass.

## Value

An integer 0 or greater, or `Infinity`.

- Readable: yes.
- Writable: yes. It can be written at any time, and the animator doesn't need to be in an activity.
- Default: `0`: play only one pass.
- A fraction is truncated toward zero: writing `2.9` reads back `2`.
- `Infinity`: repeat forever, and `end` is not dispatched until [`cancel()`](../animator/cancel.md) is called.
- Each time a repetition starts, one [`repeat`](../animator/repeat-event.md) is dispatched.
- Whether a repetition restarts from the beginning or plays backward is decided by [`repeatMode`](repeatmode.md).

### Invalid values

- A negative number: throws `RangeError`: `repeatCount: expected a non-negative integer or Infinity`.
- Can't be converted to a number (`'infinite'`, `NaN`): throws `TypeError`: `repeatCount: expected a non-negative integer or Infinity`. For infinite repetition, write `Infinity`.
- After a throw the value doesn't change.

## Examples

```js
const blink = new ValueAnimator({ values: [1, 0], duration: 400 });
blink.repeatCount = Infinity;
blink.repeatMode = 'reverse';
blink.start();
console.log(blink.repeatCount);
```

**Result**: The console prints `Infinity`. The animation repeats until `blink.cancel()` is called.

## Corresponding Android API

`ValueAnimator.setRepeatCount(int)` and `getRepeatCount()`. Java's `ValueAnimator.INFINITE` (-1) is written as `Infinity`.

## See also

- [`repeatMode`](repeatmode.md)
- The [`repeat`](../animator/repeat-event.md) event
