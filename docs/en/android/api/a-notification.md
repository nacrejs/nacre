---
type: reference
native: android.app.Notification
status: partial
---

# `ANotification`

**`ANotification`** represents the content of one notification: its title, text, icons, buttons, how it looks when expanded, how much of it shows on the lock screen, which channel it goes to, and what data comes back when it is tapped.

It is Android's `Notification`. The Web already has an interface named `Notification`, so in JS the name has an `A` in front; see [Native classes](native-classes.md#class-and-member-names). There is no global named `Notification`.

`ANotification` is a value: it can't be changed once created. The object, and the arrays and objects inside it, are frozen, and every property reads back what was written in the constructor. Create one with [`new ANotification()`](a-notification/constructor.md) and post it with [`notify()`](notification-manager/notify.md). The same `ANotification` can be posted several times, each time with a different `id`. To change a notification that is already showing, create a new `ANotification` and `notify()` again with the same `id` and `tag`.

When the user taps the notification or one of its buttons, the app opens and [`notificationclick`](application/notificationclick-event.md) is dispatched on `application`; when the user swipes it away, [`notificationclose`](application/notificationclose-event.md) is dispatched. Both events carry the notification's [`data`](a-notification/data.md).

**Inheritance**: none.

For how to post notifications and respond to taps, see the guide [Posting notifications](../guides/notifications.md).

## Constructor

[`new ANotification()`](a-notification/constructor.md): creates a notification from an options object. Only `channelId` is required.

## Instance properties

All are read-only; assigning to them throws `TypeError`.

Where it goes:

| Property | Description |
| --- | --- |
| [`channelId`](a-notification/channelid.md) <small>read-only</small> | The channel it goes to |

What it shows:

| Property | Description |
| --- | --- |
| [`contentTitle`](a-notification/contenttitle.md) <small>read-only</small> | The title |
| [`contentText`](a-notification/contenttext.md) <small>read-only</small> | The text |
| [`subText`](a-notification/subtext.md) <small>read-only</small> | A short piece of text beside the app's name |
| [`smallIcon`](a-notification/smallicon.md) <small>read-only</small> | The small icon in the status bar |
| [`largeIcon`](a-notification/largeicon.md) <small>read-only</small> | The large picture on the right of the notification |
| [`style`](a-notification/style.md) <small>read-only</small> | How it looks when expanded: long text, a big picture, a few lines |
| [`progress`](a-notification/progress.md) <small>read-only</small> | A progress bar |
| [`color`](a-notification/color.md) <small>read-only</small> | The accent color |
| [`when`](a-notification/when.md) <small>read-only</small> | When the thing the notification is about happened |
| [`showWhen`](a-notification/showwhen.md) <small>read-only</small> | Whether the notification shows `when` |
| [`number`](a-notification/number.md) <small>read-only</small> | How many things this notification stands for |

Behavior:

| Property | Description |
| --- | --- |
| [`autoCancel`](a-notification/autocancel.md) <small>read-only</small> | Disappears by itself after being tapped |
| [`ongoing`](a-notification/ongoing.md) <small>read-only</small> | The user can't swipe it away |
| [`onlyAlertOnce`](a-notification/onlyalertonce.md) <small>read-only</small> | Doesn't alert again when replacing one |
| [`timeoutAfter`](a-notification/timeoutafter.md) <small>read-only</small> | How long until it disappears by itself |
| [`category`](a-notification/category.md) <small>read-only</small> | The category: message, alarm, email… |

Lock screen:

| Property | Description |
| --- | --- |
| [`visibility`](a-notification/visibility.md) <small>read-only</small> | How much shows on the lock screen |
| [`publicVersion`](a-notification/publicversion.md) <small>read-only</small> | Another version shown on the lock screen |

Buttons and data:

| Property | Description |
| --- | --- |
| [`actions`](a-notification/actions.md) <small>read-only</small> | The buttons on the notification, at most 3 |
| [`data`](a-notification/data.md) <small>read-only</small> | The data that comes back when the notification is tapped or swiped away |

## Examples

### A notification with a button

Starting from a blank app. From Android 13 the app needs the notification permission first; see the guide [Posting notifications](../guides/notifications.md).

```js
const manager = application.notificationManager;
manager.createNotificationChannel(new NotificationChannel({ id: 'orders', name: 'Orders', importance: 'high' }));

const notification = new ANotification({
  channelId: 'orders',
  contentTitle: 'Order shipped',
  contentText: 'Order A-1024 has been handed to the courier',
  autoCancel: true,
  actions: [{ id: 'track', title: 'Track package' }],
  data: { order: 'A-1024' },
});
manager.notify(1024, notification, { tag: 'order' });

application.addEventListener('notificationclick', (e) => {
  console.log(e.action === 'track' ? 'Track package' : 'Open order', JSON.stringify(e.data));
});
```

**Effect**

- "Order shipped" appears in the notification shade, with a "Track package" button below it.
- Tapping the notification itself: the app opens, the console prints `Open order {"order":"A-1024"}`, and the notification disappears.
- Tapping "Track package": the app opens, and the console prints `Track package {"order":"A-1024"}`.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `new Notification.Builder(context, channelId)` | `new ANotification({ channelId, … })` |
| `builder.setContentTitle(t)`, `setContentText(t)`, `setSubText(t)` | `contentTitle`, `contentText`, `subText` |
| `builder.setSmallIcon(Icon.createWithBitmap(b))`, `setLargeIcon(b)` | `smallIcon: b`, `largeIcon: b` |
| `builder.setAutoCancel(b)`, `setOngoing(b)`, `setOnlyAlertOnce(b)` | `autoCancel`, `ongoing`, `onlyAlertOnce` |
| `builder.setWhen(ms)`, `setShowWhen(b)` | `when`, `showWhen` |
| `builder.setCategory(c)`, `setColor(argb)`, `setNumber(n)` | `category`, `color: '#rrggbb'`, `number` |
| `builder.setVisibility(v)`, `setPublicVersion(n)` | `visibility: 'private'`, `publicVersion` |
| `builder.setTimeoutAfter(ms)` | `timeoutAfter` |
| `builder.setProgress(max, progress, indeterminate)` | `progress: { max, progress, indeterminate }` |
| `builder.setStyle(new Notification.BigTextStyle()…)` | `style: { type: 'bigText', … }` |
| `builder.addAction(icon, title, pendingIntent)` | `actions: [{ id, title }]` |
| `builder.setContentIntent(…)`, `setDeleteIntent(…)` | Set by the runtime; tapping and swiping away dispatch `notificationclick` and `notificationclose` |
| `builder.addExtras(bundle)` | `data` |
| `builder.build()` | Not needed: `new ANotification()` is already built |

Java's `Notification` is set up step by step with a `Builder`; here everything is written at once in an options object at construction.

## See also

- [`NotificationManager`](notification-manager.md): post and cancel notifications
- [`NotificationChannel`](notification-channel.md): the channel a notification goes to
- [`NotificationEvent`](notification-event.md): the event object for tapping and swiping away a notification
- [Posting notifications](../guides/notifications.md)
