---
type: reference
native: "android.app.Notification.Builder#setColor"
---

# `ANotification`: `color` property

The **`color`** read-only property is the notification's accent color: the system uses it for the small icon's background, the app's name, and the text on buttons.

## Value

A [color](../colors.md) string, or `null`.

- Readable: yes. Reads back the string written in the constructor, as is: writing `'#1A73E8'` reads back `'#1A73E8'`.
- Writable: no. Assigning to it throws `TypeError`.
- Defaults to `null`: the system's color is used.

### Invalid values

A value in the constructor that isn't a valid color throws `TypeError`: `Failed to construct 'ANotification': options.color: "#GGG" is not a valid color`. For the colors you can write, see [Colors](../colors.md).

## Examples

```js
const n = new ANotification({ channelId: 'orders', contentTitle: 'Order shipped', color: '#1A73E8' });
console.log(n.color);
```

**Result**: The console prints `#1A73E8`.

## Corresponding Android API

`Notification.Builder.setColor(int)`. A color in Java is an ARGB integer; here it is a string in CSS notation. See [Colors](../colors.md).

## See also

- [Colors](../colors.md)
