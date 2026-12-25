---
type: reference
native: "android.view.ViewConfiguration#getDoubleTapTimeout"
---

# `ViewConfiguration.doubleTapTimeout` static property

The **`ViewConfiguration.doubleTapTimeout`** static property is the longest gap between two taps that still counts as a double tap, in milliseconds.

## Value

A positive integer, in milliseconds.

- Readable: yes. Each read asks the system.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't need an activity and can be read at any time.
- After a tap, if this time passes without a second tap, the [`GestureDetector`](../gesture-detector.md) dispatches [`singletapconfirmed`](../gesture-detector/singletapconfirmed-event.md).
- On a Pixel 6 (Android 17) it is `300`.

## Examples

```js
console.log(ViewConfiguration.doubleTapTimeout);
```

**Result**: On a Pixel 6 (Android 17) it prints `300`.

## Corresponding Android API

`ViewConfiguration.getDoubleTapTimeout()`, combined into a read-only static property.

## See also

- [`ViewConfiguration`](../view-configuration.md)
- [`doubleTapSlop`](doubletapslop.md): the farthest apart two taps can be
- [`GestureDetector`: `singletapconfirmed` event](../gesture-detector/singletapconfirmed-event.md)
- [Responding to touch and gestures](../../guides/touch.md#using-the-systems-thresholds)
