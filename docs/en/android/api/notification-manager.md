---
type: reference
native: android.app.NotificationManager
status: partial
---

# `NotificationManager`

**`NotificationManager`** represents this app's notifications in the system: it creates notification channels, posts notifications, cancels them, and lists the ones showing now. There is one for the whole app, available from [`application.notificationManager`](application/notificationmanager.md).

A notification is how an app tells the user something while it is in the background, or even when it isn't open. A notification shows in the notification shade: the list the user pulls down from the top of the screen; at the same time its small icon appears in the status bar at the top of the screen. Tapping a notification opens the app; swiping it away removes it.

Every notification belongs to a **notification channel** ([`NotificationChannel`](notification-channel.md)): one kind of the app's notifications, such as "Orders" or "Chat messages". The channel decides how intrusive that kind of notification is: whether it makes a sound, and whether it pops up at the top of the screen. In the system settings the user turns notifications on and off, and changes sounds, per channel. Before posting a notification, create the channel it goes to.

The content of a notification is an [`ANotification`](a-notification.md), posted with [`notify()`](notification-manager/notify.md). When the user taps a notification or a button on it, [`notificationclick`](application/notificationclick-event.md) is dispatched on `application`; when the user swipes it away, [`notificationclose`](application/notificationclose-event.md) is dispatched.

From Android 13, posting notifications requires the user to grant the runtime permission `android.permission.POST_NOTIFICATIONS`: declare it in `nacre.config.json` and ask for it with [`activity.requestPermissions()`](activity/requestpermissions.md).

**Inheritance**: `EventTarget` → `NotificationManager`

For creating channels, asking for the permission, posting notifications and responding to taps, see the guide [Posting notifications](../guides/notifications.md).

## Constructor

It can't be created with `new`. `new NotificationManager()` throws `TypeError`. Use [`application.notificationManager`](application/notificationmanager.md); every read returns the same object.

## Instance properties

| Property | Description |
| --- | --- |
| [`areNotificationsEnabled`](notification-manager/arenotificationsenabled.md) <small>read-only</small> | Whether the user lets this app show notifications |
| [`notificationChannels`](notification-manager/notificationchannels.md) <small>read-only</small> | All the channels the app has created, with their current settings in the system |
| [`activeNotifications`](notification-manager/activenotifications.md) <small>read-only</small> | The app's notifications showing now |

## Instance methods

Channels:

| Method | Description |
| --- | --- |
| [`createNotificationChannel()`](notification-manager/createnotificationchannel.md) | Creates a channel; when it already exists, changes its name and description |
| [`getNotificationChannel()`](notification-manager/getnotificationchannel.md) | Reads a channel's current settings in the system by `id` |
| [`deleteNotificationChannel()`](notification-manager/deletenotificationchannel.md) | Deletes a channel |

Notifications:

| Method | Description |
| --- | --- |
| [`notify()`](notification-manager/notify.md) | Posts a notification, or replaces the one with the same `id` and `tag` |
| [`cancel()`](notification-manager/cancel.md) | Cancels one notification |
| [`cancelAll()`](notification-manager/cancelall.md) | Cancels all of the app's notifications |

## Events

| Event | Dispatched when |
| --- | --- |
| [`notificationsenabledchange`](notification-manager/notificationsenabledchange-event.md) | The user turned this app's notifications off or on in the system settings |
| [`channelblockchange`](notification-manager/channelblockchange-event.md) | The user turned a channel off or on in the system settings |
| [`notificationclick`](application/notificationclick-event.md) (on `application`) | The user tapped a notification or a button on it |
| [`notificationclose`](application/notificationclose-event.md) (on `application`) | The user swiped a notification away |

## Notification IDs and tags

Each notification is identified by an `id` (a 32-bit integer) and an optional `tag` (a string). Notifications with the same `id` and the same `tag` are the same notification: calling [`notify()`](notification-manager/notify.md) again replaces it, and [`cancel()`](notification-manager/cancel.md) uses them to find the one to cancel. Notifications with the same `id` but different `tag`s are two different notifications.

The app chooses the `id` and `tag` itself; the system doesn't assign them. When a notification is tapped or swiped away, the event object carries these two values.

## Examples

### Post a notification and log to the console when it is tapped

Starting from a blank app. First declare the notification permission in the project's `nacre.config.json`, then generate the project again and install it on the phone:

```json
{
  "permissions": ["android.permission.POST_NOTIFICATIONS"]
}
```

`main.js`:

```js
const POST = 'android.permission.POST_NOTIFICATIONS';
const manager = application.notificationManager;
manager.createNotificationChannel(new NotificationChannel({ id: 'orders', name: 'Orders', importance: 'high' }));

application.addEventListener('notificationclick', (e) => {
  console.log('Tapped notification', e.id, JSON.stringify(e.data));
});

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const button = new TextView();
  button.text = 'Post notification';
  button.textSize = 24;
  button.paddingTop = 80;
  button.paddingStart = 24;
  button.addEventListener('click', async () => {
    if (!manager.areNotificationsEnabled) {
      const result = await activity.requestPermissions([POST]);
      if (result[POST] !== 'granted') {
        console.log('The user did not allow notifications');
        return;
      }
    }
    manager.notify(1, new ANotification({
      channelId: 'orders',
      contentTitle: 'Order shipped',
      contentText: 'Order A-1024 has been shipped',
      data: { order: 'A-1024' },
    }));
  });
  activity.contentView = button;
});
```

**Effect**

- The screen shows "Post notification".
- From Android 13, the first time "Post notification" is tapped, the system shows a dialog asking whether to allow this app to send notifications. If the user allows it, "Order shipped" appears in the notification shade; if not, the console prints `The user did not allow notifications`.
- Pull down the notification shade and tap this notification: the console prints `Tapped notification 1 {"order":"A-1024"}`.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `context.getSystemService(NotificationManager.class)` | `application.notificationManager` |
| `nm.areNotificationsEnabled()` | `nm.areNotificationsEnabled` |
| `nm.createNotificationChannel(channel)` | `nm.createNotificationChannel(channel)` |
| `nm.getNotificationChannel(id)` | `nm.getNotificationChannel(id)` |
| `nm.getNotificationChannels()` | `nm.notificationChannels` |
| `nm.deleteNotificationChannel(id)` | `nm.deleteNotificationChannel(id)` |
| `nm.notify(id, notification)` | `nm.notify(id, notification)` |
| `nm.notify(tag, id, notification)` | `nm.notify(id, notification, { tag })` |
| `nm.cancel(id)`, `nm.cancel(tag, id)` | `nm.cancel(id)`, `nm.cancel(id, { tag })` |
| `nm.cancelAll()` | `nm.cancelAll()` |
| `nm.getActiveNotifications()` | `nm.activeNotifications` |
| Receiving the `ACTION_APP_BLOCK_STATE_CHANGED` broadcast | `nm.addEventListener('notificationsenabledchange', …)` |
| Receiving the `ACTION_NOTIFICATION_CHANNEL_BLOCK_STATE_CHANGED` broadcast | `nm.addEventListener('channelblockchange', …)` |
| `builder.setContentIntent(…)`, `builder.addAction(…)` | `notificationclick` on `application` |
| `builder.setDeleteIntent(…)` | `notificationclose` on `application` |

## See also

- [Posting notifications](../guides/notifications.md)
- [`NotificationChannel`](notification-channel.md): notification channels
- [`ANotification`](a-notification.md): the content of a notification
- [`NotificationEvent`](notification-event.md): the event object for tapping and swiping away notifications
- [Requesting runtime permissions](../guides/permissions.md): the notification permission from Android 13
