---
type: reference
native: "android.app.Notification.Builder#setDeleteIntent"
---

# `Application`: `notificationclose` event

The **`notificationclose`** event is dispatched when the user swipes away one of this app's notifications. It is dispatched only while the app's process is running.

## Syntax

```
application.addEventListener('notificationclose', (event) => { })
```

## Event object

[`NotificationEvent`](../notification-event.md):

| Field | Type | Meaning |
| --- | --- | --- |
| [`id`](../notification-event/id.md) | number | The notification's `id` |
| [`tag`](../notification-event/tag.md) | string or `null` | The notification's `tag`; `null` when none was given |
| [`action`](../notification-event/action.md) | string | Always the empty string `''` |
| [`data`](../notification-event/data.md) | any | The notification's [`data`](../a-notification/data.md); `null` when none was given |
| [`activity`](../notification-event/activity.md) | `null` | Always `null`: swiping a notification away doesn't open an activity |

`target` is `application`. `cancelable` is `false`.

## When it is dispatched

- The user swipes a notification away in the notification shade. Verified on a Pixel 6 (Android 17).
- The user taps "Clear all" in the notification shade: it is dispatched once for each notification cleared.
- Notifications the app cancels itself with [`cancel()`](../notification-manager/cancel.md) or [`cancelAll()`](../notification-manager/cancelall.md) don't dispatch it. Verified on a Pixel 6 (Android 17).
- When the user taps a notification whose [`autoCancel`](../a-notification/autocancel.md) is `true` and it disappears as a result, this event isn't dispatched: that is a [`notificationclick`](notificationclick-event.md).
- It is dispatched a little later, not at the moment the user swipes.

**It is dispatched only while the app's process is running and there is a listener for this event on `application`.** Notifications swiped away while the process isn't there, or while there is no listener, are not reported afterward. So it suits updating UI that is still open, but it can't be used to reliably record which notifications the user swiped away.

## Examples

```js
application.addEventListener('notificationclose', (e) => {
  console.log('Swiped away', e.id, JSON.stringify(e.data));
});

const manager = application.notificationManager;
manager.createNotificationChannel(new NotificationChannel({ id: 'news', name: 'News', importance: 'default' }));
manager.notify(3, new ANotification({ channelId: 'news', contentTitle: 'Swipe me away', data: 'bye' }));
```

**Effect**: "Swipe me away" appears in the notification shade. From Android 13, the app needs the notification permission first; see [`notify()`](../notification-manager/notify.md). When the user swipes it away, the console prints `Swiped away 3 "bye"`.

## Corresponding Android API

`Notification.Builder.setDeleteIntent(PendingIntent)`. The runtime sets up the delete intent itself, so the app doesn't write it; when the user swipes the notification away, the system sends it to the runtime, and the runtime dispatches `notificationclose`.

## See also

- [`NotificationEvent`](../notification-event.md)
- [`notificationclick`](notificationclick-event.md): the user tapped a notification
- [`activeNotifications`](../notification-manager/activenotifications.md): which notifications are still showing
- [Posting notifications](../../guides/notifications.md)
