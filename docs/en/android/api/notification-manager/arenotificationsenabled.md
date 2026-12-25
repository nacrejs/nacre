---
type: reference
native: "android.app.NotificationManager#areNotificationsEnabled"
---

# `NotificationManager`: `areNotificationsEnabled` property

The **`areNotificationsEnabled`** read-only property tells whether the user lets this app show notifications.

## Value

A boolean.

- Readable: yes. Every read asks the system for the current state.
- Writable: no. Assigning to it throws `TypeError`.
- `true`: notifications the app posts are shown, unless their channel has been turned off by the user.
- `false`: notifications the app posts aren't shown. [`notify()`](notify.md) still returns normally without throwing, but the notification doesn't appear and isn't in [`activeNotifications`](activenotifications.md).

Which value it has when:

- From Android 13: `false` until the user grants the runtime permission `android.permission.POST_NOTIFICATIONS`, `true` after. Verified on a Pixel 6 (Android 17).
- Android 11 and 12: there is no such permission, and it is `true` by default.
- `false` after the user turns off this app's notifications in the system settings.
- It covers only the app as a whole. When the user turns off a single channel, it stays `true`; whether that channel is off is the [`importance`](../notification-channel/importance.md) read from [`getNotificationChannel()`](getnotificationchannel.md), which is `'none'` for a channel that is off.

After the user changes it in the system settings, [`notificationsenabledchange`](notificationsenabledchange-event.md) is dispatched. Reading it again when the activity comes back to the foreground (the activity's `resume` event) also gives the new value.

## Examples

### Check whether notifications will show before posting

```js
const manager = application.notificationManager;
if (manager.areNotificationsEnabled) {
  console.log('Notifications will show');
} else {
  console.log('Notifications will not show; ask for the permission first');
}
```

**Result**: From Android 13, before the app has the notification permission it prints `Notifications will not show; ask for the permission first`; afterward it prints `Notifications will show`.

For how to ask for the permission, see the guide [Posting notifications](../../guides/notifications.md).

## Corresponding Android API

`NotificationManager.areNotificationsEnabled()`.

## See also

- [`notificationsenabledchange`](notificationsenabledchange-event.md): when it changes
- [`notify()`](notify.md)
- [Requesting runtime permissions](../../guides/permissions.md)
