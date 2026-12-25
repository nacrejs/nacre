---
type: reference
native: "androidx.activity.OnBackPressedCallback#handleOnBackStarted"
---

# `Activity`: `backstart` event

The **`backstart`** event is dispatched when a back starts: the user starts swiping in from the screen edge, or presses the back key. It is dispatched only when the activity's [`handlesBack`](handlesback.md) is `true`.

## Syntax

```
activity.addEventListener('backstart', (event) => { })
```

## Event object

[`BackEvent`](../back-event.md):

| Field | Type | Meaning |
| --- | --- | --- |
| [`progress`](../back-event/progress.md) | number | How far the gesture has gone, 0 to 1 |
| [`touchX`](../back-event/touchx.md) | number or `null` | The x coordinate of the finger, in dp |
| [`touchY`](../back-event/touchy.md) | number or `null` | The y coordinate of the finger, in dp |
| [`swipeEdge`](../back-event/swipeedge.md) | string | Which edge it was swiped in from: `'left'`, `'right'`, `'none'` |

`target` is the activity. `cancelable` is `false` and `preventDefault()` has no effect.

## When it is dispatched

The callback runs a little after the thing happened. It is followed by several [`backprogress`](backprogress-event.md), and ends with [`back`](back-event.md) (the back completed) or [`backcancel`](backcancel-event.md) (abandoned).

| What the user did | Fields of this event |
| --- | --- |
| Pressed the back key | `swipeEdge` is `'none'`, `progress` is `0`, and `touchX` and `touchY` are `null`. It is followed directly by `back`, with no `backprogress` |
| Swiped in from the left edge | `swipeEdge` is `'left'`, `progress` is between 0 and 1, and `touchX` and `touchY` are the position of the finger |

This event exists only from Android 14; on Android 13 and earlier only `back` is dispatched.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.handlesBack = true;
  activity.addEventListener('backstart', (ev) => {
    console.log(ev.swipeEdge === 'none' ? 'Back key pressed' : 'Back swipe started');
  });
});
```

**Effect**: Pressing the back key prints `Back key pressed`; swiping in from the edge prints `Back swipe started`.

## Corresponding Android API

`OnBackPressedCallback.handleOnBackStarted(backEvent)` of AndroidX.

## See also

- [`BackEvent`](../back-event.md)
- [`backprogress`](backprogress-event.md), [`back`](back-event.md), [`backcancel`](backcancel-event.md)
- [Handle the back key and back gesture](../../guides/back.md)
