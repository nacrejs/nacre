---
type: reference
native: UIScrollView.zoomAnimating
---

# `UIScrollView`: `isZoomAnimating` property

The **`isZoomAnimating`** property indicates whether a zoom animation is running.

## Value

A boolean.

- Read-only. Assigning to it throws `TypeError`.
- `false` for a new scroll view.
- No change event.

## Examples

```js
const scroller = new UIScrollView();
console.log(scroller.isZoomAnimating);
```

**Result**: logs `false`.

## Corresponding iOS API

`UIScrollView.zoomAnimating` (the getter is `isZoomAnimating`).

## See also

- [`zoomScale`](zoomscale.md)
