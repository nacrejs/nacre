---
type: reference
native: UIScrollView.directionalPressGestureRecognizer
---

# `UIScrollView`: `directionalPressGestureRecognizer` property

The **`directionalPressGestureRecognizer`** property is the gesture recognizer for arrow key presses. According to Apple's documentation, it is for the tvOS remote.

## Value

A [`UIGestureRecognizer`](../ui-gesture-recognizer.md), or `null`.

- Read-only. Assigning to it throws `TypeError`.
- On iOS (verified in the simulator on iPhone 18 Pro, iOS 27.2), reading it returns `null`.

## Examples

```js
const scroller = new UIScrollView();
console.log(scroller.directionalPressGestureRecognizer === null);
```

**Result**: logs `true` on iOS (`null`).

## Corresponding iOS API

`UIScrollView.directionalPressGestureRecognizer`.
