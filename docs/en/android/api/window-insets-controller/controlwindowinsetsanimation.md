---
type: reference
native: "android.view.WindowInsetsController#controlWindowInsetsAnimation"
---

# `WindowInsetsController`: `controlWindowInsetsAnimation()` method

The **`controlWindowInsetsAnimation()`** method asks the system for frame-by-frame JS control over a soft keyboard or system bars animation, returning a `Promise` that fulfills with a [`WindowInsetsAnimationController`](../window-insets-animation-controller.md) when ready.

## Syntax

```
controlWindowInsetsAnimation(types)
controlWindowInsetsAnimation(types, { duration, interpolator, signal })
```

### Parameters

**`types`**

An array of the kinds of insets to control; each item is one of these names, converted with `String()`:

| Name | What it is |
| --- | --- |
| `'statusBars'` | Status bar |
| `'navigationBars'` | Navigation bar |
| `'captionBar'` | Caption bar |
| `'systemBars'` | All three above |
| `'ime'` | Soft keyboard |

**`options.duration`**

Duration used when finishing the animation, in milliseconds, not less than `-1`. Omitting it or passing `null` defaults to `-1` (gesture-driven, no fixed duration).

**`options.interpolator`**

Speed curve used when finishing the animation: an [interpolator](../base-interpolator.md) or `null`. Omitting it or passing `null` uses linear interpolation.

**`options.signal`**

An [`AbortSignal`](../abort-signal.md) or `null`. Aborting before ready rejects the returned `Promise` with `AbortError`; aborting while active cancels the control session and dispatches the [`cancel`](../window-insets-animation-controller/cancel-event.md) event on the controller.

### Return value

A `Promise<WindowInsetsAnimationController>`.

### Exceptions

It does not throw synchronously; on error it returns a rejected `Promise`:

**`TypeError`**

- Missing `types`: `Failed to execute 'controlWindowInsetsAnimation' on 'WindowInsetsController': 1 argument required, but only 0 present.`
- `types` is not an array, or contains a name not in the table above.
- `options` is not an object, `duration` is not a finite number, `interpolator` is not a [`BaseInterpolator`](../base-interpolator.md), or `signal` is not an [`AbortSignal`](../abort-signal.md).

**`RangeError`**

- `duration` is less than `-1`.

**`DOMException`**

- `InvalidStateError`: the activity has been destroyed.
- `AbortError`: the system denied or cancelled the control request (for example, the window lacks focus or there is no controllable IME), or `signal` aborted before ready.

## Examples

```js
application.addEventListener('activitycreate', async (e) => {
  const activity = e.activity;
  const controller = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime']);
  const mid = (controller.hiddenStateInsets.bottom + controller.shownStateInsets.bottom) / 2;
  controller.setInsetsAndAlpha({ bottom: mid }, 0.5, 0.5);
  controller.finish(true);
});
```

**Result**: Updates the soft keyboard insets and alpha interactively, then finishes in the shown state.

## Corresponding Android API

`WindowInsetsController.controlWindowInsetsAnimation(int types, long durationMillis, Interpolator interpolator, CancellationSignal cancellationSignal, WindowInsetsAnimationControlListener listener)`. Java's listener is split into the `Promise` (fulfilled on `onReady`, rejected on `onCancelled(null)`) and the `finish` / `cancel` events on the controller.

## See also

- [`WindowInsetsAnimationController`](../window-insets-animation-controller.md)
- [`hide()`](hide.md), [`show()`](show.md)
