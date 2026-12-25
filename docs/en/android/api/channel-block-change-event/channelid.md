---
type: reference
native: "android.app.NotificationManager#EXTRA_NOTIFICATION_CHANNEL_ID"
---

# `ChannelBlockChangeEvent`: `channelId` property

The **`channelId`** read-only property is the `id` of the notification channel the user turned off or on: the [`id`](../notification-channel/id.md) of the [`NotificationChannel`](../notification-channel.md) when the channel was created.

## Value

A string.

- Read-only. Assigning to it throws `TypeError`.
- Dispatched by the runtime: the `id` of one of this app's channels.
- For one you created with [`new ChannelBlockChangeEvent()`](constructor.md), it is the value given to the constructor.

## Examples

```js
const manager = application.notificationManager;
manager.addEventListener('channelblockchange', (e) => {
  const channel = manager.getNotificationChannel(e.channelId);
  console.log(channel?.name, e.isBlocked ? 'turned off' : 'turned on');
});
```

**Effect**: The user turns off the "Orders" channel in the system settings, and the console prints `Orders turned off`.

## Corresponding Android API

The extra `NotificationManager.EXTRA_NOTIFICATION_CHANNEL_ID` in the broadcast `Intent`.

## See also

- [`isBlocked`](isblocked.md)
- [`getNotificationChannel()`](../notification-manager/getnotificationchannel.md)
