---
type: reference
native: "android.app.Notification.Builder#setTimeoutAfter"
---

# `ANotification`: `timeoutAfter` property

The **`timeoutAfter`** read-only property is how long after it is posted the notification disappears on its own, in milliseconds. `null` means it doesn't disappear on its own.

## Value

An integer of at least 1 (milliseconds), or `null`.

- Readable: yes. Reads back the value written in the constructor, after converting it with `Number()` and truncating it toward zero.
- Writable: no. Assigning to it throws `TypeError`.
- Defaults to `null`: it stays until the user swipes it away or taps it, or the app cancels it.
- If it is still showing when the time is up, the system removes it.

Give a duration to notifications that are meaningless once the time has passed (verification codes, limited-time offers).

### Invalid values

An invalid value in the constructor throws:

- Can't be converted to a finite number: `TypeError: Failed to construct 'ANotification': options.timeoutAfter: expected a finite number, got "x"`
- Less than 1: `RangeError: Failed to construct 'ANotification': options.timeoutAfter must be between 1 and 9007199254740991, got 0`

## Examples

### A verification code that disappears after 5 minutes

```js
const n = new ANotification({
  channelId: 'security',
  contentTitle: 'Verification code 123456',
  timeoutAfter: 5 * 60 * 1000,
});
console.log(n.timeoutAfter);
```

**Result**: The console prints `300000`. Five minutes after it is posted, the notification, if it is still there, disappears on its own.

## Corresponding Android API

`Notification.Builder.setTimeoutAfter(long)`.

## See also

- [`cancel()`](../notification-manager/cancel.md): the app cancels it itself
