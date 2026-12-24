---
type: reference
native: "-[UIPinchGestureRecognizer init]"
---

# `UIPinchGestureRecognizer()` constructor

The **`UIPinchGestureRecognizer()`** constructor creates a pinch gesture recognizer, which recognizes two fingers spreading apart or pinching together.

## Syntax

```
new UIPinchGestureRecognizer()
```

### Parameters

None.

### Return value

A new `UIPinchGestureRecognizer`. [`scale`](scale.md) is 1, [`velocity`](velocity.md) is 0, and it is not attached to any view.

### Exceptions

None.

## Description

It can be subclassed with `class … extends UIPinchGestureRecognizer`; the system doesn't call methods the subclass overrides. See [Subclassing native classes](../native-classes.md#subclassing-native-classes).

## Examples

```js
const card = new UIView();
const pinch = new UIPinchGestureRecognizer();
pinch.addEventListener('changed', (e) => {
  const { scale } = e;
  console.log(scale);
});
card.addGestureRecognizer(pinch);
```

**Effect**: spreading two fingers on `card` logs numbers greater than 1; pinching logs numbers less than 1 (checked with real touches on a physical device: iPhone 14, iOS 27.2.1).

## Corresponding iOS API

`[[UIPinchGestureRecognizer alloc] init]`. Natively, `initWithTarget:action:` registers the callback at the same time; here you create the recognizer first, then listen with [`addEventListener()`](../ui-gesture-recognizer/addeventlistener.md).

## See also

- [Responding to gestures](../../guides/gestures.md#pinching-to-zoom)
