---
type: reference
native: "android.view.View#setVerticalFadingEdgeEnabled"
---

# `View`: `isVerticalFadingEdgeEnabled` property

The **`isVerticalFadingEdgeEnabled`** property decides whether the top and bottom edges of the view fade: the content gradually fades as it scrolls toward the top or bottom edge, hinting that there is more content that way.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `false`.
- A written value is converted with `Boolean()`.
- The length of the fade is [`fadingEdgeLength`](fadingedgelength.md).

## Examples

```js
const scroller = new ScrollView();
scroller.isVerticalFadingEdgeEnabled = true;
scroller.fadingEdgeLength = 32;
```

**Effect**: After `scroller` is in an activity, while it can still scroll down, the content gradually fades within 32 dp of the bottom edge; once it has scrolled past the top, the top edge does the same.

## Corresponding Android API

`View.setVerticalFadingEdgeEnabled(boolean)` and `isVerticalFadingEdgeEnabled()`.

## See also

- [`isHorizontalFadingEdgeEnabled`](ishorizontalfadingedgeenabled.md)
- [`fadingEdgeLength`](fadingedgelength.md)
- [Making a scrollable activity](../../guides/scrolling.md#fading-the-content-at-the-edges)
