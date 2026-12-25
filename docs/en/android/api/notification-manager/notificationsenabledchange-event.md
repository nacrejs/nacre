---
type: reference
native: "android.app.NotificationManager#ACTION_APP_BLOCK_STATE_CHANGED"
---

# `NotificationManager`: `notificationsenabledchange` event

The **`notificationsenabledchange`** event is dispatched when the user turns this app's notifications off or on, that is, when [`areNotificationsEnabled`](arenotificationsenabled.md) changes.

## Syntax

```
application.notificationManager.addEventListener('notificationsenabledchange', (event) => { })
```

## Event object

[`Event`](../event.md). `target` is `application.notificationManager`; it can't be canceled and carries no other data. Read the new value from `areNotificationsEnabled`.

## When it is dispatched

- The user turns this app's notifications off or on as a whole in the system settings.
- It is dispatched a little later, not at the moment the user makes the change.
- It is dispatched only while the app's process is running and has a listener for this event. Changes the user makes while the process isn't running aren't delivered afterward.
- When the user turns off or on only one channel, this event isn't dispatched; [`channelblockchange`](channelblockchange-event.md) is.
- After `removeEventListener`, it is no longer received.

When the user changes the settings, the app is most likely in the background, and the activity dispatches `resume` when the user comes back. Reading `areNotificationsEnabled` again in `resume` too means no change is missed.

## Examples

```js
const manager = application.notificationManager;
manager.addEventListener('notificationsenabledchange', () => {
  console.log('Notifications', manager.areNotificationsEnabled ? 'turned on' : 'turned off');
});
```

**Effect**: When the user turns off this app's notifications in the system settings, the console prints `Notifications turned off`.

## Corresponding Android API

The system broadcast `NotificationManager.ACTION_APP_BLOCK_STATE_CHANGED`. The runtime registers to receive this broadcast only when the first listener for this event is added in JS.

## See also

- [`areNotificationsEnabled`](arenotificationsenabled.md)
- [`channelblockchange`](channelblockchange-event.md): a channel was turned off or on
