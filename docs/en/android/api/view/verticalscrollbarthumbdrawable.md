---
type: reference
native: "android.view.View#setVerticalScrollbarThumbDrawable"
---

# `View`: `verticalScrollbarThumbDrawable` property

The **`verticalScrollbarThumbDrawable`** property is the thumb of the vertical scroll bar, a [`Drawable`](../drawable.md).

The thumb is the part of the scroll bar that represents the stretch of content currently visible, and it moves as the view scrolls. A `Drawable` is something that can be drawn: a color, a rounded rectangle with a gradient, an image.

## Value

A `Drawable`, or `null` (none).

- Readable: yes. What you read back is the same object you wrote.
- Writable: yes. It can be written while the view is free.
- Default: `null`.
- A view has no thumb by default: after the scroll bar is turned on, you have to give it a `Drawable` before the scroll bar can be seen.
- To be visible, you also have to set [`isVerticalScrollBarEnabled`](isverticalscrollbarenabled.md) to `true`.

### Invalid values

Neither a `Drawable` nor `null`: throws `TypeError`, for example `verticalScrollbarThumbDrawable: expected a Drawable, got Object`. After a throw the value doesn't change.

## Examples

```js
const scroller = new ScrollView();
scroller.isVerticalScrollBarEnabled = true;
const thumb = new GradientDrawable();
thumb.color = '#3366cc';
thumb.cornerRadius = 3;
scroller.verticalScrollbarThumbDrawable = thumb;
```

**Effect**: After `scroller` is put in an activity, a blue rounded thumb appears on the right while scrolling.

## Corresponding Android API

`View.setVerticalScrollbarThumbDrawable(Drawable)` and `getVerticalScrollbarThumbDrawable()`.

## See also

- [`verticalScrollbarTrackDrawable`](verticalscrollbartrackdrawable.md): the track under the thumb
- [`isVerticalScrollBarEnabled`](isverticalscrollbarenabled.md)
- [`GradientDrawable`](../gradient-drawable.md), [`ColorDrawable`](../color-drawable.md)
- [Making a scrollable activity](../../guides/scrolling.md#showing-a-scroll-bar)
