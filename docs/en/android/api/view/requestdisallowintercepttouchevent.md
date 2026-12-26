---
type: reference
native: "android.view.ViewParent#requestDisallowInterceptTouchEvent"
---

# `View`: `requestDisallowInterceptTouchEvent()` method

The **`requestDisallowInterceptTouchEvent()`** method dynamically tells the view's parent and ancestors whether to stop intercepting the ongoing gesture.

## Syntax

```
requestDisallowInterceptTouchEvent(disallow)
```

### Parameters

**`disallow`**

A boolean (converted via `Boolean()`): `true` asks ancestors not to intercept the current gesture; `false` allows them to intercept again.

### Return value

`undefined`.

### Exceptions

- Missing argument: throws `TypeError`.
- Called while the view is free: throws `InvalidStateError` `DOMException`.

## Description

- Unlike [`disallowsParentIntercept`](disallowsparentintercept.md) (which declares once on touch down), this can be toggled dynamically inside synchronous `touchstart` / `touchmove` or detector callbacks as gesture direction becomes clear.
- Android resets the disallow flag automatically on the next `ACTION_DOWN`.

## Corresponding Android API

`view.getParent()?.requestDisallowInterceptTouchEvent(disallow)`.

## See also

- [`View`: `disallowsParentIntercept`](disallowsparentintercept.md)
- [`ViewGroup`: `touchintercept` event](../view-group/touchintercept-event.md)
