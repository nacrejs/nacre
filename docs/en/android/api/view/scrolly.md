---
type: reference
native: "android.view.View#setScrollY"
---

# `View`: `scrollY` property

The **`scrollY`** property is the view's vertical scroll position, in dp: how far the view's content has moved up.

## Value

A number, which can be fractional or negative.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `0`.
- At 0 the content is at the very top. The larger the value, the further the content moves up, and the content below is revealed.
- [`ScrollView`](../scroll-view.md) limits it to the range of the content: a negative number gives 0, and a number beyond the bottom gives the maximum it can scroll to. Other views don't limit the range, so it can be negative.
- [`HorizontalScrollView`](../horizontal-scroll-view.md) only scrolls horizontally; whatever you write to its `scrollY`, it is 0.
- The user's finger, [`fling()`](../scroll-view/fling.md), [`smoothScrollTo()`](../scroll-view/smoothscrollto.md), [`fullScroll()`](../scroll-view/fullscroll.md) and the like also change it. While the view is in an activity, what you read is the position at this moment; when it is taken out of the activity, the position at that moment stays in JS.
- A value you write only takes effect after the view has been laid out: a value written while the view is free, just after it was put in an activity, or just after the `ScrollView`'s content was replaced is scrolled to after layout. Before it takes effect, what you read is the value you wrote.
- It is converted to whole pixels when handed to the system, and what you read back is still the number you wrote.
- When the user changes the display size in the system settings, the scroll position is kept in dp, with a difference of less than 1 dp before and after.
- The [`scroll`](scroll-event.md) event is dispatched when it changes. Writing the same value as the current one doesn't dispatch it.
- Writing it on a `ScrollView` cancels a scroll that was recorded with [`scrollToDescendant()`](../scroll-view/scrolltodescendant.md) while free and hasn't run yet.

### Invalid values

Not a finite number (`'abc'`, `NaN`): throws `TypeError`, for example `scrollY: expected a finite number, got "abc"`. After a throw the value doesn't change. A number in a string is converted as usual: `'7.5'` gives 7.5.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const scroller = new ScrollView();
  const column = new LinearLayout();
  column.orientation = 'vertical';
  for (let i = 1; i <= 60; i++) {
    const row = new TextView();
    row.text = 'Row ' + i;
    row.textSize = 20;
    column.addView(row);
  }
  scroller.contentView = column;
  scroller.scrollY = 500;
  e.activity.contentView = scroller;
});
```

**Effect**: When the activity appears, the list has already scrolled down 500 dp, and the first few rows can't be seen.

```js
const scroller = new ScrollView();
scroller.scrollY = -100;
console.log(scroller.scrollY);
```

**Result**: The console prints `-100`. A free `ScrollView` doesn't have a content range yet, so it reads back the value you wrote; after it is put in an activity and laid out, it is limited to 0.

## Corresponding Android API

`View.setScrollY(int)`, `getScrollY()` and `scrollTo(x, y)`. Java's `scrollBy(0, dy)` is written as `view.scrollY += dy`. Java uses whole pixels; JS uses dp.

## See also

- [`scrollX`](scrollx.md): the horizontal scroll position
- The [`scroll`](scroll-event.md) event
- [`smoothScrollTo()`](../scroll-view/smoothscrollto.md): scroll there with an animation
- [Making a scrollable activity](../../guides/scrolling.md)
