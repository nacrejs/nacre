---
type: reference
native: "android.animation.ValueAnimator#setStartDelay"
---

# `ValueAnimator`: `startDelay` property

The **`startDelay`** property is how long to wait after calling [`start()`](../animator/start.md) before playback begins, in milliseconds.

## Value

A number, 0 or greater.

- Readable: yes. You read back the number you wrote.
- Writable: yes. It can be written at any time; the animator doesn't need to be in an activity.
- Default: `0`.
- During the wait, [`isStarted`](isstarted.md) is `true` and [`isRunning`](isrunning.md) is `false`.
- [`currentPlayTime`](currentplaytime.md) doesn't count this wait.
- It is rounded to whole milliseconds when handed to the system, and you still read back the number you wrote.

### Invalid values

- A negative number: throws `RangeError`: `startDelay: expected a number not less than 0, got -5`.
- Not a finite number: throws `TypeError`, for example `startDelay: expected a finite number, got "x"`.
- After a throw the value doesn't change.

## Examples

```js
const later = new ValueAnimator({ values: [0, 1], startDelay: 500 });
later.start();
console.log(later.isStarted, later.isRunning);
```

**Result**: The console prints `true false`: it has started and is still waiting out the 500 milliseconds.

## Corresponding Android API

`ValueAnimator.setStartDelay(long)` and `getStartDelay()`.

## See also

- [`duration`](duration.md)
- The `delay` of [`View.animate()`](../view/animate.md)
