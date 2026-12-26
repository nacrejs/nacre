---
type: reference
native: "android.view.View#setOnTouchListener"
---

# `View`: `touchcancel` event

The **`touchcancel`** event is dispatched when this gesture is taken away midway by another view, for example a scrollable parent view starting to scroll. After it, this view doesn't receive the [`touchend`](touchend-event.md) of this gesture.

## Syntax

```
view.addEventListener('touchcancel', (event) => { })
```

## Event object

A [`MotionEvent`](../motion-event.md):

- [`pointers`](../motion-event/pointers.md): the fingers at the moment it was taken away, with positions relative to this view, in [dp](../units.md).
- [`actionIndex`](../motion-event/actionindex.md): `null`.
- [`downTime`](../motion-event/downtime.md), [`eventTime`](../motion-event/eventtime.md): in milliseconds, on the same clock as `performance.now()`.
- `target` is this view.

Cancelable: `cancelable` is `true`.

## When it is dispatched

- After a finger is pressed on a view inside a [`ScrollView`](../scroll-view.md) and moves some distance in the scroll direction, the `ScrollView` takes the gesture away and starts scrolling, and this view receives `touchcancel`.
- When the view's [`disallowsParentIntercept`](disallowsparentintercept.md) is `true`, the parent view doesn't take the gesture away, and this view doesn't receive `touchcancel` but receives `touchend` as usual.
- The runtime dispatches it synchronously when the system handles the cancel.

When you receive `touchcancel`, undo or wrap up what this gesture left half done: for example put the view that was following the finger back where it was.

The view has to be on an activity to receive it. You can add listeners while the view is free.

## Examples

```js
const tile = new TextView();
tile.text = 'Drag me';
tile.addEventListener('touchmove', () => { tile.alpha = 0.6; });
tile.addEventListener('touchend', () => { tile.alpha = 1; });
tile.addEventListener('touchcancel', () => {
  tile.alpha = 1;
  console.log('The gesture was taken away');
});
```

**Effect**: After `tile` is put in a `ScrollView`, pressing on it and swiping up, when the list starts scrolling `tile` becomes opaque again and the console prints `The gesture was taken away`.

## Corresponding Android API

`ACTION_CANCEL` received in `View.setOnTouchListener(View.OnTouchListener)`.

## See also

- [`disallowsParentIntercept`](disallowsparentintercept.md)
- [`touchend`](touchend-event.md)
- [Responding to touch and gestures](../../guides/touch.md#dragging-inside-a-scrollable-container)
