---
type: reference
native: "android.app.Notification.Builder#setWhen"
---

# `ANotification`: `when` property

The **`when`** read-only property is the moment the thing the notification is about happened, such as when a message was sent. `null` means the moment it is posted. When [`showWhen`](showwhen.md) is `true`, the notification shows this moment.

## Value

A number, or `null`. The number is in milliseconds since January 1, 1970 (UTC), on the same clock as `Date.now()`.

- Readable: yes. Reads back the value written in the constructor, converted with `Number()`.
- Writable: no. Assigning to it throws `TypeError`.
- Defaults to `null`: the moment it is posted with [`notify()`](../notification-manager/notify.md).
- The notification shows this moment only when [`showWhen`](showwhen.md) is `true`.
- The system also sorts notifications by it.
- It isn't the moment the notification was posted: that is `postTime` in [`activeNotifications`](../notification-manager/activenotifications.md).

### Invalid values

A value in the constructor that can't be converted to a finite number throws `TypeError`: `Failed to construct 'ANotification': options.when must be a finite number, got "today"`.

## Examples

```js
const sentAt = Date.parse('2026-12-09T08:30:00Z');
const n = new ANotification({ channelId: 'chat', contentTitle: 'Alex', contentText: 'Good morning', when: sentAt, showWhen: true });
console.log(n.when === sentAt);
```

**Result**: The console prints `true`. Once it is posted, the notification shows when the message was sent.

## Corresponding Android API

`Notification.Builder.setWhen(long)`. In Java, when it isn't set, it is the moment the `Builder` was created; here, when it isn't set, it is `null`, the moment the notification is posted.

## See also

- [`showWhen`](showwhen.md): whether the notification shows this moment
- [`activeNotifications`](../notification-manager/activenotifications.md): `postTime` is the moment it was posted
- [Units](../units.md#time-milliseconds-and-nanoseconds): the unit of time
