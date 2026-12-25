---
type: reference
native: "UIScrollViewDelegate scrollViewDidZoom:"
---

# `UIScrollView`: `zoom` event

The **`zoom`** event fires when the zoom scale changes.

## Syntax

```
scroller.addEventListener('zoom', (event) => { })
```

## Event object

`Event`. It has only `type` and `target` (this scroll view) and carries no other data. Not cancelable. Read the zoom scale from [`zoomScale`](zoomscale.md).

## When it fires

- A pinch, [`setZoomScale()`](setzoomscale.md), [`zoomToRect()`](zoomtorect.md) and writing `zoomScale` all fire it.
- It fires only when something actually zooms: without [`viewForZooming`](viewforzooming.md) nothing fires.
- **Coalesced.** Zooming that happens while an earlier `zoom` hasn't been dispatched yet doesn't fire another one. For example, zooming three times in a row in the same piece of code delivers one `zoom`, and the callback reads the final scale.
- A non-animated zoom fires only `zoom`, with no [`zoombegin`](zoombegin-event.md) or [`zoomend`](zoomend-event.md).
- In an animated zoom, `zoom` fires once when the animation starts, when `zoomScale` already holds the final value, and not again during the animation. The order is `zoombegin` → `zoom` → `zoomend`.
- Zooming usually changes the scroll position too, so [`scroll`](scroll-event.md) generally comes along.
- Fires after the change, once the current JS finishes running. When the callback runs, the scroll view's state is already the new one.
- No overhead without listeners.

## Examples

```js
const scroller = new UIScrollView();
const picture = new UIView();
picture.frame = new CGRect(0, 0, 300, 400);
scroller.addSubview(picture);
scroller.viewForZooming = picture;
scroller.maximumZoomScale = 4;

scroller.addEventListener('zoom', () => console.log(scroller.zoomScale));
scroller.setZoomScale(1.5);
scroller.setZoomScale(2.5);
```

**Result**: logs `2.5` once. The two zooms are in the same piece of code and coalesce into one event.

## Corresponding iOS API

`scrollViewDidZoom:` of `UIScrollViewDelegate`.

## See also

- [`zoomScale`](zoomscale.md)
- [`zoombegin`](zoombegin-event.md), [`zoomend`](zoomend-event.md)
