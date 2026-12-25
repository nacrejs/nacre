---
type: reference
native: "android.animation.ValueAnimator#registerDurationScaleChangeListener"
---

# `Application`: `animatordurationscalechange` event

The **`animatordurationscalechange`** event is dispatched when the system's animator duration scale changes. Read the new value from [`application.animatorDurationScale`](animatordurationscale.md).

## Syntax

```
application.addEventListener('animatordurationscalechange', (event) => { })
```

## Event object

An [`Event`](../event.md). `target` is `application`; it can't be canceled and carries no other data.

## When it is dispatched

- The user changes "Animator duration scale" in the developer options, or turns "Remove animations" on or off in the accessibility settings.
- It is dispatched only when the value really changes; setting it to the same value as before doesn't dispatch it.
- It is dispatched a little later. Reading `animatorDurationScale` in the listener already gives the new value.
- It is also dispatched when there is no activity.

## Examples

```js
application.addEventListener('animatordurationscalechange', () => {
  console.log('The animator duration scale changed to', application.animatorDurationScale);
});
```

**Effect**: When the user turns on "Remove animations", the console prints `The animator duration scale changed to 0`; when they turn it off, it prints `The animator duration scale changed to 1`.

## Corresponding Android API

`ValueAnimator.registerDurationScaleChangeListener()` (from Android 13), or registering a `ContentObserver` on `Settings.Global.ANIMATOR_DURATION_SCALE`. In JS both versions use this event.

## See also

- [`animatorDurationScale`](animatordurationscale.md)
