---
type: reference
native: "android.view.ViewConfiguration#getLongPressTimeout"
---

# `ViewConfiguration.longPressTimeout` static property

The **`ViewConfiguration.longPressTimeout`** static property is how long a finger has to be held down to count as a long press, in milliseconds.

## Value

A positive integer, in milliseconds.

- Readable: yes. Each read asks the system.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't need an activity and can be read at any time.
- It is longer than [`ViewConfiguration.tapTimeout`](taptimeout.md).
- The user can change this time in the system's accessibility settings. Each read asks the system, so reading after a change gives the new value; there is no event when it changes, so read it when you use it.
- On a Pixel 6 (Android 17) it is `400`.

## Examples

```js
console.log(ViewConfiguration.longPressTimeout);
```

**Result**: On a Pixel 6 (Android 17) it prints `400`.

## Corresponding Android API

`ViewConfiguration.getLongPressTimeout()`, combined into a read-only static property.

## See also

- [`ViewConfiguration`](../view-configuration.md)
- [`ViewConfiguration.tapTimeout`](taptimeout.md)
- [`View`: `longclick` event](../view/longclick-event.md)
- [`GestureDetector`: `longpress` event](../gesture-detector/longpress-event.md)
- [Responding to touch and gestures](../../guides/touch.md#using-the-systems-thresholds)
