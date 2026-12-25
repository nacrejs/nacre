---
type: reference
native: "android.app.NotificationChannel#canShowBadge"
---

# `NotificationChannel`: `showBadge` property

The **`showBadge`** read-only property says whether, while this kind of notification is showing, the app's icon on the home screen may show a dot (a notification dot) telling the user there are unread notifications.

## Value

A boolean.

- Readable: yes. Reads back the value written in the constructor.
- Writable: no. Assigning to it throws `TypeError`.
- `true` (the default): the dot may show. Whether it does also depends on the user's settings and the launcher.
- `false`: this kind of notification doesn't make the icon show a dot.
- The user can change it in the system settings; what [`getNotificationChannel()`](../notification-manager/getnotificationchannel.md) reads is the value after that.

## Examples

```js
const channel = new NotificationChannel({ id: 'sync', name: 'Sync', importance: 'low', showBadge: false });
console.log(channel.showBadge);
```

**Result**: The console prints `false`.

## Corresponding Android API

`NotificationChannel.canShowBadge()` and `setShowBadge(boolean)`.

## See also

- [`ANotification.number`](../a-notification/number.md)
