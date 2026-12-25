---
type: reference
native: "android.widget.ScrollView#pageScroll"
---

# `ScrollView`: `pageScroll()` method

The **`pageScroll()`** method scrolls the `ScrollView` up or down by one page.

## Syntax

```
pageScroll(direction)
```

### Parameters

**`direction`**

`'up'` or `'down'`. `'up'` scrolls up by a page and `'down'` scrolls down by a page.

### Return value

A boolean: `true` when the system handled the scroll.

### Exceptions

**`TypeError`**

- No argument is passed: `Failed to execute 'pageScroll': 1 argument required, but only 0 present.`
- The direction is not `'up'` or `'down'`: for example `pageScroll has no value "left"; expected one of: up / down`.

**`DOMException`**

`name` is `InvalidStateError`: the `ScrollView` is free and has not been put in an activity. `Failed to execute 'pageScroll': the view is not attached to an activity`

## Description

- When `isSmoothScrollingEnabled` is `false` it gets there immediately. On a Pixel 6 (Android 17), a full-screen `ScrollView` scrolls more than 200 dp when paging down once, and paging up once returns to 0.
- When `isSmoothScrollingEnabled` is `true` (the default) it scrolls there with an animation.
- When the position changes, [`scroll`](../view/scroll-event.md) is dispatched.

## Examples

```js
const scroller = new ScrollView();
const nextPage = new TextView();
nextPage.text = 'Next page';
nextPage.addEventListener('click', () => {
  scroller.pageScroll('down');
});
```

**Effect**: After `scroller` and `nextPage` are both put in an activity, each tap on "Next page" scrolls `scroller` down by a page.

## Corresponding Android API

`ScrollView.pageScroll(int direction)`. Java's `View.FOCUS_UP` and `View.FOCUS_DOWN` are written as `'up'` and `'down'`.

## See also

- [`fullScroll()`](fullscroll.md)
- [`arrowScroll()`](arrowscroll.md)
- [`isSmoothScrollingEnabled`](issmoothscrollingenabled.md): whether to animate
- [`smoothScrollTo()`](smoothscrollto.md): scroll to a specific position
