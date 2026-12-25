---
type: reference
native: "-[UIScrollView stopScrollingAndZooming]"
---

# `UIScrollView`: `stopScrollingAndZooming()` method

The **`stopScrollingAndZooming()`** method immediately stops any scrolling and zooming in progress.

## Syntax

```
stopScrollingAndZooming()
```

### Parameters

None.

### Return value

None (`undefined`).

### Exceptions

None.

## Examples

```js
const scroller = new UIScrollView();
scroller.addEventListener('dragend', () => scroller.stopScrollingAndZooming());
```

**Effect**: after release, the content stops immediately with no momentum scrolling.

## Corresponding iOS API

`-[UIScrollView stopScrollingAndZooming]` (iOS 17.4 and later).

## See also

- [`isDecelerating`](isdecelerating.md)
