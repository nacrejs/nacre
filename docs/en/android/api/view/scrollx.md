---
type: reference
native: "android.view.View#setScrollX"
---

# `View`: `scrollX` property

The **`scrollX`** property is the view's horizontal scroll position, in dp: how far the view's content has moved out to the left.

## Value

A number, which can be fractional or negative.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `0`.
- At 0 the content is at the far left. The larger the value, the further the content moves left, and the content on the right is revealed.
- [`HorizontalScrollView`](../horizontal-scroll-view.md) limits it to the range of the content: a negative number gives 0, and a number beyond the right end gives the maximum it can scroll to. Other views don't limit the range, so it can be negative.
- [`ScrollView`](../scroll-view.md) only scrolls vertically; whatever you write to its `scrollX`, it is 0.
- The user's finger, [`fling()`](../horizontal-scroll-view/fling.md), [`smoothScrollTo()`](../horizontal-scroll-view/smoothscrollto.md), [`fullScroll()`](../horizontal-scroll-view/fullscroll.md) and the like also change it. While the view is in an activity, what you read is the position at this moment; when it is taken out of the activity, the position at that moment stays in JS.
- A value you write only takes effect after the view has been laid out: a value written while the view is free, just after it was put in an activity, or just after its content was replaced is scrolled to after layout. Before it takes effect, what you read is the value you wrote.
- It is converted to whole pixels when handed to the system, and what you read back is still the number you wrote.
- When the user changes the display size in the system settings, the scroll position is kept in dp.
- The [`scroll`](scroll-event.md) event is dispatched when it changes. Writing the same value as the current one doesn't dispatch it.

### Invalid values

Not a finite number (`'abc'`, `NaN`): throws `TypeError`, for example `scrollX: expected a finite number, got "abc"`. After a throw the value doesn't change. A number in a string is converted as usual: `'7.5'` gives 7.5.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const strip = new HorizontalScrollView();
  const row = new LinearLayout();
  for (let i = 1; i <= 30; i++) {
    const tag = new TextView();
    tag.text = 'Tag ' + i;
    tag.paddingStart = 12;
    tag.paddingEnd = 12;
    row.addView(tag);
  }
  strip.contentView = row;
  strip.scrollX = 300;
  e.activity.contentView = strip;
});
```

**Effect**: When the activity appears, the row of tags has already scrolled 300 dp to the left.

## Corresponding Android API

`View.setScrollX(int)`, `getScrollX()` and `scrollTo(x, y)`. Java's `scrollBy(dx, 0)` is written as `view.scrollX += dx`. Java uses whole pixels; JS uses dp.

## See also

- [`scrollY`](scrolly.md): the vertical scroll position
- [`HorizontalScrollView`](../horizontal-scroll-view.md)
