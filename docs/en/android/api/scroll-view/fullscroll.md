---
type: reference
native: "android.widget.ScrollView#fullScroll"
---

# `ScrollView`: `fullScroll()` method

The **`fullScroll()`** method scrolls the `ScrollView` to the very top or the very bottom.

## Syntax

```
fullScroll(direction)
```

### Parameters

**`direction`**

`'up'` or `'down'`. `'up'` scrolls to the very top and `'down'` scrolls to the very bottom.

### Return value

A boolean: `true` when the system handled the scroll.

### Exceptions

**`TypeError`**

- No argument is passed: `Failed to execute 'fullScroll': 1 argument required, but only 0 present.`
- The direction is not `'up'` or `'down'`: for example `fullScroll has no value "left"; expected one of: up / down`.

**`DOMException`**

`name` is `InvalidStateError`: the `ScrollView` is free and has not been put in an activity. `Failed to execute 'fullScroll': the view is not attached to an activity`

## Description

- When `isSmoothScrollingEnabled` is `false` it gets there immediately: after `fullScroll('down')`, `scrollY` is the largest value it can scroll to, and after `fullScroll('up')` it is 0.
- When `isSmoothScrollingEnabled` is `true` (the default) it scrolls there with an animation.
- When the position changes, [`scroll`](../view/scroll-event.md) is dispatched.

## Examples

```js
const scroller = new ScrollView();
const toBottom = new TextView();
toBottom.text = 'To the bottom';
toBottom.addEventListener('click', () => {
  scroller.fullScroll('down');
});
```

**Effect**: After `scroller` and `toBottom` are both put in an activity, tapping "To the bottom" scrolls `scroller` to the very bottom with an animation.

## Corresponding Android API

`ScrollView.fullScroll(int direction)`. Java's `View.FOCUS_UP` and `View.FOCUS_DOWN` are written as `'up'` and `'down'`.

## See also

- [`pageScroll()`](pagescroll.md)
- [`arrowScroll()`](arrowscroll.md)
- [`isSmoothScrollingEnabled`](issmoothscrollingenabled.md): whether to animate
- [`smoothScrollTo()`](smoothscrollto.md): scroll to a specific position
