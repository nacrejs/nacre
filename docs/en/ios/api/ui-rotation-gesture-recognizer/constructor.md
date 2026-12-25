---
type: reference
native: "-[UIRotationGestureRecognizer init]"
---

# `UIRotationGestureRecognizer()` constructor

The **`UIRotationGestureRecognizer()`** constructor creates a rotation recognizer, which recognizes two fingers turning around each other.

## Syntax

```
new UIRotationGestureRecognizer()
```

### Parameters

None.

### Return value

A new `UIRotationGestureRecognizer`. [`rotation`](rotation.md) is 0, [`velocity`](velocity.md) is 0, and it is not attached to any view.

### Exceptions

None.

## Description

It can be subclassed with `class … extends UIRotationGestureRecognizer`; the system doesn't call methods the subclass overrides. See [Subclassing native classes](../native-classes.md#subclassing-native-classes).

## Examples

```js
const card = new UIView();
const twist = new UIRotationGestureRecognizer();
twist.addEventListener('changed', (e) => {
  const { rotation } = e;
  console.log(rotation);
});
card.addGestureRecognizer(twist);
```

**Effect**: When two fingers turn on `card`, the console prints the angle turned, in radians (checked with real touches on a physical device: iPhone 14, iOS 27.2.1).

## Corresponding iOS API

`[[UIRotationGestureRecognizer alloc] init]`. Natively, `initWithTarget:action:` registers the callback at the same time; here you create it first and then listen with [`addEventListener()`](../ui-gesture-recognizer/addeventlistener.md).

## See also

- [Responding to gestures](../../guides/gestures.md#rotating-with-two-fingers)
