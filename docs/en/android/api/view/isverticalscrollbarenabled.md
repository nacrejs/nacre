---
type: reference
native: "android.view.View#setVerticalScrollBarEnabled"
---

# `View`: `isVerticalScrollBarEnabled` property

The **`isVerticalScrollBarEnabled`** property decides whether the view draws the vertical scroll bar when it scrolls vertically.

A scroll bar is a thin strip along the edge of the view that shows which stretch of the content you have scrolled to. It is made of a thumb (the part that represents the visible stretch) and a track (the strip under the thumb).

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `false`, and the same for [`ScrollView`](../scroll-view.md).
- A written value is converted with `Boolean()`: `0` gives `false`.
- Setting it to `true` alone doesn't show a scroll bar: a view has no thumb by default, so you also have to give [`verticalScrollbarThumbDrawable`](verticalscrollbarthumbdrawable.md) a `Drawable`.

## Examples

```js
const scroller = new ScrollView();
scroller.isVerticalScrollBarEnabled = true;
const thumb = new GradientDrawable();
thumb.color = '#3366cc';
thumb.cornerRadius = 3;
scroller.verticalScrollbarThumbDrawable = thumb;
```

**Effect**: After `scroller` is in an activity, a blue rounded thumb appears on the right when it scrolls.

## Corresponding Android API

`View.setVerticalScrollBarEnabled(boolean)` and `isVerticalScrollBarEnabled()`.

## See also

- [`isHorizontalScrollBarEnabled`](ishorizontalscrollbarenabled.md)
- [`verticalScrollbarThumbDrawable`](verticalscrollbarthumbdrawable.md), [`verticalScrollbarTrackDrawable`](verticalscrollbartrackdrawable.md)
- [`scrollBarSize`](scrollbarsize.md), [`scrollBarStyle`](scrollbarstyle.md), [`verticalScrollbarPosition`](verticalscrollbarposition.md)
- [`isScrollbarFadingEnabled`](isscrollbarfadingenabled.md)
- [Making a scrollable activity](../../guides/scrolling.md#showing-a-scroll-bar)
