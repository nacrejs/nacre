---
type: reference
native: "UIScrollViewDelegate viewForZoomingInScrollView:"
---

# `UIScrollView`: `viewForZooming` property

The **`viewForZooming`** property is the subview that grows and shrinks when the scroll view zooms. Without it, the scroll view doesn't zoom.

## Value

A [`UIView`](../ui-view.md), or `null`.

- Readable and writable.
- Defaults to `null`: no zooming. A pinch does nothing, and [`setZoomScale()`](setzoomscale.md), [`zoomToRect()`](zoomtorect.md) and writing [`zoomScale`](zoomscale.md) have no effect; `zoomScale` always reads `1` (verified by testing).
- What is written reads back: you get the same object you wrote, including instances of your own `UIView` subclasses (verified by testing).
- Usually set to the one content view inside the scroll view. When zooming, the system resizes this view (its `frame` changes) and sets [`contentSize`](contentsize.md) to the zoomed size: a 300 × 400 pt view zoomed to `2` has a `frame` and `contentSize` of 600 × 800 pt (verified by testing).
- Zooming also needs [`minimumZoomScale`](minimumzoomscale.md) to be smaller than [`maximumZoomScale`](maximumzoomscale.md). Both default to `1`.
- The scroll view doesn't hold this view. It is normally a subview of the scroll view, held by the view tree. If the view is in no view tree and nothing else refers to it, it is collected and this property reads `null` afterwards (verified by testing).
- After switching to another view, the new one is what zooms (verified by testing).
- A scroll view that isn't on screen yet zooms too (verified by testing).
- Setting it to `null` while zoomed: the view keeps its current size, `zoomScale` reads `1`, and later `setZoomScale()` calls have no effect (verified by testing). To go back to the original size, call `setZoomScale(1)` first, then clear it.
- Only the app's own code changes it, so there is no change event.

### Invalid values

Writing something that isn't a native object throws `TypeError` (verified by testing):

```
TypeError: viewForZooming needs a native object or null, got "content"
```

Writing a native object that isn't a view throws `TypeError` (verified by testing):

```
TypeError: viewForZooming needs a UIView or null
```

The value doesn't change on a bad write. Writing `undefined` is the same as writing `null` (verified by testing).

## Examples

### Let a picture zoom with two fingers

```js
const scroller = new UIScrollView();
scroller.frame = new CGRect(0, 100, 300, 400);
const picture = new UIView();
picture.frame = new CGRect(0, 0, 300, 400);
picture.backgroundColor = UIColor.systemBlueColor;
scroller.addSubview(picture);
scroller.contentSize = new CGSize(300, 400);

scroller.viewForZooming = picture;
scroller.minimumZoomScale = 1;
scroller.maximumZoomScale = 4;
```

**Effect**: once the scroll view is on a page, spreading two fingers on the blue area zooms it in, up to 4 times; when zoomed in you can drag to see each part; pinching back shrinks it to its original size. Pinching is **not verified in the simulator**.

### Zoom from code

```js
const scroller = new UIScrollView();
const picture = new UIView();
picture.frame = new CGRect(0, 0, 300, 400);
scroller.addSubview(picture);
scroller.maximumZoomScale = 4;

scroller.setZoomScale(2);
console.log(scroller.zoomScale);
scroller.viewForZooming = picture;
scroller.setZoomScale(2);
console.log(scroller.zoomScale, picture.frame.width);
```

**Result**: first logs `1`: without `viewForZooming`, zooming has no effect. Then logs `2 600` (verified by testing).

## Corresponding iOS API

`viewForZoomingInScrollView:` of `UIScrollViewDelegate`. Natively a delegate method returns the view to zoom; here it is set on a property beforehand, and the runtime answers from it when the system asks. There is no `delegate` to set.

## See also

- [`zoomScale`](zoomscale.md)
- The [`zoom`](zoom-event.md) event
- [Zoom content with two fingers](../../guides/scrolling.md#zoom-content-with-two-fingers)
