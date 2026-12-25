---
type: reference
native: "android.app.NotificationManager#createNotificationChannel"
---

# `NotificationManager`: `createNotificationChannel()` method

The **`createNotificationChannel()`** method creates a notification channel in the system from a [`NotificationChannel`](../notification-channel.md). When a channel with the same `id` already exists, it only changes that channel's name and description.

## Syntax

```
createNotificationChannel(channel)
```

### Parameters

**`channel`**

A [`NotificationChannel`](../notification-channel.md), created with [`new NotificationChannel()`](../notification-channel/constructor.md).

### Return value

None (`undefined`).

- When it returns, the channel has been created: [`getNotificationChannel()`](getnotificationchannel.md) can read it right away, and it is in [`notificationChannels`](notificationchannels.md).
- Creating a channel doesn't need the notification permission: from Android 13, channels can be created before the user has granted it.
- When a channel with the same `id` already exists: the system replaces its name and description with those of `channel`, and leaves the other settings as they are. Once a channel has been created, its importance, sound, vibration and other settings belong to the user, and the app can't change them. Changing the name has been verified on a Pixel 6 (Android 17).
- One exception: when the new [`importance`](../notification-channel/importance.md) is lower than the current one and the user hasn't changed this channel's settings, the system lowers the importance.
- When a channel deleted with [`deleteNotificationChannel()`](deletenotificationchannel.md) is created again with the same `id`, the system restores it with the settings it had before it was deleted, not those in `channel`.
- The system doesn't necessarily store every value written in `channel`: to know the settings the system actually stored, read them with [`getNotificationChannel()`](getnotificationchannel.md) after creating the channel.

So creating all of the app's channels again at every launch is fine: the ones that already exist only get their name and description updated.

### Exceptions

**`TypeError`**

- No argument: `Failed to execute 'createNotificationChannel' on 'NotificationManager': 1 argument required, but only 0 present.`
- `channel` isn't a `NotificationChannel`, for example a plain object that looks like a channel: `Failed to execute 'createNotificationChannel' on 'NotificationManager': expected a NotificationChannel, got Object`

## Examples

### Create the channels at launch

```js
const manager = application.notificationManager;
manager.createNotificationChannel(new NotificationChannel({ id: 'orders', name: 'Orders', importance: 'high' }));
manager.createNotificationChannel(new NotificationChannel({ id: 'promotions', name: 'Promotions', importance: 'low' }));
console.log(manager.notificationChannels.map((c) => c.id).join(', '));
```

**Result**: The console prints `orders, promotions`; channels the app created earlier are listed too. In the system settings, under this app's notification settings, two channels appear: "Orders" and "Promotions".

### Rename a channel

```js
const manager = application.notificationManager;
manager.createNotificationChannel(new NotificationChannel({ id: 'orders', name: 'Orders', importance: 'high' }));
manager.createNotificationChannel(new NotificationChannel({ id: 'orders', name: 'Order updates', importance: 'low' }));
const channel = manager.getNotificationChannel('orders');
console.log(channel?.name);
```

**Result**: The console prints `Order updates`. The importance is still `'high'`, from the first time the channel was created, unless the "lowered" exception above applies.

## Corresponding Android API

`NotificationManager.createNotificationChannel(NotificationChannel)`. Java's `createNotificationChannels(list)` is written as one call per channel.

## See also

- [`NotificationChannel`](../notification-channel.md)
- [`getNotificationChannel()`](getnotificationchannel.md): read the current settings in the system
- [`deleteNotificationChannel()`](deletenotificationchannel.md)
