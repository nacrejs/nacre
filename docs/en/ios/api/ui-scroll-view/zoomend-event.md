---
type: reference
native: "UIScrollViewDelegate scrollViewDidEndZooming:withView:atScale:"
---

# `UIScrollView`: `zoomend` event

The **`zoomend`** event fires when a pinch ends, or when an animated zoom ends.

## Syntax

```
scroller.addEventListener('zoomend', (event) => { })
```

## Event object

`Event`. It has only `type` and `target` (this scroll view) and carries no other data. Not cancelable. Read the scale it stopped at from [`zoomScale`](zoomscale.md), and the view being zoomed from [`viewForZooming`](viewforzooming.md).

## When it fires

- Animated [`setZoomScale()`](setzoomscale.md) and [`zoomToRect()`](zoomtorect.md) fire it after the animation finishes; the callback reads the final `zoomScale`.
- When the user lifts their fingers after a pinch with the scale out of range, the scale first bounces back into range, and the event fires after that.
- A non-animated zoom doesn't fire it. Without `viewForZooming` it doesn't fire.
- In an animated zoom, the order is [`zoombegin`](zoombegin-event.md) → [`zoom`](zoom-event.md) → `zoomend`.
- Fires after the change, once the current JS finishes running.
- No overhead without listeners.

## Examples

```js
const scroller = new UIScrollView();
const picture = new UIView();
picture.frame = new CGRect(0, 0, 300, 400);
scroller.addSubview(picture);
scroller.viewForZooming = picture;
scroller.maximumZoomScale = 4;

scroller.addEventListener('zoomend', () => {
  console.log('Stopped at', scroller.zoomScale);
});
scroller.zoomToRect(new CGRect(0, 0, 150, 200), { animated: true });
```

**Effect**: logs `Stopped at 2` when the animation finishes: zoomed to 2 times, the 150 × 200 pt rectangle exactly fills the 300 × 400 pt visible area (the scroll view must be on a page that is showing).

## Corresponding iOS API

`scrollViewDidEndZooming:withView:atScale:` of `UIScrollViewDelegate`. Read `viewForZooming` instead of the `view` argument, and `zoomScale` instead of `scale`.

## See also

- [`zoombegin`](zoombegin-event.md)
- [`zoom`](zoom-event.md)
