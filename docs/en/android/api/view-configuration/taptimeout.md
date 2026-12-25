---
type: reference
native: "android.view.ViewConfiguration#getTapTimeout"
---

# `ViewConfiguration.tapTimeout` static property

The **`ViewConfiguration.tapTimeout`** static property is how long a finger can be held down before it no longer counts as a tap and counts as a press, in milliseconds.

## Value

A positive integer, in milliseconds.

- Readable: yes. Each read asks the system.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't need an activity and can be read at any time.
- The [`showpress`](../gesture-detector/showpress-event.md) event of the [`GestureDetector`](../gesture-detector.md) is dispatched after a finger has been held still for longer than this.
- On a Pixel 6 (Android 17) it is `100`.

## Examples

```js
console.log(ViewConfiguration.tapTimeout);
```

**Result**: On a Pixel 6 (Android 17) it prints `100`.

## Corresponding Android API

`ViewConfiguration.getTapTimeout()`, combined into a read-only static property.

## See also

- [`ViewConfiguration`](../view-configuration.md)
- [`ViewConfiguration.longPressTimeout`](longpresstimeout.md)
- [`GestureDetector`: `showpress` event](../gesture-detector/showpress-event.md)
- [Responding to touch and gestures](../../guides/touch.md#using-the-systems-thresholds)
