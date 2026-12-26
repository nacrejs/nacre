---
type: reference
native: "android.view.View#setOnScrollChangeListener"
---

# `View`: `scroll` event

The **`scroll`** event is dispatched when the scroll position of a view changes. Read the new position from [`scrollX`](scrollx.md) and [`scrollY`](scrolly.md).

## Syntax

```
view.addEventListener('scroll', (event) => { })
```

## Event object

An [`Event`](../event.md). `target` is the view that scrolled. It can't be canceled and carries no other data.

The `scroll` of the list [`RecyclerView`](../recycler-view.md) uses a different event object, which carries how far this scroll went; see [`RecyclerViewScrollEvent`](../recycler-view-scroll-event.md).

## When it is dispatched

- The scroll position changes, no matter who changed it: the user's finger, code writing `scrollX` / `scrollY`, [`smoothScrollTo()`](../scroll-view/smoothscrollto.md), [`fling()`](../scroll-view/fling.md).
- An animated scroll (`smoothScrollTo()`, `fling()`, after a finger flick) dispatches it many times along the way.
- Writing the same position as the current one doesn't dispatch it.
- It is dispatched synchronously when the scroll position changes (for example immediately when writing `scrollY`). A listener reads the position after the change.
- A listener can be added while the view is free, and it starts receiving events once the view is in an activity.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const scroller = new ScrollView();
  const column = new LinearLayout();
  column.orientation = 'vertical';
  for (let i = 1; i <= 80; i++) {
    const row = new TextView();
    row.text = 'Row ' + i;
    row.textSize = 20;
    column.addView(row);
  }
  scroller.contentView = column;
  e.activity.contentView = scroller;

  scroller.addEventListener('scroll', () => {
    console.log('Scrolled to', scroller.scrollY);
  });
});
```

**Effect**: While the user swipes up and down, the console keeps printing the current scroll position (dp).

## Corresponding Android API

`View.setOnScrollChangeListener()`. Java's callback carries both the new and the old position; the JS event doesn't: read the new position from `scrollX` and `scrollY`, and if you need the old one, record it yourself in the previous event.

## See also

- [`scrollY`](scrolly.md), [`scrollX`](scrollx.md)
- [`canScroll()`](canscroll.md): find out whether it has reached the end
- [Making a scrollable activity](../../guides/scrolling.md#knowing-where-it-has-scrolled-to)
