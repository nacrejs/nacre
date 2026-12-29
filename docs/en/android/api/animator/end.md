---
type: reference
native: "android.animation.Animator#end"
---

# `Animator`: `end()` method

The **`end()`** method makes an animator stop playing and jump straight to the end.

## Syntax

```
end()
```

### Parameters

None.

### Return value

None (`undefined`).

### Exceptions

`ValueAnimator` doesn't throw. `ObjectAnimator` throws when the target view is not attached to a window:

**`DOMException`** (`InvalidStateError`)

- The target view is not attached to a window: `Failed to execute 'end' on 'ObjectAnimator': target View is not attached to a window`.

## Description

- The value jumps to the last value of [`values`](../value-animator/values.md), and the view property changed by an `ObjectAnimator` also jumps to that value.
- [`end`](end-event.md) is dispatched. If `end()` is called before playback has started, [`start`](start-event.md) is dispatched first, then `end`.
- [`cancel`](cancel-event.md) is not dispatched.
- If `start()` is called right after `end()`, the first `end` is still dispatched and the second play runs normally.

## Examples

```js
const bar = new ValueAnimator({ values: [0, 1], duration: 5000 });
bar.addEventListener('end', () => { console.log(bar.animatedValue); });
bar.start();
bar.end();
```

**Result**: The console prints `1`, without waiting 5 seconds.

## Corresponding Android API

`Animator.end()`.

## See also

- [`cancel()`](cancel.md): stop at the current value
- [`currentPlayTime`](../value-animator/currentplaytime.md): jump to a moment in the middle
