---
type: reference
native: "android.view.View#setVerticalScrollbarTrackDrawable"
---

# `View`: `verticalScrollbarTrackDrawable` property

The **`verticalScrollbarTrackDrawable`** property is the track of the vertical scroll bar, a [`Drawable`](../drawable.md).

The track is the strip under the thumb that is as long as the whole scroll bar. A `Drawable` is something that can be drawn: a color, a rounded rectangle with a gradient, an image.

## Value

A `Drawable`, or `null` (none).

- Readable: yes. What you read back is the same object you wrote.
- Writable: yes. It can be written while the view is free.
- Default: `null`.
- When it is `null` there is no track and only the thumb is drawn.
- To be visible, you also have to set [`isVerticalScrollBarEnabled`](isverticalscrollbarenabled.md) to `true`.

### Invalid values

Neither a `Drawable` nor `null`: throws `TypeError`, for example `verticalScrollbarTrackDrawable: expected a Drawable, got Object`. After a throw the value doesn't change.

## Examples

```js
const scroller = new ScrollView();
scroller.isVerticalScrollBarEnabled = true;
scroller.verticalScrollbarThumbDrawable = new ColorDrawable('#888888');
scroller.verticalScrollbarTrackDrawable = new ColorDrawable('#00000010');
```

**Effect**: After `scroller` is put in an activity, there is a very faint gray track on the right, with the gray thumb moving along it.

## Corresponding Android API

`View.setVerticalScrollbarTrackDrawable(Drawable)` and `getVerticalScrollbarTrackDrawable()`.

## See also

- [`verticalScrollbarThumbDrawable`](verticalscrollbarthumbdrawable.md): the thumb
- [`isVerticalScrollBarEnabled`](isverticalscrollbarenabled.md)
- [`GradientDrawable`](../gradient-drawable.md), [`ColorDrawable`](../color-drawable.md)
- [Making a scrollable activity](../../guides/scrolling.md#showing-a-scroll-bar)
