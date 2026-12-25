---
type: reference
native: "android.app.Notification.Builder#setNumber"
---

# `ANotification`: `number` property

The **`number`** read-only property is how many things this one notification stands for, such as `5` when "5 new messages" are combined into one notification. Some launchers show this number when the app's icon is long-pressed.

## Value

A 32-bit integer: -2147483648 to 2147483647.

- Readable: yes. Reads back the value written in the constructor, after converting it with `Number()` and truncating it toward zero.
- Writable: no. Assigning to it throws `TypeError`.
- Defaults to `0`.
- Where and how it shows depends on the launcher.

### Invalid values

An invalid value in the constructor throws:

- Can't be converted to a finite number: `TypeError: Failed to construct 'ANotification': options.number: expected a finite number, got "x"`
- Out of the 32-bit integer range: `RangeError: Failed to construct 'ANotification': options.number must be between -2147483648 and 2147483647, got 2147483648`

## Examples

```js
const n = new ANotification({ channelId: 'chat', contentTitle: '5 new messages', number: 5 });
console.log(n.number);
```

**Result**: The console prints `5`.

## Corresponding Android API

`Notification.Builder.setNumber(int)`.

## See also

- [`NotificationChannel.showBadge`](../notification-channel/showbadge.md): the notification dot on the icon
