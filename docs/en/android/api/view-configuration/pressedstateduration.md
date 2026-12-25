---
type: reference
native: "android.view.ViewConfiguration#getPressedStateDuration"
---

# `ViewConfiguration.pressedStateDuration` static property

The **`ViewConfiguration.pressedStateDuration`** static property is how long the pressed state is shown after a tap, in milliseconds.

## Value

A positive integer, in milliseconds.

- Readable: yes. Each read asks the system.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't need an activity and can be read at any time.
- On a Pixel 6 (Android 17) it is `64`.

## Examples

```js
console.log(ViewConfiguration.pressedStateDuration);
```

**Result**: On a Pixel 6 (Android 17) it prints `64`.

## Corresponding Android API

`ViewConfiguration.getPressedStateDuration()`, combined into a read-only static property.

## See also

- [`ViewConfiguration`](../view-configuration.md)
- [`View`: `isPressed`](../view/ispressed.md)
- [Responding to touch and gestures](../../guides/touch.md#using-the-systems-thresholds)
