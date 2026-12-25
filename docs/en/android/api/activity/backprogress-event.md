---
type: reference
native: "androidx.activity.OnBackPressedCallback#handleOnBackProgressed"
---

# `Activity`: `backprogress` event

The **`backprogress`** event is dispatched while a back gesture is in progress and the finger moves; it is dispatched many times per gesture. It is dispatched only when the activity's [`handlesBack`](handlesback.md) is `true`.

## Syntax

```
activity.addEventListener('backprogress', (event) => { })
```

## Event object

[`BackEvent`](../back-event.md):

| Field | Type | Meaning |
| --- | --- | --- |
| [`progress`](../back-event/progress.md) | number | How far the gesture has gone, 0 to 1 |
| [`touchX`](../back-event/touchx.md) | number | The x coordinate of the finger, in dp |
| [`touchY`](../back-event/touchy.md) | number | The y coordinate of the finger, in dp |
| [`swipeEdge`](../back-event/swipeedge.md) | string | Which edge it was swiped in from: `'left'`, `'right'` |

`target` is the activity. `cancelable` is `false` and `preventDefault()` has no effect.

## When it is dispatched

After [`backstart`](backstart-event.md) and before [`back`](back-event.md) or [`backcancel`](backcancel-event.md), once each time the finger moves. The callback runs a little after the thing happened.

- Pressing the back key doesn't produce this event.
- `progress` is between 0 and 1, and `touchX` and `touchY` are within the screen.
- On a Pixel 6 (Android 17), swiping in from the left edge once and releasing produced 16 of them, with `progress` going from 0 to 0.435.
- This event exists only from Android 14.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const screen = new TextView();
  screen.text = 'Details';
  screen.paddingTop = 80;
  activity.contentView = screen;
  activity.handlesBack = true;

  activity.addEventListener('backprogress', (ev) => {
    const scale = 1 - ev.progress * 0.1;
    screen.scaleX = scale;
    screen.scaleY = scale;
  });
  const reset = () => {
    screen.scaleX = 1;
    screen.scaleY = 1;
  };
  activity.addEventListener('backcancel', reset);
  activity.addEventListener('back', reset);
});
```

**Effect**: While swiping in from the edge, "Details" shrinks a little with the finger; after release it returns to its original size.

## Corresponding Android API

`OnBackPressedCallback.handleOnBackProgressed(backEvent)` of AndroidX.

## See also

- [`BackEvent`](../back-event.md)
- [`backstart`](backstart-event.md), [`back`](back-event.md), [`backcancel`](backcancel-event.md)
- [Handle the back key and back gesture](../../guides/back.md)
