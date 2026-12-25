---
type: reference
native: "android.app.Notification.Builder#setContentIntent"
---

# `Application`: `notificationclick` event

The **`notificationclick`** event is dispatched when the user taps one of this app's notifications, or a button on one. After the tap, the app opens and comes to the foreground.

## Syntax

```
application.addEventListener('notificationclick', (event) => { })
```

## Event object

[`NotificationEvent`](../notification-event.md):

| Field | Type | Meaning |
| --- | --- | --- |
| [`id`](../notification-event/id.md) | number | The notification's `id`: the one passed to [`notify()`](../notification-manager/notify.md) when it was posted |
| [`tag`](../notification-event/tag.md) | string or `null` | The notification's `tag`; `null` when none was given |
| [`action`](../notification-event/action.md) | string | When a button was tapped, the button's `id`; when the notification itself was tapped, the empty string `''` |
| [`data`](../notification-event/data.md) | any | The notification's [`data`](../a-notification/data.md); `null` when none was given |
| [`activity`](../notification-event/activity.md) | [`Activity`](../activity.md) | The activity this tap opened |

`target` is `application`. `cancelable` is `false`.

## When it is dispatched

The user tapped a notification in the notification shade, or tapped a button on a notification (one of its [`actions`](../a-notification/actions.md)).

| The app's situation at the time | What happens |
| --- | --- |
| There is an activity | The tap is handed to the activity that is already there, and no new activity is created. `activity` is that activity |
| The process is there, but there is no activity at all | The system creates a new activity: [`activitycreate`](activitycreate-event.md) is dispatched first, then `notificationclick`, and `activity` is the new activity |
| The process isn't there | The system first starts the process and runs `main.js`, then creates a new activity and dispatches `notificationclick` as in the previous row |

The first row has been verified on a Pixel 6 (Android 17): tapping the notification itself and tapping a button on it both delivered this event, with the `id`, `tag`, `action` and `data` given when the notification was posted.

- It is dispatched once for each tap.
- It is dispatched a little later, not at the moment the user taps. A listener registered in the callback of `activitycreate` also receives the tap that the new activity came with.
- **If there is no listener on `application` when the tap arrives, the tap is lost**, and the event isn't replayed. So register the listener at the top level of `main.js`, or at the latest in the callback of `activitycreate`.
- When the system rebuilds an activity (for example, coming back from recent tasks after the process was ended), it doesn't count as a new tap, and the event isn't dispatched.
- Listening for `notificationclick` on an activity doesn't raise an error, but it is a custom event there and is never dispatched. Listen only on `application`.

Whether the notification is still there after the tap:

- The notification itself: when [`autoCancel`](../a-notification/autocancel.md) is `false` (the default), it is still there, verified on a Pixel 6 (Android 17); when it is `true`, it disappears.
- A button: to remove the notification after a tap, call [`cancel()`](../notification-manager/cancel.md) in the listener, as in the example below.

## Examples

```js
const manager = application.notificationManager;

application.addEventListener('notificationclick', (e) => {
  if (e.action === 'archive') {
    console.log('Archive', e.id);
    manager.cancel(e.id, { tag: e.tag });
    return;
  }
  console.log('Open', e.id, e.tag, JSON.stringify(e.data));
});
```

**Effect**

- The user taps a notification whose `id` is `1`, `tag` is `'order'` and `data` is `{ order: 'A-1024' }`: the app comes to the foreground, and the console prints `Open 1 order {"order":"A-1024"}`.
- The user taps the button whose `id` is `'archive'` on that notification: the console prints `Archive 1`, and the notification disappears from the notification shade.

In tests you don't need a real tap: you can dispatch a [`NotificationEvent`](../notification-event.md) yourself; see [`NotificationEvent()`](../notification-event/constructor.md).

## Corresponding Android API

| Java | JS |
| --- | --- |
| `builder.setContentIntent(PendingIntent.getActivity(…))` | Set up by the runtime; nothing to write. A tap dispatches `notificationclick` with `action` set to `''` |
| `builder.addAction(icon, title, pendingIntent)` | `actions: [{ id, title }]`. A tap dispatches `notificationclick` with `action` set to that `id` |
| Reading the extras of `getIntent()` when the activity has been created | `notificationclick`, dispatched after `activitycreate` |
| Reading the extras in `onNewIntent(intent)` | `notificationclick` |

## See also

- [`NotificationEvent`](../notification-event.md)
- [`notificationclose`](notificationclose-event.md): the user swiped a notification away
- [`NotificationManager`](../notification-manager.md)
- [Posting notifications](../../guides/notifications.md)
