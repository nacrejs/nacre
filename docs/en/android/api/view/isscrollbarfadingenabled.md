---
type: reference
native: "android.view.View#setScrollbarFadingEnabled"
---

# `View`: `isScrollbarFadingEnabled` property

The **`isScrollbarFadingEnabled`** property decides whether the scroll bar gradually disappears when not scrolling.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `false`: the scroll bar is always shown.
- A written value is converted with `Boolean()`.
- When it is `true`, the scroll bar starts to fade [`scrollBarDefaultDelayBeforeFade`](scrollbardefaultdelaybeforefade.md) milliseconds after scrolling stops, and disappears completely over [`scrollBarFadeDuration`](scrollbarfadeduration.md) milliseconds.

## Examples

```js
const scroller = new ScrollView();
scroller.isVerticalScrollBarEnabled = true;
scroller.verticalScrollbarThumbDrawable = new ColorDrawable('#888888');
scroller.isScrollbarFadingEnabled = true;
scroller.scrollBarDefaultDelayBeforeFade = 800;
scroller.scrollBarFadeDuration = 500;
```

**Effect**: After `scroller` is in an activity, the scroll bar starts to fade 800 milliseconds after scrolling stops and disappears 500 milliseconds later.

## Corresponding Android API

`View.setScrollbarFadingEnabled(boolean)` and `isScrollbarFadingEnabled()`.

## See also

- [`scrollBarDefaultDelayBeforeFade`](scrollbardefaultdelaybeforefade.md), [`scrollBarFadeDuration`](scrollbarfadeduration.md)
- [`isVerticalScrollBarEnabled`](isverticalscrollbarenabled.md)
