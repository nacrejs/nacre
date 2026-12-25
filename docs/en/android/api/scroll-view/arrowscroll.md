---
type: reference
native: "android.widget.ScrollView#arrowScroll"
---

# `ScrollView`: `arrowScroll()` method

The **`arrowScroll()`** method scrolls the `ScrollView` up or down by a small step, the same as pressing an arrow key on a keyboard once.

## Syntax

```
arrowScroll(direction)
```

### Parameters

**`direction`**

`'up'` or `'down'`. `'up'` scrolls up and `'down'` scrolls down.

### Return value

A boolean: `true` when the system handled the scroll.

### Exceptions

**`TypeError`**

- No argument is passed: `Failed to execute 'arrowScroll': 1 argument required, but only 0 present.`
- The direction is not `'up'` or `'down'`: for example `arrowScroll has no value "left"; expected one of: up / down`.

**`DOMException`**

`name` is `InvalidStateError`: the `ScrollView` is free and has not been put in an activity. `Failed to execute 'arrowScroll': the view is not attached to an activity`

## Description

- When `isSmoothScrollingEnabled` is `false` it gets there immediately. The distance scrolled is no more than one page.
- When `isSmoothScrollingEnabled` is `true` (the default) it scrolls there with an animation.
- When the position changes, [`scroll`](../view/scroll-event.md) is dispatched.

## Examples

```js
const scroller = new ScrollView();
const down = new TextView();
down.text = 'A bit down';
down.addEventListener('click', () => {
  scroller.arrowScroll('down');
});
```

**Effect**: After `scroller` and `down` are both put in an activity, each tap on "A bit down" scrolls `scroller` down by a small step.

## Corresponding Android API

`ScrollView.arrowScroll(int direction)`. Java's `View.FOCUS_UP` and `View.FOCUS_DOWN` are written as `'up'` and `'down'`.

## See also

- [`fullScroll()`](fullscroll.md)
- [`pageScroll()`](pagescroll.md)
- [`isSmoothScrollingEnabled`](issmoothscrollingenabled.md): whether to animate
- [`smoothScrollTo()`](smoothscrollto.md): scroll to a specific position
