---
type: reference
native: "android.app.Notification.Builder#setColor"
---

# `ANotification`: `color` property

The **`color`** read-only property is the notification's accent color: the system uses it for the small icon's background, the app's name, and the text on buttons.

## Value

A 32-bit ARGB color integer (such as `Color.BLUE`), or `null`.

- Readable: yes. Reads back the 32-bit integer written in the constructor.
- Writable: no. Assigning to it throws `TypeError`.
- Defaults to `null`: the system's color is used.

### Invalid values

A value in the constructor that isn't a finite number throws `TypeError`: `Failed to construct 'ANotification': options.color must be a finite ARGB color integer, got "#GGG"`.

## Examples

```js
const n = new ANotification({ channelId: 'orders', contentTitle: 'Order shipped', color: Color.BLUE });
console.log(n.color === Color.BLUE);
```

**Result**: The console prints `true`.

## Corresponding Android API

`Notification.Builder.setColor(int)`, passing a 32-bit ARGB integer directly.

## See also

- [`Color`](../color.md)
