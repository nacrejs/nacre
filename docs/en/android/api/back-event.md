---
type: reference
native: androidx.activity.BackEventCompat
status: partial
---

# `BackEvent`

**`BackEvent`** is the event object for the two events on an activity that mark the start and the progress of a back gesture. It carries how far the gesture has gone ([`progress`](back-event/progress.md)), where the finger is ([`touchX`](back-event/touchx.md), [`touchY`](back-event/touchy.md)), and which edge it came in from ([`swipeEdge`](back-event/swipeedge.md)).

The back gesture is the user swiping inward from the left or right edge of the screen: letting go after swiping far enough is a back, and letting go after swiping back to the edge is giving up. Pressing the back button also counts as a back. These events are dispatched to JS only when the activity's [`handlesBack`](activity/handlesback.md) is `true`; see the guide [Handle the back button and the back gesture](../guides/back.md).

**Inheritance**: [`Event`](event.md) → `BackEvent`

## Constructor

[`BackEvent()`](back-event/constructor.md)

Creates an event object yourself, to dispatch with `dispatchEvent()` and simulate a back gesture in tests.

## Instance properties

It also inherits the properties of [`Event`](event.md).

| Property | Description |
| --- | --- |
| [`progress`](back-event/progress.md) <small>read-only</small> | How far the gesture has gone, 0 to 1 |
| [`touchX`](back-event/touchx.md) <small>read-only</small> | The finger's x coordinate in the window, in dp. `null` when the back button is pressed |
| [`touchY`](back-event/touchy.md) <small>read-only</small> | The finger's y coordinate in the window, in dp. `null` when the back button is pressed |
| [`swipeEdge`](back-event/swipeedge.md) <small>read-only</small> | Which edge it came in from: `'left'`, `'right'`, or `'none'` when the back button is pressed |

The properties are on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't get them, so read them directly.

## Which events are this class

| Object | Events |
| --- | --- |
| [`Activity`](activity.md) | [`backstart`](activity/backstart-event.md), [`backprogress`](activity/backprogress-event.md) |

[`back`](activity/back-event.md) and [`backcancel`](activity/backcancel-event.md), which mark the end of a back gesture, are ordinary [`Event`](event.md) objects and don't carry these fields.

`backstart` and `backprogress` exist only from Android 14. Android 13 and earlier dispatch only `back`.

`backstart` and `backprogress` dispatched by the runtime can't be canceled: `cancelable` is `false` and `preventDefault()` has no effect. `target` is the activity.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.handlesBack = true;
  activity.addEventListener('backstart', (ev) => {
    console.log('Start', ev.swipeEdge, ev.progress, ev.touchX, ev.touchY);
  });
  activity.addEventListener('back', () => console.log('Back'));
});
```

**Effect**: On a Pixel 6 (Android 17):

- When the back button is pressed, the console prints `Start none 0 null null` and then `Back`.
- When you swipe inward from the left edge of the screen far enough and let go, the console first prints `Start left …` followed by the finger's position (in dp), and finally `Back`.

## Corresponding Android API

AndroidX's `BackEventCompat`, the parameter of `OnBackPressedCallback.handleOnBackStarted(backEvent)` and `handleOnBackProgressed(backEvent)`. Differences from Java: the unit of `touchX` and `touchY` is dp, not pixels; when Java's `swipeEdge` is `EDGE_NONE`, `touchX` and `touchY` here are `null`; and `swipeEdge` is a string, not an integer constant.

## See also

- [Handle the back button and the back gesture](../guides/back.md)
- [`handlesBack`](activity/handlesback.md)
- [`backstart`](activity/backstart-event.md), [`backprogress`](activity/backprogress-event.md)
