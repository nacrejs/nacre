---
type: reference
native: "androidx.activity.OnBackPressedCallback#handleOnBackCancelled"
---

# `Activity`: `backcancel` event

The **`backcancel`** event is dispatched when the user abandons a back gesture: swiped in from the screen edge, then swiped back to the edge and released. It is dispatched only when the activity's [`handlesBack`](handlesback.md) is `true`.

## Syntax

```
activity.addEventListener('backcancel', (event) => { })
```

## Event object

A plain [`Event`](../event.md), with no other fields. `target` is the activity. `cancelable` is `false` and `preventDefault()` has no effect.

## When it is dispatched

A back gesture starts with [`backstart`](backstart-event.md); when it is abandoned it ends with `backcancel`, with no [`back`](back-event.md). The callback runs a little after the thing happened. Restore here any interface you changed following [`backprogress`](backprogress-event.md).

Android 13 and earlier don't have this event.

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
    screen.alpha = 1 - ev.progress * 0.5;
  });
  activity.addEventListener('backcancel', () => {
    screen.alpha = 1;
    console.log('Back abandoned');
  });
});
```

**Effect**: Swiping in from the edge fades "Details"; swiping back to the edge and releasing restores it to opaque, and the console prints `Back abandoned`.

## Corresponding Android API

`OnBackPressedCallback.handleOnBackCancelled()` of AndroidX.

## See also

- [`backstart`](backstart-event.md), [`backprogress`](backprogress-event.md), [`back`](back-event.md)
- [Handle the back key and back gesture](../../guides/back.md)
