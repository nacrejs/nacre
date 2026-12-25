---
type: reference
native: "android.view.View#setHorizontalScrollbarThumbDrawable"
---

# `View`: `horizontalScrollbarThumbDrawable` property

The **`horizontalScrollbarThumbDrawable`** property is the thumb of the horizontal scroll bar, a [`Drawable`](../drawable.md).

The thumb is the part of the scroll bar that represents the stretch of content that is visible, and it moves with the scrolling. A `Drawable` is something that can be drawn: a color, a gradient rounded rectangle, an image.

## Value

A `Drawable`, or `null` (none).

- Readable: yes. What you read back is the same object you wrote.
- Writable: yes. It can be written while the view is free.
- Default: `null`.
- A view has no thumb by default: after you turn the scroll bar on, you have to give it a `Drawable` before you can see the scroll bar.
- To make it visible, also set [`isHorizontalScrollBarEnabled`](ishorizontalscrollbarenabled.md) to `true`.

### Invalid values

Neither a `Drawable` nor `null`: throws `TypeError`, for example `horizontalScrollbarThumbDrawable: expected a Drawable, got Object`. After a throw, the value doesn't change.

## Examples

```js
const strip = new HorizontalScrollView();
strip.isHorizontalScrollBarEnabled = true;
strip.horizontalScrollbarThumbDrawable = new ColorDrawable('#cc3366');
```

**Effect**: After `strip` is in an activity, a red thumb appears along the bottom edge when it scrolls horizontally.

## Corresponding Android API

`View.setHorizontalScrollbarThumbDrawable(Drawable)` and `getHorizontalScrollbarThumbDrawable()`.

## See also

- [`horizontalScrollbarTrackDrawable`](horizontalscrollbartrackdrawable.md): the track under the thumb
- [`isHorizontalScrollBarEnabled`](ishorizontalscrollbarenabled.md)
- [`GradientDrawable`](../gradient-drawable.md), [`ColorDrawable`](../color-drawable.md)
- [Making a scrollable activity](../../guides/scrolling.md#showing-a-scroll-bar)
