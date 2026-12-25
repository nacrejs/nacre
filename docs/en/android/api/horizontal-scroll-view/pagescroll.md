---
type: reference
native: "android.widget.HorizontalScrollView#pageScroll"
---

# `HorizontalScrollView`: `pageScroll()` method

The **`pageScroll()`** method turns a `HorizontalScrollView` one page to the left or right.

## Syntax

```
pageScroll(direction)
```

### Parameters

**`direction`**

`'left'` or `'right'`. `'left'` turns a page to the left, `'right'` turns a page to the right.

### Return value

A boolean: `true` when the system handled the scroll.

### Exceptions

**`TypeError`**

- No argument: `Failed to execute 'pageScroll': 1 argument required, but only 0 present.`
- The direction is not `'left'` or `'right'`: for example `pageScroll has no value "up"; expected one of: left / right`.

**`DOMException`**

`name` is `InvalidStateError`: the `HorizontalScrollView` is free, not in an activity. `Failed to execute 'pageScroll': the view is not attached to an activity`

## Description

- When `isSmoothScrollingEnabled` is `false`, it gets there immediately.
- When `isSmoothScrollingEnabled` is `true` (the default), it scrolls there with an animation.
- When the position changes, [`scroll`](../view/scroll-event.md) is dispatched.

## Examples

```js
const strip = new HorizontalScrollView();
const nextPage = new TextView();
nextPage.text = 'Next page';
nextPage.addEventListener('click', () => {
  strip.pageScroll('right');
});
```

**Effect**: After `strip` and `nextPage` are both in an activity, each tap on "Next page" turns `strip` one page to the right.

## Corresponding Android API

`HorizontalScrollView.pageScroll(int direction)`. Java's `View.FOCUS_LEFT` and `View.FOCUS_RIGHT` are written as `'left'` and `'right'`.

## See also

- [`fullScroll()`](fullscroll.md)
- [`arrowScroll()`](arrowscroll.md)
- [`isSmoothScrollingEnabled`](issmoothscrollingenabled.md): whether it animates
- [`smoothScrollTo()`](smoothscrollto.md): scroll to a specific position
