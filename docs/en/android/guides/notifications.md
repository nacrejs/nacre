# Posting notifications

This guide covers how an app posts notifications: creating notification channels, asking the user's permission from Android 13, posting a notification, updating it and canceling it, and what the app does next when the user taps a notification, taps a button on it, or swipes it away. It uses [`NotificationManager`](../api/notification-manager.md), [`NotificationChannel`](../api/notification-channel.md), [`ANotification`](../api/a-notification.md), and the [`notificationclick`](../api/application/notificationclick-event.md) and [`notificationclose`](../api/application/notificationclose-event.md) events on `application`.

A few terms:

- **Notification shade**: the list the user pulls down from the top of the screen; a notification shows here. At the same time its small icon appears in the **status bar** at the top of the screen.
- **Notification channel**: one kind of the app's notifications, such as "Orders", "Chat messages" or "Promotions". The channel decides whether that kind of notification makes a sound and whether it pops up at the top of the screen. In the system settings the user turns notifications on and off per channel. Every notification is posted to a channel.
- Android's notification class is called `ANotification` in JS: the web already has an interface called `Notification`.

## Recommended approach

- **Create all channels at the top level of `main.js`.** Creating them again at every launch is fine: the ones that already exist only get their name and description updated.
- **Split channels by the kinds the user would want to turn off separately**, and choose the importance by how urgent the notification is for the user. Once a channel has been created its settings belong to the user, and the app can't change them.
- **Ask for permission when the user is about to need notifications, not at launch.** For example, ask after the user places an order and taps "Notify me when it ships"; then they know why.
- **Choose the `id` and `tag` from the content.** Use the same `id` and `tag` for notifications about the same order, and replace it with the new content when its status changes, so notifications don't pile up in the notification shade.
- **Put an ID in `data`, not the whole content.** When the notification is opened, fetch the latest content by that ID: a notification may be tapped long after it was posted.
- **Register the `notificationclick` listener at the top level of `main.js`.** If there is no listener when a tap arrives, that tap is lost.

## A first notification

First declare the notification permission in the project's `nacre.config.json`. From Android 13, posting notifications requires the user to grant this permission, and [`notify()`](../api/notification-manager/notify.md) throws `TypeError` when it isn't declared:

```json
{
  "permissions": ["android.permission.POST_NOTIFICATIONS"]
}
```

After changing `permissions`, generate the project again and install it on the phone again; see [Configuring the app](project-config.md#declaring-permissions).

Then `main.js`. At launch it creates the channel and registers `notificationclick`; when the user taps the button, it asks for permission if the app doesn't have the notification permission, then posts a notification:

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
  button.text = 'Notify me when it ships';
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
    manager.notify(1024, new ANotification({
      channelId: 'orders',
      contentTitle: 'Order shipped',
      contentText: 'Order A-1024 has been handed to the courier',
      autoCancel: true,
      data: { order: 'A-1024' },
    }), { tag: 'order' });
  });
  activity.contentView = button;
});
```

**Effect**

- The screen shows "Notify me when it ships".
- From Android 13, the first time it is tapped, the system shows a dialog asking whether to allow this app to send notifications. If the user allows it, "Order shipped" appears in the notification shade with the text "Order A-1024 has been handed to the courier"; if not, the console prints `The user did not allow notifications`.
- Pull down the notification shade and tap this notification: the app comes back to the foreground, the console prints `Tapped notification 1024 {"order":"A-1024"}`, and the notification disappears.

The sections below reuse `POST`, `manager` and the `orders` channel from here, and some also use an activity, `activity`. To try a section on its own, first write the lines below, then continue with that section's code:

```js
const POST = 'android.permission.POST_NOTIFICATIONS';
const manager = application.notificationManager;
manager.createNotificationChannel(new NotificationChannel({ id: 'orders', name: 'Orders', importance: 'high' }));
const activity = application.activities[0];
if (activity === undefined) throw new Error('No activity yet');
```

## Planning channels

A channel is one kind of notification. In the system settings the user sees the channel's name, and turning off a channel stops all notifications of that kind from showing. So split them by the kinds the user would want to turn off separately:

```js
manager.createNotificationChannel(new NotificationChannel({
  id: 'chat',
  name: 'Chat messages',
  description: 'Messages from friends and groups',
  importance: 'high',
}));
manager.createNotificationChannel(new NotificationChannel({
  id: 'promotions',
  name: 'Promotions and offers',
  importance: 'low',
  showBadge: false,
}));
console.log(manager.notificationChannels.length);
```

**Effect**: The console prints how many channels the app has now, including the `orders` channel created above. In the system settings, these channels are listed under this app's notification settings.

The importance ([`importance`](../api/notification-channel/importance.md)) decides how intrusive that kind of notification is:

| Value | Effect |
| --- | --- |
| `'high'` | Makes a sound, and pops up at the top of the screen for a moment |
| `'default'` | Makes a sound, doesn't pop up |
| `'low'` | No sound |
| `'min'` | No sound, no icon in the status bar, and listed lower in the notification shade |

Once a channel has been created, its importance, sound, vibration and other settings belong to the user. Creating it again with the same `id` can only change its name and description. To change a channel's sound, the only way is to create a new channel with a new `id` and delete the old one; creating it again with the old `id` makes the system restore the settings it had before it was deleted:

```js
manager.createNotificationChannel(new NotificationChannel({
  id: 'chat-v2',
  name: 'Chat messages',
  importance: 'high',
  sound: null,
}));
manager.deleteNotificationChannel('chat');
```

**Effect**: In the system settings, "Chat messages" becomes the new channel, which makes no sound. From then on, post chat notifications with `channelId: 'chat-v2'`.

## Asking the user's permission from Android 13

From Android 13, posting notifications requires the user to grant the runtime permission `android.permission.POST_NOTIFICATIONS`. As with other runtime permissions, declare it in `nacre.config.json` first (see [A first notification](#a-first-notification)), and ask for it with [`requestPermissions()`](../api/activity/requestpermissions.md) when it is needed; see [Requesting runtime permissions](permissions.md).

- Before the user grants it, [`areNotificationsEnabled`](../api/notification-manager/arenotificationsenabled.md) is `false`. Then `notify()` doesn't throw, but the notification isn't shown. So read it before posting, and if it is `false`, ask for permission first.
- Android 11 and 12 don't have this permission, and `areNotificationsEnabled` is `true` by default.
- The user can turn off this app's notifications in the system settings at any time. Read it again when the activity comes back to the foreground:

```js
activity.addEventListener('resume', () => {
  console.log('Notifications', manager.areNotificationsEnabled ? 'on' : 'off');
});
```

**Effect**: When the user turns off this app's notifications in the system settings and comes back to the app, the console prints `Notifications off`.

Write "check, and ask if not granted" as a function, and call it before posting a notification:

```js
async function canNotify() {
  if (manager.areNotificationsEnabled) return true;
  const result = await activity.requestPermissions([POST]);
  return result[POST] === 'granted';
}

if (await canNotify()) {
  manager.notify(1, new ANotification({ channelId: 'orders', contentTitle: 'Hello' }));
}
```

**Effect**: With the notification permission, it posts right away; without it, the system dialog appears, and it posts only if the user allows it. After the user has denied it twice, the system no longer shows the dialog, and `canNotify()` gets `false` right away; see [Requesting runtime permissions](permissions.md#after-the-user-says-no).

## Updating a notification

Call `notify()` again with the same `id` and `tag`, and the new content replaces the notification in the notification shade. For a notification that is updated over and over, set [`onlyAlertOnce`](../api/a-notification/onlyalertonce.md); otherwise every update alerts the user again:

```js
let done = 0;
const timer = setInterval(() => {
  done += 25;
  const finished = done >= 100;
  manager.notify(7, new ANotification({
    channelId: 'orders',
    contentTitle: finished ? 'Upload complete' : 'Uploading',
    progress: finished ? null : { max: 100, progress: done },
    onlyAlertOnce: true,
    ongoing: !finished,
  }), { tag: 'upload' });
  if (finished) clearInterval(timer);
}, 1000);
```

**Effect**: There is only one notification in the notification shade; its progress bar moves forward one step every second, and after 4 seconds it becomes "Upload complete" with no progress bar, and the user can swipe it away. It alerts only the first time it is posted.

## When the user taps a notification

When the user taps a notification, the app opens and comes back to the foreground, and `notificationclick` is dispatched on `application`. The event object ([`NotificationEvent`](../api/notification-event.md)) has the notification's `id`, `tag` and `data`, and the activity that was opened, `activity`:

```js
/** @type {WeakMap<Activity, TextView>} */
const titles = new WeakMap();

application.addEventListener('activitycreate', (e) => {
  const title = new TextView();
  title.text = 'Home';
  title.textSize = 24;
  title.paddingTop = 80;
  title.paddingStart = 24;
  e.activity.contentView = title;
  titles.set(e.activity, title);
});

application.addEventListener('notificationclick', (e) => {
  if (e.activity === null) return;
  const title = titles.get(e.activity);
  const data = /** @type {{ order?: string } | null} */ (e.data);
  if (title === undefined || data === null || data.order === undefined) return;
  title.text = 'Order ' + data.order;
});
```

**Effect**: When the user taps a notification whose `data` is `{ order: 'A-1024' }`, the activity shows "Order A-1024".

When the tap arrives:

| State of the app at the time | What happens |
| --- | --- |
| It has an activity | The tap goes to the existing activity; no new activity is created |
| The process is running, with no activity | The system creates a new activity: `activitycreate` is dispatched first, then `notificationclick` |
| The process isn't running | The system first starts the process and runs `main.js`, then creates an activity and dispatches `notificationclick` as in the row above |

Build the UI synchronously in `activitycreate`, and only navigate in `notificationclick`: a new activity's `activitycreate` always comes before `notificationclick`, so the same code works whether the app was open or not when the notification was tapped.

Register the listener at the top level of `main.js`, or at the latest in the `activitycreate` callback. If there is no listener on `application` when a tap arrives, that tap is lost, and the event isn't dispatched later.

## Adding buttons

A notification has at most 3 buttons ([`actions`](../api/a-notification/actions.md)). Tapping a button also opens the app and dispatches `notificationclick`, and the event's [`action`](../api/notification-event/action.md) is that button's `id`; when the notification itself is tapped, `action` is an empty string:

```js
manager.notify(2048, new ANotification({
  channelId: 'orders',
  contentTitle: 'Confirm delivery of your order',
  actions: [{ id: 'confirm', title: 'Confirm delivery' }],
  data: { order: 'A-2048' },
}), { tag: 'order' });

application.addEventListener('notificationclick', (e) => {
  if (e.action !== 'confirm') return;
  console.log('Confirmed delivery', JSON.stringify(e.data));
  manager.cancel(e.id, { tag: e.tag });
});
```

**Effect**: The notification has a "Confirm delivery" button. When the user taps it, the app opens, the console prints `Confirmed delivery {"order":"A-2048"}`, and the notification is canceled. In case the notification doesn't disappear by itself after a button is tapped, `cancel()` removes it.

## When the user swipes a notification away

When the user swipes a notification away, `notificationclose` is dispatched on `application`. Its event object is the same class as for `notificationclick`; `action` is an empty string and `activity` is `null`:

```js
application.addEventListener('notificationclose', (e) => {
  console.log('Swiped away', e.id, e.tag);
});
```

**Effect**: When the user swipes away the notification with `id` `1024` and `tag` `'order'` in the notification shade, the console prints `Swiped away 1024 order`.

- It is dispatched only while the app's process is running and `application` has this listener. Notifications swiped away while the process isn't running aren't delivered afterward. So it can't be relied on to record which notifications the user swiped away.
- It isn't dispatched for notifications the app itself canceled with `cancel()`.

## Canceling notifications

```js
manager.cancel(1024, { tag: 'order' });
manager.cancelAll();
```

**Effect**: The first line removes the notification with `id` `1024` and `tag` `'order'`; the second line removes all of this app's notifications. Neither dispatches `notificationclose`.

The system removes notifications a little later: right after `cancel()`, the notification may still be in [`activeNotifications`](../api/notification-manager/activenotifications.md), and reading again after a moment it is gone. `activeNotifications` lists this app's notifications showing now:

```js
for (const n of manager.activeNotifications) {
  console.log(n.id, n.tag, n.channelId, new Date(n.postTime).toISOString());
}
```

**Effect**: One line for each notification still showing: its `id`, `tag`, channel, and when it was posted.

## When the user turns off notifications in the system settings

When the user turns off this app's notifications as a whole, [`notificationsenabledchange`](../api/notification-manager/notificationsenabledchange-event.md) is dispatched on `notificationManager`; when they turn off only one channel, [`channelblockchange`](../api/notification-manager/channelblockchange-event.md) is dispatched:

```js
manager.addEventListener('notificationsenabledchange', () => {
  console.log('Notifications', manager.areNotificationsEnabled ? 'turned on' : 'turned off');
});
manager.addEventListener('channelblockchange', (e) => {
  console.log(e.channelId, e.isBlocked ? 'turned off' : 'turned on');
});
```

**Effect**: When the user turns off the `orders` channel in the system settings, the console prints `orders turned off`.

These two events are also dispatched only while the app's process is running. When the user changes the settings, the app is most likely in the background; when the user comes back, read `areNotificationsEnabled` and [`getNotificationChannel()`](../api/notification-manager/getnotificationchannel.md) once in the activity's `resume`, and nothing is missed.

## Simulating a tap in tests

Construct a [`NotificationEvent`](../api/notification-event.md) yourself and dispatch it on `application`. `id` is required:

```js
application.dispatchEvent(new NotificationEvent('notificationclick', {
  id: 1024,
  tag: 'order',
  data: { order: 'A-1024' },
  activity,
}));
```

**Effect**: The `notificationclick` listener is called once on the spot; `e.id` is `1024`, and `e.activity` is this activity. Nothing happens on the system side.

## See also

- [`NotificationManager`](../api/notification-manager.md): creating channels, posting and canceling notifications
- [`NotificationChannel`](../api/notification-channel.md): notification channels
- [`ANotification`](../api/a-notification.md): the content of a notification
- [`notificationclick`](../api/application/notificationclick-event.md), [`notificationclose`](../api/application/notificationclose-event.md), [`NotificationEvent`](../api/notification-event.md)
- [Requesting runtime permissions](permissions.md): details of `requestPermissions()`
- [Configuring the app](project-config.md#declaring-permissions): declaring permissions in `nacre.config.json`
- [Remote push notifications (FCM)](push.md): getting an FCM token and receiving remote messages with `@nacrejs/android-push`
