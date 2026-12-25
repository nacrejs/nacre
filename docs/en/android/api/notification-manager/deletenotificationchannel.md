---
type: reference
native: "android.app.NotificationManager#deleteNotificationChannel"
---

# `NotificationManager`: `deleteNotificationChannel()` method

The **`deleteNotificationChannel()`** method deletes one of this app's notification channels.

## Syntax

```
deleteNotificationChannel(id)
```

### Parameters

**`id`**

The channel's `id`, a string. Other values are converted to a string with `String()`.

### Return value

None (`undefined`).

- After it returns, [`getNotificationChannel(id)`](getnotificationchannel.md) reads `null`, and the channel isn't in [`notificationChannels`](notificationchannels.md). Verified on a Pixel 6 (Android 17).
- Notifications of this channel that are still showing disappear with it.
- When there is no channel with this `id`, it does nothing and doesn't throw.
- The system remembers deleted channels: when [`createNotificationChannel()`](createnotificationchannel.md) is later called with the same `id`, the channel is restored with the settings it had before it was deleted. To get a channel with different settings, use a new `id`.

### Exceptions

**`TypeError`**

- No argument: `Failed to execute 'deleteNotificationChannel' on 'NotificationManager': 1 argument required, but only 0 present.`

## Examples

### Delete a channel that is no longer used

```js
const manager = application.notificationManager;
manager.deleteNotificationChannel('promotions');
console.log(manager.getNotificationChannel('promotions'));
```

**Result**: The console prints `null`.

## Corresponding Android API

`NotificationManager.deleteNotificationChannel(String)`.

## See also

- [`createNotificationChannel()`](createnotificationchannel.md)
- [`notificationChannels`](notificationchannels.md)
