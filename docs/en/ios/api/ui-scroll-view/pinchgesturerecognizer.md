---
type: reference
native: UIScrollView.pinchGestureRecognizer
---

# `UIScrollView`: `pinchGestureRecognizer` property

The **`pinchGestureRecognizer`** property is the gesture recognizer the scroll view uses to recognize two-finger pinches.

## Value

A [`UIPinchGestureRecognizer`](../ui-gesture-recognizer.md), or `null`.

- Read-only. Assigning to it throws `TypeError`.
- When zooming is not possible (minimum and maximum scale both `1`), it may be `null` or a gesture recognizer instance.
- When [`minimumZoomScale`](minimumzoomscale.md) is smaller than [`maximumZoomScale`](maximumzoomscale.md) it isn't `null`, whether or not [`viewForZooming`](viewforzooming.md) is set. Without `viewForZooming` it exists, but pinching doesn't zoom.

## Examples

```js
const scroller = new UIScrollView();
scroller.minimumZoomScale = 0.5;
scroller.maximumZoomScale = 4;
console.log(scroller.pinchGestureRecognizer === null);
```

**Result**: logs `false` when the scroll view is on a page that is showing.

## Corresponding iOS API

`UIScrollView.pinchGestureRecognizer`.

## See also

- [`zoomScale`](zoomscale.md)
- [`viewForZooming`](viewforzooming.md)
