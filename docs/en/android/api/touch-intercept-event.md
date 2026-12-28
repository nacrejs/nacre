---
type: reference
native: "android.view.ViewGroup#onInterceptTouchEvent"
---

# `TouchInterceptEvent`

**`TouchInterceptEvent`** is the event object of [`ViewGroup`](view-group.md)'s [`touchintercept`](view-group.md#events) event: dispatched synchronously when touches are about to reach children, carrying the touch event at that moment. Calling `preventDefault()` in a listener intercepts the rest of the gesture on the spot.

**Inheritance**: [`Event`](event.md) → `TouchInterceptEvent`

## Constructor

[`TouchInterceptEvent()`](touch-intercept-event/constructor.md)

Creates a `TouchInterceptEvent`. The runtime creates it itself when the container asks whether to intercept; app code can use it to build an event object and dispatch it with [`dispatchEvent()`](event-target/dispatchevent.md) to try out listeners.

## Instance properties

It also inherits the properties of [`Event`](event.md); the most used are `type`, `target`, and `cancelable`. The property in the table below is read-only, and assigning to it throws `TypeError`.

| Property | Description |
| --- | --- |
| [`motionEvent`](touch-intercept-event/motionevent.md) <small>read-only</small> | The touch event at the moment of this interception query |

This property is on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't get it. See [Events with fields](event.md#events-with-fields).

## Which events are this class

| Object | Event |
| --- | --- |
| [`ViewGroup`](view-group.md) | [`touchintercept`](view-group.md#events) |

When dispatched by the runtime it is cancelable: `cancelable` is `true`, and calling `preventDefault()` intercepts the rest of the gesture so children receive [`touchcancel`](view.md#events).

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const sheet = new LinearLayout(e.activity);
  sheet.orientation = 'vertical';
  let startY = 0;
  sheet.addEventListener('touchintercept', (ev) => {
    const touch = ev.motionEvent;
    if (touch === null || touch.pointers.length === 0) return;
    if (touch.type === 'touchstart') startY = touch.pointers[0].y;
    else if (touch.type === 'touchmove' && touch.pointers[0].y - startY > 32) ev.preventDefault();
  });
  e.activity.setContentView(sheet);
});
```

**Effect**: Dragging down past 32 px intercepts so the parent takes over the rest of the touches; a tap passes through to children.

## Corresponding Android API

`ViewGroup.onInterceptTouchEvent(MotionEvent ev)`. In Java you override the method and return `true` to intercept; here the runtime wraps `ev` in `motionEvent` and reads `preventDefault()` as the answer.

## See also

- [`ViewGroup`](view-group.md): the container base class that dispatches this event
- [`MotionEvent`](motion-event.md): the type of `motionEvent`
