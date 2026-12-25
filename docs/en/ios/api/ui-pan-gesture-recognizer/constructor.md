---
type: reference
native: "-[UIPanGestureRecognizer init]"
---

# `UIPanGestureRecognizer()` constructor

The **`UIPanGestureRecognizer()`** constructor creates a pan recognizer: it recognizes the gesture once a finger touches down and moves a short distance.

## Syntax

```
new UIPanGestureRecognizer()
```

### Parameters

None.

### Return value

A new `UIPanGestureRecognizer`. [`minimumNumberOfTouches`](minimumnumberoftouches.md) is 1, [`maximumNumberOfTouches`](maximumnumberoftouches.md) is 4294967295, and it isn't attached to any view.

### Exceptions

None.

## Description

It can be subclassed with `class … extends UIPanGestureRecognizer`; the system doesn't call methods the subclass overrides. See [Subclassing native classes](../native-classes.md#subclassing-native-classes).

## Examples

```js
const card = new UIView();
const drag = new UIPanGestureRecognizer();
drag.addEventListener('changed', (e) => {
  const { translation } = e;
  console.log(translation.x, translation.y);
});
card.addGestureRecognizer(drag);
```

**Effect**: When you press on `card` and move your finger, the console keeps printing the translation accumulated since the gesture began (checked with real touches on a physical device: iPhone 14, iOS 27.2.1).

## Corresponding iOS API

`[[UIPanGestureRecognizer alloc] init]`. In native code, `initWithTarget:action:` registers the callback at the same time; here you create the recognizer first and then listen with [`addEventListener()`](../ui-gesture-recognizer/addeventlistener.md).

## See also

- [`changed`](../ui-gesture-recognizer/changed-event.md)
- [Responding to gestures](../../guides/gestures.md#dragging-a-view)
