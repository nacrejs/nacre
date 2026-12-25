---
type: reference
native: "android.view.View#setScrollBarDefaultDelayBeforeFade"
---

# `View`: `scrollBarDefaultDelayBeforeFade` property

The **`scrollBarDefaultDelayBeforeFade`** property is how long after scrolling stops the scroll bar starts to fade, in [milliseconds](../units.md).

## Value

A number, 0 or greater.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `300`.
- It is rounded to whole milliseconds when handed to the system.
- It takes effect only when [`isScrollbarFadingEnabled`](isscrollbarfadingenabled.md) is `true`.

### Invalid values

- A negative number: throws `RangeError`, for example `scrollBarDefaultDelayBeforeFade: expected a number not less than 0, got -1`.
- Not a finite number: throws `TypeError`, for example `scrollBarDefaultDelayBeforeFade: expected a finite number, got "slow"`.

After a throw, the value doesn't change.

## Examples

```js
const scroller = new ScrollView();
scroller.isScrollbarFadingEnabled = true;
scroller.scrollBarDefaultDelayBeforeFade = 1500;
```

**Effect**: After `scroller` is in an activity, the scroll bar starts to fade only 1.5 seconds after scrolling stops.

## Corresponding Android API

`View.setScrollBarDefaultDelayBeforeFade(int)` and `getScrollBarDefaultDelayBeforeFade()`.

## See also

- [`isScrollbarFadingEnabled`](isscrollbarfadingenabled.md)
- [`scrollBarFadeDuration`](scrollbarfadeduration.md)
