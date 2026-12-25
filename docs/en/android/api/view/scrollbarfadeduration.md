---
type: reference
native: "android.view.View#setScrollBarFadeDuration"
---

# `View`: `scrollBarFadeDuration` property

The **`scrollBarFadeDuration`** property is how long the scroll bar takes to fade from starting to fade until it disappears completely, in [milliseconds](../units.md).

## Value

A number, 0 or greater.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `250`.
- It is rounded to whole milliseconds when handed to the system.
- It only has an effect when [`isScrollbarFadingEnabled`](isscrollbarfadingenabled.md) is `true`.

### Invalid values

- A negative number: throws `RangeError`, for example `scrollBarFadeDuration: expected a number not less than 0, got -1`.
- Not a finite number: throws `TypeError`, for example `scrollBarFadeDuration: expected a finite number, got "slow"`.

After a throw the value doesn't change.

## Examples

```js
const scroller = new ScrollView();
scroller.isScrollbarFadingEnabled = true;
scroller.scrollBarFadeDuration = 500;
```

**Effect**: After `scroller` is put in an activity, the scroll bar fades out over 500 milliseconds.

## Corresponding Android API

`View.setScrollBarFadeDuration(int)` and `getScrollBarFadeDuration()`.

## See also

- [`isScrollbarFadingEnabled`](isscrollbarfadingenabled.md)
- [`scrollBarDefaultDelayBeforeFade`](scrollbardefaultdelaybeforefade.md)
