---
type: reference
native: "android.animation.ValueAnimator#setCurrentPlayTime"
---

# `ValueAnimator`: `currentPlayTime` property

The **`currentPlayTime`** property is which millisecond of a pass the animation has played to. Write it to make the animation jump to that moment.

## Value

A number, 0 or greater, in milliseconds.

- Readable: yes. What you read is the system's value at that moment, not counting [`startDelay`](startdelay.md).
- Writable: yes. After writing, [`animatedValue`](animatedvalue.md) and [`animatedFraction`](animatedfraction.md) immediately become the values of that moment.
- It is rounded to a whole millisecond when handed to the system.
- When written as [`duration`](duration.md), `animatedValue` is the last value.
- After writing it on an `ObjectAnimator`, the target view's property also updates to the value of that moment.

### Invalid values

- A negative number: throws `RangeError`: `currentPlayTime: expected a non-negative number`.
- Not a finite number: throws `TypeError`, for example `currentPlayTime: expected a finite number, got "x"`.

## Examples

```js
const seek = new ValueAnimator({ values: [0, 100], duration: 300, interpolator: new LinearInterpolator() });
seek.currentPlayTime = 150;
console.log(seek.currentPlayTime, seek.animatedValue);
seek.currentPlayTime = 300;
console.log(seek.animatedValue);
```

**Result**: The console prints `150 50` first, then `100`.

## Corresponding Android API

`ValueAnimator.setCurrentPlayTime(long)` and `getCurrentPlayTime()`. Java's `setCurrentFraction(f)` is written as `currentPlayTime = duration × f`.

## See also

- [`animatedValue`](animatedvalue.md)
- [`end()`](../animator/end.md): jump straight to the end
