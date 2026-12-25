---
type: reference
native: "android.view.ScaleGestureDetector#onTouchEvent"
---

# `ScaleGestureDetector`: `view` property

The **`view`** property is the view the detector watches: once this view is put in an activity, the touches on it are handed to the detector.

## Value

A [`View`](../view.md), or `null`.

- Readable: yes.
- Writable: yes. It can be written at any time, including while the view is free.
- Default: `null`, which watches no view.
- Writing a view: the detector is attached to this view. Once the view is put in an activity, the detector starts working and [`isInProgress`](isinprogress.md) changes from `null` to `false`; when the view is taken out, the detector stops and `isInProgress` changes back to `null`; when it is put back, it continues.
- Writing another view: the detector moves from the old view to the new one.
- Writing `null` or `undefined`: the detector is taken off the view, and reading gives `null`.
- A view can have several detectors, for example a [`GestureDetector`](../gesture-detector.md) as well, each receiving the same touches.
- The view holds the detectors attached to it; once a detector is attached you don't need to keep a reference to it separately.
- When the detector has listeners, after a finger is pressed on this view the whole gesture goes to this view and the parent views don't receive it.
- Positions and distances in events are measured relative to this view. When what you want to scale is a child view, put the detector on a parent view that doesn't move.

### Invalid values

Not a view (a plain object, a number): throws `TypeError: Failed to set the 'view' property on 'ScaleGestureDetector': the value is not of type 'View'.`, and the value doesn't change.

## Examples

```js
const area = new FrameLayout();
const picture = new View();
area.addView(picture);

const scaler = new ScaleGestureDetector();
scaler.addEventListener('scale', (e) => {
  picture.scaleX *= e.scaleFactor;
  picture.scaleY *= e.scaleFactor;
});
scaler.view = area;
```

**Effect**: After `area` is put in an activity, scaling on `area` enlarges and reduces `picture`.

## Corresponding Android API

In Java you have to call `detector.onTouchEvent(event)` yourself in the view's `onTouchEvent()` or an `OnTouchListener`. Here you write `detector.view = view`, and the runtime hands the touches to the detector.

## See also

- [`ScaleGestureDetector`](../scale-gesture-detector.md#a-detector-is-attached-to-a-view)
- [`GestureDetector`: `view`](../gesture-detector/view.md)
