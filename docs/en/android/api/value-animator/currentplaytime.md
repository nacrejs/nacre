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
- For an `ObjectAnimator`, the target view must be in an activity when you write it; after writing, the target view's property also jumps to the value of that moment.

### Invalid values

- A negative number: throws `RangeError`: `currentPlayTime: expected a number not less than 0, got -1`.
- Not a finite number: throws `TypeError`, for example `currentPlayTime: expected a finite number, got "x"`.
- The target view of an `ObjectAnimator` is free: throws `DOMException` (`InvalidStateError`): `Failed to execute 'currentPlayTime': the view is not attached to an activity`.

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
