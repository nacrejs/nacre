---
type: reference
---

# `TouchInterceptEvent()` constructor

The **`TouchInterceptEvent()`** constructor creates a [`TouchInterceptEvent`](../touch-intercept-event.md).

The runtime creates it itself when a container queries interception. App code can use it to build an event object and dispatch it with [`dispatchEvent()`](../event-target/dispatchevent.md) to try out listeners.

## Syntax

```
new TouchInterceptEvent(type)
new TouchInterceptEvent(type, { motionEvent, cancelable })
```

### Parameters

**`type`**

The event name, a string.

**`options.motionEvent`**

Optional. Corresponds to [`motionEvent`](motionevent.md): a [`MotionEvent`](../motion-event.md), or `null`. It is stored as is, not copied. If omitted, it is `null`.

**`options.cancelable`**

Optional boolean. The default is `false`. The runtime sets it to `true` when dispatching [`touchintercept`](../view-group.md#events).

### Return value

The new `TouchInterceptEvent`.

### Exceptions

**`TypeError`**

- No event name passed: `Failed to construct 'TouchInterceptEvent': 1 argument required, but only 0 present.`
- `motionEvent` is neither a `MotionEvent` nor `null`, for example a string: `TouchInterceptEvent: init.motionEvent must be null or a MotionEvent, got "bad"`.
- Called as a function, without `new`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const box = new LinearLayout(e.activity);
  const touch = new MotionEvent('touchstart', { pointers: [{ x: 10, y: 10 }], actionIndex: 0 });
  box.addEventListener('touchintercept', (ev) => {
    console.log(ev.motionEvent === touch, ev.cancelable);
  });
  box.dispatchEvent(new TouchInterceptEvent('touchintercept', { motionEvent: touch, cancelable: true }));
});
```

**Result**: The console prints `true true`. `dispatchEvent()` only calls the listeners in JS and doesn't make the native container intercept a gesture.

## Corresponding Android API

There is no corresponding system API. When `ViewGroup.onInterceptTouchEvent()` is called, the runtime puts the `MotionEvent` it received into the event object.

## See also

- [`TouchInterceptEvent`](../touch-intercept-event.md)
- [`dispatchEvent()`](../event-target/dispatchevent.md): dispatch an event you built yourself
