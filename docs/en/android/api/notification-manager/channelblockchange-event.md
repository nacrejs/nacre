---
type: reference
native: "android.app.NotificationManager#ACTION_NOTIFICATION_CHANNEL_BLOCK_STATE_CHANGED"
---

# `NotificationManager`: `channelblockchange` event

The **`channelblockchange`** event is dispatched when the user turns one of this app's notification channels off or on.

## Syntax

```
application.notificationManager.addEventListener('channelblockchange', (event) => { })
```

## Event object

[`ChannelBlockChangeEvent`](../channel-block-change-event.md):

| Field | Type | Meaning |
| --- | --- | --- |
| [`channelId`](../channel-block-change-event/channelid.md) | string | The `id` of the channel that was turned off or on |
| [`isBlocked`](../channel-block-change-event/isblocked.md) | boolean | `true`: turned off; `false`: turned on |

`target` is `application.notificationManager`. `cancelable` is `false`.

## When it is dispatched

- The user turns one of this app's channels off or on in the system settings.
- It is dispatched a little later, not at the moment the user makes the change.
- It is dispatched only while the app's process is running and has a listener for this event. Changes the user makes while the process isn't running aren't delivered afterward.
- When the user turns off this app's notifications as a whole, [`notificationsenabledchange`](notificationsenabledchange-event.md) is dispatched instead.
- After `removeEventListener`, it is no longer received.

To know a channel's current state when the app comes back to the foreground, read [`getNotificationChannel()`](getnotificationchannel.md) in the activity's `resume`: a channel that is off has [`importance`](../notification-channel/importance.md) `'none'`.

## Examples

```js
const manager = application.notificationManager;
manager.addEventListener('channelblockchange', (e) => {
  console.log(e.channelId, e.isBlocked ? 'turned off' : 'turned on');
});
```

**Effect**: When the user turns off the `orders` channel in the system settings, the console prints `orders turned off`.

## Corresponding Android API

The system broadcast `NotificationManager.ACTION_NOTIFICATION_CHANNEL_BLOCK_STATE_CHANGED`: `channelId` is `EXTRA_NOTIFICATION_CHANNEL_ID`, and `isBlocked` is `EXTRA_BLOCKED_STATE`. The runtime registers to receive this broadcast only when the first listener for this event is added in JS.

## See also

- [`ChannelBlockChangeEvent`](../channel-block-change-event.md)
- [`getNotificationChannel()`](getnotificationchannel.md)
- [`notificationsenabledchange`](notificationsenabledchange-event.md)
