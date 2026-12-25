---
type: reference
native: "android.view.ViewConfiguration#getJumpTapTimeout"
---

# `ViewConfiguration.jumpTapTimeout` static property

The **`ViewConfiguration.jumpTapTimeout`** static property is how long to wait to judge whether a touch is a jump tap, in milliseconds.

## Value

A positive integer, in milliseconds.

- Readable: yes. Each read asks the system.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't need an activity and can be read at any time.
- On a Pixel 6 (Android 17) it is `500`.

## Examples

```js
console.log(ViewConfiguration.jumpTapTimeout);
```

**Result**: On a Pixel 6 (Android 17) it prints `500`.

## Corresponding Android API

`ViewConfiguration.getJumpTapTimeout()`, combined into a read-only static property.

## See also

- [`ViewConfiguration`](../view-configuration.md)
- [Responding to touch and gestures](../../guides/touch.md#using-the-systems-thresholds)
