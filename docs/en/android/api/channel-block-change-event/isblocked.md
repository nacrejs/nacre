---
type: reference
native: "android.app.NotificationManager#EXTRA_BLOCKED_STATE"
---

# `ChannelBlockChangeEvent`: `isBlocked` property

The **`isBlocked`** read-only property tells whether the channel is now off or on.

## Value

A boolean.

- Read-only. Assigning to it throws `TypeError`.
- `true`: the user turned this channel off, and its notifications are no longer shown.
- `false`: the user turned this channel on.
- For one you created with [`new ChannelBlockChangeEvent()`](constructor.md), it is the value given to the constructor; `false` if omitted.

## Examples

```js
application.notificationManager.addEventListener('channelblockchange', (e) => {
  if (e.isBlocked) console.log('The user no longer wants notifications from "' + e.channelId + '"');
});
```

**Effect**: The user turns off the `orders` channel in the system settings, and the console prints `The user no longer wants notifications from "orders"`.

## Corresponding Android API

The extra `NotificationManager.EXTRA_BLOCKED_STATE` in the broadcast `Intent`.

## See also

- [`channelId`](channelid.md)
- [`NotificationChannel.importance`](../notification-channel/importance.md): a channel that is turned off is `'none'`
