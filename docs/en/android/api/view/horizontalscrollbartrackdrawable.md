---
type: reference
native: "android.view.View#setHorizontalScrollbarTrackDrawable"
---

# `View`: `horizontalScrollbarTrackDrawable` property

The **`horizontalScrollbarTrackDrawable`** property is the track of the horizontal scroll bar, a [`Drawable`](../drawable.md).

The track is the strip under the thumb that is as long as the whole scroll bar. A `Drawable` is something that can be drawn: a color, a gradient rounded rectangle, an image.

## Value

A `Drawable`, or `null` (none).

- Readable: yes. What you read back is the same object you wrote.
- Writable: yes. It can be written while the view is free.
- Default: `null`.
- When it is `null` there is no track, and only the thumb is drawn.
- To make it visible, also set [`isHorizontalScrollBarEnabled`](ishorizontalscrollbarenabled.md) to `true`.

### Invalid values

Neither a `Drawable` nor `null`: throws `TypeError`, for example `horizontalScrollbarTrackDrawable: expected a Drawable, got Object`. After a throw, the value doesn't change.

## Examples

```js
const strip = new HorizontalScrollView();
strip.isHorizontalScrollBarEnabled = true;
strip.horizontalScrollbarThumbDrawable = new ColorDrawable('#cc3366');
strip.horizontalScrollbarTrackDrawable = new ColorDrawable('#00000010');
```

**Effect**: After `strip` is in an activity, there is a very light gray track along the bottom edge, and the red thumb moves on it.

## Corresponding Android API

`View.setHorizontalScrollbarTrackDrawable(Drawable)` and `getHorizontalScrollbarTrackDrawable()`.

## See also

- [`horizontalScrollbarThumbDrawable`](horizontalscrollbarthumbdrawable.md): the thumb
- [`isHorizontalScrollBarEnabled`](ishorizontalscrollbarenabled.md)
- [`GradientDrawable`](../gradient-drawable.md), [`ColorDrawable`](../color-drawable.md)
- [Making a scrollable activity](../../guides/scrolling.md#showing-a-scroll-bar)
