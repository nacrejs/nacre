---
type: reference
native: "android.view.View#setHorizontalFadingEdgeEnabled"
---

# `View`: `isHorizontalFadingEdgeEnabled` property

The **`isHorizontalFadingEdgeEnabled`** property decides whether the left and right edges of the view fade: the content gradually fades as it scrolls toward the left or right edge, hinting that there is more content that way.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `false`.
- A written value is converted with `Boolean()`.
- The length of the fade is [`fadingEdgeLength`](fadingedgelength.md).

## Examples

```js
const strip = new HorizontalScrollView();
strip.isHorizontalFadingEdgeEnabled = true;
```

**Effect**: After `strip` is in an activity, while it can still scroll right, the content gradually fades within 12 dp of the right edge.

## Corresponding Android API

`View.setHorizontalFadingEdgeEnabled(boolean)` and `isHorizontalFadingEdgeEnabled()`.

## See also

- [`isVerticalFadingEdgeEnabled`](isverticalfadingedgeenabled.md)
- [`fadingEdgeLength`](fadingedgelength.md)
