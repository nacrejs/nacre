---
type: reference
native: android.view.ScaleGestureDetector
status: partial
---

# `ScaleGestureDetector`

A **`ScaleGestureDetector`** represents a detector for the scale gesture: it watches the touches on a view, recognizes two fingers spreading apart or pinching together as well as the one-finger quick scale, and dispatches an event at each step of the scaling, carrying how much it has been enlarged or reduced in that step.

A quick scale is a one-finger scale: tap once, hold the second tap without lifting, and drag down to enlarge or drag up to reduce.

Like a [`GestureDetector`](gesture-detector.md), a detector doesn't need the app to feed it touch events: write a view into its [`view`](scale-gesture-detector/view.md), and once the view is put in an activity, the runtime hands the touches on that view to it.

**Inheritance**: [`EventTarget`](event-target.md) → `ScaleGestureDetector`

For how to use it to scale a picture, see the guide [Responding to touch and gestures](../guides/touch.md#pinch-to-zoom).

## Constructor

[`ScaleGestureDetector()`](scale-gesture-detector/constructor.md)

Creates a detector that isn't attached to any view yet.

## Instance properties

| Property | Description |
| --- | --- |
| [`view`](scale-gesture-detector/view.md) | Which view's touches to recognize |
| [`isInProgress`](scale-gesture-detector/isinprogress.md) <small>read-only</small> | Whether a scale is in progress right now |
| [`isQuickScaleEnabled`](scale-gesture-detector/isquickscaleenabled.md) | Whether to recognize the one-finger quick scale |
| [`isStylusScaleEnabled`](scale-gesture-detector/isstylusscaleenabled.md) | Whether to recognize scaling by dragging while holding the stylus button |

## Events

The event objects are all [`ScaleGestureEvent`](scale-gesture-event.md). All are dispatched synchronously and are cancelable: calling `e.preventDefault()` cancels the host view's default pressed state and `click` for the ongoing gesture.

| Event | When it is dispatched |
| --- | --- |
| [`scalebegin`](scale-gesture-detector/scalebegin-event.md) | A scale begins |
| [`scale`](scale-gesture-detector/scale-event.md) | The fingers moved during a scale |
| [`scaleend`](scale-gesture-detector/scaleend-event.md) | A scale ends |

## A detector is attached to a view

- A detector watches one view, and a view can have several detectors. Writing `view` to another view moves it there; writing `null` takes it off.
- A detector only starts working after the view is put in an activity; when the view is taken out, the detector stops, and when it is put back, it continues.
- The view holds its detectors; once a detector is attached you don't need to keep a reference to it separately.
- When a detector has listeners, after a finger is pressed on this view the whole gesture goes to this view and the parent views don't receive it.

When scaling a view, put the detector on its parent view and change the child view's `scaleX` and `scaleY`. `focusX`, `focusY` and the several distances are all measured relative to the view the detector is on; after that view itself has been enlarged, the same finger distance measures smaller.

## Examples

### Scaling a square

Start from a blank app.

```js
application.addEventListener('activitycreate', (e) => {
  const area = new FrameLayout();
  const box = new View();
  box.layout = { width: 160, height: 160 };
  box.background = new ColorDrawable('#3366cc');
  area.addView(box);

  let zoom = 1;
  const scaler = new ScaleGestureDetector();
  scaler.addEventListener('scale', (ev) => {
    zoom = Math.min(4, Math.max(0.5, zoom * ev.scaleFactor));
    box.scaleX = zoom;
    box.scaleY = zoom;
  });
  scaler.view = area;

  e.activity.contentView = area;
});
```

**Effect**

- The activity shows a 160 × 160 dp blue square.
- Spreading two fingers on the activity makes the square larger; pinching makes it smaller. The size is limited to between 0.5 and 4 times the original.
- Tapping once on the activity and then holding the second tap and dragging down makes the square larger.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `new ScaleGestureDetector(context, listener)` | `new ScaleGestureDetector()`, then `addEventListener()` |
| Calling `detector.onTouchEvent(event)` in `onTouchEvent` or an `OnTouchListener` | `detector.view = view` |
| `OnScaleGestureListener.onScaleBegin` / `onScale` / `onScaleEnd` | `scalebegin` / `scale` / `scaleend` events |
| Readings such as `detector.getScaleFactor()`, `getFocusX()` | `scaleFactor`, `focusX` and so on on the event object (dp) |
| `detector.isInProgress()` | `detector.isInProgress` |
| `setQuickScaleEnabled()` / `isQuickScaleEnabled()` | `isQuickScaleEnabled` |
| `setStylusScaleEnabled()` / `isStylusScaleEnabled()` | `isStylusScaleEnabled` |

Java's `onScaleBegin` and `onScale` must return a boolean; here the events are dispatched synchronously, calling `preventDefault()` cancels the host view's default press and click, and each step's `scaleFactor` is relative to the previous step.

## See also

- [Responding to touch and gestures](../guides/touch.md#pinch-to-zoom)
- [`ScaleGestureEvent`](scale-gesture-event.md): the event object
- [`GestureDetector`](gesture-detector.md): taps, double taps, pans, flings
