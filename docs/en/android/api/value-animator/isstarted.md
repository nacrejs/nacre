---
type: reference
native: "android.animation.ValueAnimator#isStarted"
---

# `ValueAnimator`: `isStarted` property

The read-only **`isStarted`** property indicates whether the animation has started and not yet ended. The period of waiting for [`startDelay`](startdelay.md) also counts as started.

## Value

A boolean.

- Readable: yes. Each read is the system's value at that moment.
- Writable: no. Assigning to it throws `TypeError`.
- Right after [`start()`](../animator/start.md) it is `true`, without waiting for the `start` event.
- After it finishes or is canceled it is `false`.

## Examples

```js
const later = new ValueAnimator({ values: [0, 1], startDelay: 1000 });
later.start();
console.log(later.isStarted, later.isRunning);
```

**Result**: The console prints `true false`.

## Corresponding Android API

`ValueAnimator.isStarted()`.

## See also

- [`isRunning`](isrunning.md): waiting for the delay doesn't count
