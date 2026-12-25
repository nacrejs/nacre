---
type: reference
native: "android.animation.ValueAnimator#setDuration"
---

# `ValueAnimator`: `duration` property

The **`duration`** property is how long the animation takes to play one pass, in milliseconds.

## Value

A number, 0 or greater.

- Readable: yes. What you read back is the number you wrote.
- Writable: yes. It can be written at any time, and the animator doesn't need to be in an activity.
- Default: `300`.
- With repetition, every pass takes this long. [`startDelay`](startdelay.md) is not included.
- The actual duration is also multiplied by the system's animator duration scale, [`application.animatorDurationScale`](../application/animatordurationscale.md). With a scale of 0 the animation ends as soon as it starts.
- It is rounded to a whole millisecond when handed to the system, and what you read back is still the number you wrote.
- A new value written during playback takes effect on the next play.

### Invalid values

- A negative number: throws `RangeError`: `duration: expected a number not less than 0, got -1`.
- Not a finite number (`'long'`, `NaN`, `Infinity`): throws `TypeError`, for example `duration: expected a finite number, got "long"`.
- After a throw the value doesn't change. A number in a string is converted as usual: `'250'` gives 250.

## Examples

```js
const fade = new ValueAnimator({ values: [0, 1] });
console.log(fade.duration);
fade.duration = 1000;
console.log(fade.duration);
```

**Result**: The console prints `300` first, then `1000`.

## Corresponding Android API

`ValueAnimator.setDuration(long)` and `getDuration()`. Java's setter returns the animator itself for chaining; in JS it is a property.

## See also

- [`startDelay`](startdelay.md): how long to wait before starting
- [`repeatCount`](repeatcount.md): how many times to repeat
