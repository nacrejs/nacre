---
type: reference
native: "android.app.NotificationChannel#getLockscreenVisibility"
---

# `NotificationChannel`: `lockscreenVisibility` property

The **`lockscreenVisibility`** read-only property is how much of this kind of notification shows on a lock screen protected by a password. The system and the user set it; the app can't. `null` leaves it alone: each notification's own [`visibility`](../a-notification/visibility.md) decides.

## Value

One of `'public'`, `'private'` and `'secret'`, or `null`.

| Value | Effect |
| --- | --- |
| `'public'` | The lock screen shows the notification's full content |
| `'private'` | The lock screen shows only that there is a notification, without its content; when the notification has a [`publicVersion`](../a-notification/publicversion.md), that version is shown |
| `'secret'` | The lock screen doesn't show it at all |
| `null` | Left alone; each notification's own `visibility` applies |

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`. The constructor's init doesn't have it either.
- A channel built with [`new NotificationChannel()`](constructor.md) reads `null`.
- A channel read back with [`getNotificationChannel()`](../notification-manager/getnotificationchannel.md) reads what the user set for this channel in the system settings. For a channel the app just created and the user hasn't changed, that is `null`.
- How much the lock screen finally shows also depends on the user's lock screen notification settings.

To control how much shows on the lock screen, the app sets each notification's [`visibility`](../a-notification/visibility.md) and [`publicVersion`](../a-notification/publicversion.md).

## Examples

```js
const manager = application.notificationManager;
manager.createNotificationChannel(new NotificationChannel({ id: 'security', name: 'Sign-in codes', importance: 'high' }));
const channel = manager.getNotificationChannel('security');
console.log(channel?.lockscreenVisibility);
```

**Result**: The console prints `null`. After the user sets "Sign-in codes" to not show on the lock screen in the system settings, running it again prints `secret`.

## Corresponding Android API

`NotificationChannel.getLockscreenVisibility()`. Java's `setLockscreenVisibility()` can only be changed by the system (its documentation says "only modifiable by the system and notification ranker"), so there is nothing that corresponds to it here. Java's `Notification.VISIBILITY_PUBLIC`, `VISIBILITY_PRIVATE` and `VISIBILITY_SECRET` are `'public'`, `'private'` and `'secret'` here; Java uses a special number for "left alone", which is `null` here.

## See also

- [`ANotification.visibility`](../a-notification/visibility.md): each notification's own setting
- [`ANotification.publicVersion`](../a-notification/publicversion.md)
- [`getNotificationChannel()`](../notification-manager/getnotificationchannel.md): read the current settings in the system
