---
type: reference
native: "android.app.NotificationManager#ACTION_NOTIFICATION_CHANNEL_BLOCK_STATE_CHANGED"
status: partial
---

# `ChannelBlockChangeEvent`

**`ChannelBlockChangeEvent`** is the event object of the [`channelblockchange`](notification-manager/channelblockchange-event.md) event on [`NotificationManager`](notification-manager.md): the user turned one of this app's notification channels off or on in the system settings. It carries which channel it was ([`channelId`](channel-block-change-event/channelid.md)) and whether it is now off or on ([`isBlocked`](channel-block-change-event/isblocked.md)).

**Inheritance**: [`Event`](event.md) → `ChannelBlockChangeEvent`

## Constructor

[`ChannelBlockChangeEvent()`](channel-block-change-event/constructor.md)

Creates a `ChannelBlockChangeEvent`; `channelId` is required. The runtime creates it itself when it dispatches `channelblockchange`; app code can use it to build an event object and dispatch it with [`dispatchEvent()`](event-target/dispatchevent.md) to try out listeners.

## Instance properties

It also inherits the properties of [`Event`](event.md); the most used are `type` and `target`. The properties in the table below are all read-only, and assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`channelId`](channel-block-change-event/channelid.md) <small>read-only</small> | The `id` of the channel that was turned off or on |
| [`isBlocked`](channel-block-change-event/isblocked.md) <small>read-only</small> | `true`: turned off; `false`: turned on |

These properties are on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't get them, so read them one by one. See [Events with fields](event.md#events-with-fields).

## Events that use this class

| Object | Event |
| --- | --- |
| [`NotificationManager`](notification-manager.md) | [`channelblockchange`](notification-manager/channelblockchange-event.md) |

The `channelblockchange` dispatched by the runtime can't be canceled: `cancelable` is `false` and `preventDefault()` has no effect. `target` is `application.notificationManager`.

## Examples

```js
application.notificationManager.addEventListener('channelblockchange', (e) => {
  console.log(e instanceof ChannelBlockChangeEvent, e.channelId, e.isBlocked);
});
```

**Effect**: The user turns off the `orders` channel in the system settings, and the console prints `true orders true`.

## Corresponding Android API

The `Intent` of the system broadcast `NotificationManager.ACTION_NOTIFICATION_CHANNEL_BLOCK_STATE_CHANGED`: `channelId` is the extra `EXTRA_NOTIFICATION_CHANNEL_ID`, and `isBlocked` is the extra `EXTRA_BLOCKED_STATE`.

## See also

- [`channelblockchange`](notification-manager/channelblockchange-event.md)
- [`NotificationChannel`](notification-channel.md)
