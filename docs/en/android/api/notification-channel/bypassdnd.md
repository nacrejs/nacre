---
type: reference
native: "android.app.NotificationChannel#canBypassDnd"
---

# `NotificationChannel`: `bypassDnd` property

The **`bypassDnd`** read-only property says whether this kind of notification can still make a sound and pop up while the phone is in Do Not Disturb. Do Not Disturb is a switch the user turns on in the system; while it is on, most notifications make no sound. The system and the user set this value; the app can't.

## Value

A boolean.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`. The constructor's init doesn't have it either.
- `false`: blocked according to the Do Not Disturb rules.
- `true`: alerts as usual in Do Not Disturb.
- A channel built with [`new NotificationChannel()`](constructor.md) reads `false`.
- A channel read back with [`getNotificationChannel()`](../notification-manager/getnotificationchannel.md) reads what the user set for this channel in the system settings. For a channel the app just created and the user hasn't changed, that is `false`.

## Examples

```js
const manager = application.notificationManager;
manager.createNotificationChannel(new NotificationChannel({ id: 'alarms', name: 'Alarms', importance: 'high' }));
console.log(manager.getNotificationChannel('alarms')?.bypassDnd);
```

**Result**: The console prints `false`. After the user lets "Alarms" alert in Do Not Disturb in the system settings, running it again prints `true`.

## Corresponding Android API

`NotificationChannel.canBypassDnd()`. Java's `setBypassDnd()` only takes effect when the app has been granted access to Do Not Disturb, so there is nothing that corresponds to it here.

## See also

- [`importance`](importance.md)
- [`ANotification.category`](../a-notification/category.md): Do Not Disturb also lets notifications through by category
