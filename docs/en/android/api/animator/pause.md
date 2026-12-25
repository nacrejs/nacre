---
type: reference
native: "android.animation.Animator#pause"
---

# `Animator`: `pause()` method

The **`pause()`** method pauses an animator that is playing, leaving the value at its current position. You can continue with [`resume()`](resume.md) later.

## Syntax

```
pause()
```

### Parameters

None.

### Return value

None (`undefined`).

### Exceptions

None.

## Description

- Right after the call, [`isPaused`](../value-animator/ispaused.md) is `true`.
- [`pause`](pause-event.md) is dispatched a little later.
- A pause is not an end, and `end` is not dispatched.

## Examples

```js
const slow = new ValueAnimator({ values: [0, 1], duration: 2000 });
slow.start();
setTimeout(() => {
  slow.pause();
  console.log(slow.isPaused);
}, 500);
```

**Result**: After 0.5 seconds the console prints `true`, and the value stays midway.

## Corresponding Android API

`Animator.pause()`.

## See also

- [`resume()`](resume.md): continue
- [`cancel()`](cancel.md): stop, without continuing
