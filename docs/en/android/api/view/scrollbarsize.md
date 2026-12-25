---
type: reference
native: "android.view.View#setScrollBarSize"
---

# `View`: `scrollBarSize` property

The **`scrollBarSize`** property is the thickness of the scroll bar, in [dp](../units.md): the width of the vertical scroll bar and the height of the horizontal one.

## Value

A number, 0 or greater.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `4`.
- It is converted to whole pixels when handed to the system: rounded, and at least 1 pixel if not 0. What you read back is still the number you wrote.

### Invalid values

- A negative number: throws `RangeError`, for example `scrollBarSize: expected a number not less than 0, got -2`.
- Not a finite number: throws `TypeError`, for example `scrollBarSize: expected a finite number, got "abc"`.

After a throw the value doesn't change.

## Examples

```js
const scroller = new ScrollView();
scroller.isVerticalScrollBarEnabled = true;
scroller.verticalScrollbarThumbDrawable = new ColorDrawable('#888888');
scroller.scrollBarSize = 6;
```

**Effect**: After `scroller` is put in an activity, the vertical scroll bar is 6 dp wide.

## Corresponding Android API

`View.setScrollBarSize(int)` and `getScrollBarSize()`. Java uses whole pixels; JS uses dp.

## See also

- [`isVerticalScrollBarEnabled`](isverticalscrollbarenabled.md)
- [`scrollBarStyle`](scrollbarstyle.md)
