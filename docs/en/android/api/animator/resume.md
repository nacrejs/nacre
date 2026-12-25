---
type: reference
native: "android.animation.Animator#resume"
---

# `Animator`: `resume()` method

The **`resume()`** method makes an animator paused with [`pause()`](pause.md) play on from where it stopped.

## Syntax

```
resume()
```

### Parameters

None.

### Return value

None (`undefined`).

### Exceptions

None.

## Description

- Right after the call, [`isPaused`](../value-animator/ispaused.md) is `false`.
- [`resume`](resume-event.md) is dispatched a little later.
- What plays on is the remaining part, not a restart from the beginning.

## Examples

```js
const slow = new ValueAnimator({ values: [0, 1], duration: 2000 });
slow.addEventListener('pause', () => { console.log('Paused'); });
slow.addEventListener('resume', () => { console.log('Resumed'); });
slow.start();
setTimeout(() => { slow.pause(); }, 500);
setTimeout(() => { slow.resume(); }, 1500);
```

**Result**: The console prints `Paused` at 0.5 seconds and `Resumed` at 1.5 seconds.

## Corresponding Android API

`Animator.resume()`.

## See also

- [`pause()`](pause.md)
