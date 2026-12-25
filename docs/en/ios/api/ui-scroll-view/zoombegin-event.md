---
type: reference
native: "UIScrollViewDelegate scrollViewWillBeginZooming:withView:"
---

# `UIScrollView`: `zoombegin` event

The **`zoombegin`** event fires when the user starts a pinch, or when an animated zoom starts.

## Syntax

```
scroller.addEventListener('zoombegin', (event) => { })
```

## Event object

`Event`. It has only `type` and `target` (this scroll view) and carries no other data. Not cancelable. Read the view being zoomed from [`viewForZooming`](viewforzooming.md).

## When it fires

- Animated [`setZoomScale()`](setzoomscale.md) and [`zoomToRect()`](zoomtorect.md) fire it, and so does the user starting a pinch.
- A non-animated zoom doesn't fire it.
- Without `viewForZooming` it doesn't fire.
- In an animated zoom, the order is `zoombegin` → [`zoom`](zoom-event.md) → [`zoomend`](zoomend-event.md).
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

scroller.addEventListener('zoombegin', () => console.log('Zoom started'));
scroller.addEventListener('zoomend', () => console.log('Zoom ended', scroller.zoomScale));
scroller.setZoomScale(2, { animated: true });
```

**Effect**: logs `Zoom started` first, and `Zoom ended 2` when the animation finishes (the scroll view must be on a page that is showing).

## Corresponding iOS API

`scrollViewWillBeginZooming:withView:` of `UIScrollViewDelegate`. Read `viewForZooming` instead of the `view` argument.

## See also

- [`zoomend`](zoomend-event.md)
- [`zoom`](zoom-event.md)
