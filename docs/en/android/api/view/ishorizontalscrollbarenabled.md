---
type: reference
native: "android.view.View#setHorizontalScrollBarEnabled"
---

# `View`: `isHorizontalScrollBarEnabled` property

The **`isHorizontalScrollBarEnabled`** property decides whether the view draws the horizontal scroll bar when it scrolls horizontally.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `false`, and the same for [`HorizontalScrollView`](../horizontal-scroll-view.md).
- A written value is converted with `Boolean()`: `0` gives `false`.
- Setting it to `true` alone doesn't show a scroll bar: a view has no thumb by default, so you also have to give [`horizontalScrollbarThumbDrawable`](horizontalscrollbarthumbdrawable.md) a `Drawable`.

## Examples

```js
const strip = new HorizontalScrollView();
strip.isHorizontalScrollBarEnabled = true;
strip.horizontalScrollbarThumbDrawable = new ColorDrawable('#cc3366');
```

**Effect**: After `strip` is in an activity, a red thumb appears along the bottom edge when it scrolls horizontally.

## Corresponding Android API

`View.setHorizontalScrollBarEnabled(boolean)` and `isHorizontalScrollBarEnabled()`.

## See also

- [`isVerticalScrollBarEnabled`](isverticalscrollbarenabled.md): what a scroll bar is
- [`horizontalScrollbarThumbDrawable`](horizontalscrollbarthumbdrawable.md), [`horizontalScrollbarTrackDrawable`](horizontalscrollbartrackdrawable.md)
