---
type: reference
native: "android.widget.HorizontalScrollView#fullScroll"
---

# `HorizontalScrollView`: `fullScroll()` method

The **`fullScroll()`** method scrolls a `HorizontalScrollView` all the way to the left or right.

## Syntax

```
fullScroll(direction)
```

### Parameters

**`direction`**

`'left'` or `'right'`. `'left'` scrolls to the far left, `'right'` scrolls to the far right.

### Return value

A boolean: `true` when the system handled the scroll.

### Exceptions

**`TypeError`**

- No argument: `Failed to execute 'fullScroll': 1 argument required, but only 0 present.`
- The direction is not `'left'` or `'right'`: for example `fullScroll has no value "up"; expected one of: left / right`.

**`DOMException`**

`name` is `InvalidStateError`: the `HorizontalScrollView` is free, not in an activity. `Failed to execute 'fullScroll': the view is not attached to an activity`

## Description

- When `isSmoothScrollingEnabled` is `false`, it gets there immediately: after `fullScroll('left')`, `scrollX` is 0; after `fullScroll('right')`, it is the largest value it can scroll to.
- When `isSmoothScrollingEnabled` is `true` (the default), it scrolls there with an animation.
- When the position changes, [`scroll`](../view/scroll-event.md) is dispatched.

## Examples

```js
const strip = new HorizontalScrollView();
const toEnd = new TextView();
toEnd.text = 'To the end';
toEnd.addEventListener('click', () => {
  strip.fullScroll('right');
});
```

**Effect**: After `strip` and `toEnd` are both in an activity, tapping "To the end" scrolls `strip` to the far right with an animation.

## Corresponding Android API

`HorizontalScrollView.fullScroll(int direction)`. Java's `View.FOCUS_LEFT` and `View.FOCUS_RIGHT` are written as `'left'` and `'right'`.

## See also

- [`pageScroll()`](pagescroll.md)
- [`arrowScroll()`](arrowscroll.md)
- [`isSmoothScrollingEnabled`](issmoothscrollingenabled.md): whether it animates
- [`smoothScrollTo()`](smoothscrollto.md): scroll to a specific position
