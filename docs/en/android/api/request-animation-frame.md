---
type: reference
native: android.view.Choreographer
status: partial
---

# `requestAnimationFrame()`

**`requestAnimationFrame()`** is a global function that runs a callback once, just before the next frame is drawn. **`cancelAnimationFrame()`** cancels a callback that has not run yet.

A frame is one refresh of the screen. The screen refreshes a fixed number of times per second; before each refresh the system handles what changes in this frame, then draws the picture. One `requestAnimationFrame()` runs its callback once; to run on every frame, request the next frame inside the callback. Changing a view's properties frame by frame this way makes as many changes as the screen refreshes.

To only change a view's property from one value to another over a period of time, use [`view.animate()`](view/animate.md). To compute a series of values and read them on every frame, use [`ValueAnimator`](value-animator.md). To compute frame by frame by your own rules (positions that follow time, physics simulation), use these two functions. For how to choose, see the guide [Making views move](../guides/animation.md).

## Functions

| Function | Description |
| --- | --- |
| `requestAnimationFrame(callback)` | Requests that `callback` run once on the next frame, and returns a handle |
| `cancelAnimationFrame(handle)` | Cancels the request whose handle is `handle` |

## `requestAnimationFrame()`

### Syntax

```
requestAnimationFrame(callback)
```

### Parameters

**`callback`**

A function. It is called before the next frame is drawn, with one argument, `time`: the time of this frame, in milliseconds, on the same clock as [`performance.now()`](performance.md), so the two can be subtracted directly.

### Return value

A positive integer, the handle of this request. Each call returns a larger handle than the previous one. Pass it to `cancelAnimationFrame()` to cancel this request.

### Exceptions

**`TypeError`**

- No argument: `Failed to execute 'requestAnimationFrame': 1 argument required, but only 0 present.`
- `callback` is not a function: `Failed to execute 'requestAnimationFrame': parameter 1 is not of type 'Function'.`

## `cancelAnimationFrame()`

### Syntax

```
cancelAnimationFrame(handle)
```

### Parameters

**`handle`**

The handle returned by `requestAnimationFrame()`, converted with `Number()`.

### Return value

None (`undefined`).

### Exceptions

None. An unknown handle, a callback that has already run, or no argument all do nothing.

## When the callback runs

- It does not run inside `requestAnimationFrame()`; the earliest is the next frame.
- Several callbacks due on the same frame run in the order they were requested and get the same `time`.
- A callback requested inside a callback goes to the frame after next and gets a later `time`.
- If one callback throws, the other callbacks of the same frame still run. The exception is handled as an uncaught exception; see [How the runtime works](how-it-works.md#what-happens-when-you-write-something-wrong).
- Canceling a callback that has not had its turn yet, while a frame is running callbacks, stops it from running.
- `time` is not later than the moment the callback actually starts: reading `performance.now()` in the callback gives a number larger than `time`. On a Pixel 6 (Android 17) the two differ by less than 100 ms.
- The interval between two frames is determined by the screen's refresh rate. On a Pixel 6 (Android 17, 90 Hz screen), the average interval over 30 consecutive frames is 11.07 ms.
- The system's animator duration scale ([`application.animatorDurationScale`](application/animatordurationscale.md)) does not affect it: with a scale of 0, callbacks still run on every frame.
- While the app is in the background the system does not draw frames; callbacks wait until the app returns to the foreground.

## Examples

### Moving text with time

Starting from a blank app, move a line of text 200 dp to the right over 2 seconds.

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.paddingTop = 120;
  const dot = new TextView();
  dot.text = 'Moving text';
  dot.textSize = 20;
  root.addView(dot);
  e.activity.contentView = root;

  let start = -1;
  /** @param {number} time */
  function step(time) {
    if (start < 0) start = time;
    const progress = Math.min((time - start) / 2000, 1);
    dot.translationX = 200 * progress;
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
});
```

**Effect**

- After the activity appears, "Moving text" moves right at a constant speed and stops 200 dp to the right of its original position after 2 seconds.
- The position is computed from time, not from the frame count: if one frame comes late, the next frame draws straight to where the text should be.

### Stopping

```js
let frames = 0;
let handle = 0;
function tick() {
  frames++;
  handle = requestAnimationFrame(tick);
}
handle = requestAnimationFrame(tick);

setTimeout(() => {
  cancelAnimationFrame(handle);
  console.log('Ran', frames, 'times in one second');
}, 1000);
```

**Result**: It stops after 1 second, and the console prints how many times the callback ran in that second. On a 90 Hz screen that is about 90.

Every request has a different handle, so to cancel, use the handle returned by the most recent request.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `Choreographer.getInstance().postFrameCallback(callback)` | `requestAnimationFrame(callback)` |
| `Choreographer.getInstance().removeFrameCallback(callback)` | `cancelAnimationFrame(handle)` |
| The nanoseconds received by `doFrame(long frameTimeNanos)` | The `time` the callback receives, in milliseconds, with the same origin as `performance.now()` |

Cancel with the handle returned by `requestAnimationFrame()`, not with the callback itself.

## See also

- [Making views move](../guides/animation.md): how to choose between `animate()`, `ValueAnimator` and frame-by-frame animation
- [`View.animate()`](view/animate.md): animate a view's properties to given values
- [`ValueAnimator`](value-animator.md): compute a series of values over time
- [`performance`](performance.md): `performance.now()`
- [Units](units.md#time-milliseconds)
