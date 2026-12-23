---
type: reference
native: "android.view.ViewGroup#onInterceptTouchEvent"
---

# `ViewGroup`: `touchintercept` event

The **`touchintercept`** event is dispatched synchronously to the container before a touch event is delivered to its children. Calling `event.preventDefault()` intercepts the rest of the gesture: children receive [`touchcancel`](../view/touchcancel-event.md) and the container takes over subsequent events.

## Syntax

```
group.addEventListener('touchintercept', (event) => { })
```

## Event object

A [`TouchInterceptEvent`](../touch-intercept-event.md). Read the current touch through `event.motionEvent` (in dp, relative to this container's top-left corner).

It is cancelable: `cancelable` is `true`. Calling `event.preventDefault()` inside the listener signals interception (`true`).

## When it is dispatched

- The container is attached to an activity, has at least one `touchintercept` listener, and the ongoing gesture has not already been intercepted.
- Because the query is synchronous, it only crosses into JS when the container actually has a `touchintercept` listener; with no listener attached, there is zero bridge overhead.
- If [`touchIntercept`](touchintercept.md) is not `'none'` and its declarative rule already matches for the current event, native intercepts immediately without dispatching `touchintercept`.
- If a descendant handling the touch enabled [`disallowsParentIntercept`](../view/disallowsparentintercept.md), Android skips `onInterceptTouchEvent` for subsequent moves of that gesture, so `touchintercept` won't fire on those moves either.
- For the container itself to receive the subsequent `touchmove` / `touchend` events after intercepting, attach touch listeners or a [`GestureDetector`](../gesture-detector.md) to it.

## Examples

```js
const box = new LinearLayout();
let downY = 0;
box.addEventListener('touchintercept', (e) => {
  const m = e.motionEvent;
  if (m === null) return;
  if (m.type === 'touchstart') downY = m.pointers[0].y;
  else if (m.type === 'touchmove' && downY - m.pointers[0].y > 16) e.preventDefault();
});
box.addEventListener('touchmove', (e) => console.log('Swipe taken over:', e.pointers[0].y.toFixed(1)));
```

**Effect**: Dragging upward on a child past 16 dp triggers `e.preventDefault()`, canceling the child's touch and routing subsequent moves to `box`'s `touchmove`.

## Corresponding Android API

`ViewGroup.onInterceptTouchEvent(MotionEvent ev)`.

## See also

- [`TouchInterceptEvent`](../touch-intercept-event.md): the event object class
- [`ViewGroup`: `touchIntercept` property](touchintercept.md): declarative interception modes without JS callbacks
- [`View`: `disallowsParentIntercept`](../view/disallowsparentintercept.md)
