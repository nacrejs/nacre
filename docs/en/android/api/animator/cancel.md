---
type: reference
native: "android.animation.Animator#cancel"
---

# `Animator`: `cancel()` method

The **`cancel()`** method stops an animator that is playing, leaving the value at its current position.

## Syntax

```
cancel()
```

### Parameters

None.

### Return value

None (`undefined`).

### Exceptions

None.

## Description

- [`cancel`](cancel-event.md) is dispatched first, then [`end`](end-event.md). Both events are dispatched a little later.
- The value stays at the moment of cancellation: [`animatedValue`](../value-animator/animatedvalue.md) is the midway value, and the view property changed by an `ObjectAnimator` also stays midway and doesn't change afterward.
- An animation whose [`repeatCount`](../value-animator/repeatcount.md) is `Infinity` can only be stopped this way.
- After cancellation [`isRunning`](../value-animator/isrunning.md) is `false`, and you can call `start()` again to play from the beginning.

## Examples

```js
const spin = new ValueAnimator({ values: [0, 360], duration: 1000, repeatCount: Infinity });
spin.addEventListener('cancel', () => { console.log('Canceled'); });
spin.addEventListener('end', () => { console.log('Ended', spin.animatedValue); });
spin.start();
setTimeout(() => { spin.cancel(); }, 2500);
```

**Result**: After 2.5 seconds the console prints `Canceled` first, then `Ended` and the value where it stopped (some number between 0 and 360).

## Corresponding Android API

`Animator.cancel()`.

## See also

- [`end()`](end.md): jump to the end, then stop
- [`pause()`](pause.md): pause, and play on later
