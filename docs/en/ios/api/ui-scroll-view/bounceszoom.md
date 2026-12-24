---
type: reference
native: UIScrollView.bouncesZoom
---

# `UIScrollView`: `bouncesZoom` property

The **`bouncesZoom`** property indicates whether, after zooming beyond the minimum or maximum scale, it springs back into range on release.

## Value

A boolean.

| Value | Effect |
| --- | --- |
| `true` | It can go slightly beyond, springing back on release |
| `false` | Zooming stops at the edge of the range |

- Readable and writable.
- Defaults to `true` and reads back `false` when set to `false` (verified); zoom bounce behavior under a real pinch gesture is **not verified in the simulator**.
- Values of other types are converted by JS truthiness.
- No change event: only the app's own code changes it.

## Examples

```js
const scroller = new UIScrollView();
scroller.bouncesZoom = false;
console.log(scroller.bouncesZoom);
```

**Effect**: the console logs `false`. Zooming stops at the edge of the range; **not verified in the simulator**.

## Corresponding iOS API

`UIScrollView.bouncesZoom`.

## See also

- [`minimumZoomScale`](minimumzoomscale.md)
