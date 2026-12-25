---
type: reference
native: "android.widget.HorizontalScrollView#arrowScroll"
---

# `HorizontalScrollView`: `arrowScroll()` method

The **`arrowScroll()`** method scrolls a `HorizontalScrollView` a short distance to the left or right, like pressing an arrow key on a keyboard.

## Syntax

```
arrowScroll(direction)
```

### Parameters

**`direction`**

`'left'` or `'right'`. `'left'` scrolls left, `'right'` scrolls right.

### Return value

A boolean: `true` when the system handled the scroll.

### Exceptions

**`TypeError`**

- No argument: `Failed to execute 'arrowScroll': 1 argument required, but only 0 present.`
- The direction is not `'left'` or `'right'`: for example `arrowScroll has no value "up"; expected one of: left / right`.

**`DOMException`**

`name` is `InvalidStateError`: the `HorizontalScrollView` is free, not in an activity. `Failed to execute 'arrowScroll': the view is not attached to an activity`

## Description

- When `isSmoothScrollingEnabled` is `false`, it gets there immediately.
- When `isSmoothScrollingEnabled` is `true` (the default), it scrolls there with an animation.
- When the position changes, [`scroll`](../view/scroll-event.md) is dispatched.

## Examples

```js
const strip = new HorizontalScrollView();
const right = new TextView();
right.text = 'A bit to the right';
right.addEventListener('click', () => {
  strip.arrowScroll('right');
});
```

**Effect**: After `strip` and `right` are both in an activity, each tap on "A bit to the right" scrolls `strip` a short distance to the right.

## Corresponding Android API

`HorizontalScrollView.arrowScroll(int direction)`. Java's `View.FOCUS_LEFT` and `View.FOCUS_RIGHT` are written as `'left'` and `'right'`.

## See also

- [`fullScroll()`](fullscroll.md)
- [`pageScroll()`](pagescroll.md)
- [`isSmoothScrollingEnabled`](issmoothscrollingenabled.md): whether it animates
- [`smoothScrollTo()`](smoothscrollto.md): scroll to a specific position
