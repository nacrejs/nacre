---
type: reference
native: android.app.NotificationChannel
status: partial
---

# `NotificationChannel`

**`NotificationChannel`** represents a notification channel: one kind of the app's notifications, such as "Orders", "Chat messages" or "Promotions". A channel sets how intrusive this kind of notification is (whether it makes a sound, whether it pops up at the top of the screen), and which sound and vibration it uses. In the system settings the user sees the channel's name, and can turn notifications on and off and change the sound per channel.

Every notification is posted to a channel: the [`channelId`](a-notification/channelid.md) of an [`ANotification`](a-notification.md) is the channel's `id`. The channel has to be created first with [`createNotificationChannel()`](notification-manager/createnotificationchannel.md); while the channel doesn't exist, [`notify()`](notification-manager/notify.md) throws `NotFoundError`.

`NotificationChannel` is a value: it can't be changed once created, the object is frozen, and every property reads back what was written in the constructor. [`lockscreenVisibility`](notification-channel/lockscreenvisibility.md) and [`bypassDnd`](notification-channel/bypassdnd.md) are the exceptions: the system and the user set them, the app can't, and a channel built with `new` reads `null` and `false`. Once the channel has been created in the system, its settings belong to the user: when the app creates it again with the same `id`, only the name and description change. To find out the settings the system has now, read them with [`getNotificationChannel()`](notification-manager/getnotificationchannel.md), which also gives a `NotificationChannel`.

**Inheritance**: No parent class.

For how to plan channels and choose an importance, see the guide [Posting notifications](../guides/notifications.md).

## Constructor

[`new NotificationChannel()`](notification-channel/constructor.md): creates a channel value from an `id`, a name, an importance and other settings.

## Instance properties

All are read-only; assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`id`](notification-channel/id.md) <small>read-only</small> | The channel's `id`, unique within the app |
| [`name`](notification-channel/name.md) <small>read-only</small> | The name the user sees in the system settings |
| [`importance`](notification-channel/importance.md) <small>read-only</small> | The importance: how intrusive this kind of notification is |
| [`description`](notification-channel/description.md) <small>read-only</small> | The description under the name in the system settings |
| [`showBadge`](notification-channel/showbadge.md) <small>read-only</small> | Whether the app's icon on the home screen may show a dot for this kind of notification |
| [`lightColor`](notification-channel/lightcolor.md) <small>read-only</small> | The notification light's color; `null` is no light |
| [`vibrationPattern`](notification-channel/vibrationpattern.md) <small>read-only</small> | The vibration rhythm; `null` is no vibration |
| [`lockscreenVisibility`](notification-channel/lockscreenvisibility.md) <small>read-only</small> | How much shows on the lock screen, set by the system and the user |
| [`bypassDnd`](notification-channel/bypassdnd.md) <small>read-only</small> | Whether it can still alert in Do Not Disturb, set by the system and the user |
| [`sound`](notification-channel/sound.md) <small>read-only</small> | The address of the alert sound; `null` is silent |

## Examples

### Create two channels

Starting from a blank app, create an "Orders" channel that pops up and a "Promotions" channel that makes no sound.

```js
const manager = application.notificationManager;

const orders = new NotificationChannel({
  id: 'orders',
  name: 'Orders',
  description: 'Orders placed, shipped and refunded',
  importance: 'high',
});
const promotions = new NotificationChannel({
  id: 'promotions',
  name: 'Promotions',
  importance: 'low',
  showBadge: false,
});
manager.createNotificationChannel(orders);
manager.createNotificationChannel(promotions);

console.log(orders.importance, orders.sound);
console.log(manager.getNotificationChannel('promotions')?.importance);
```

**Effect**

- The console prints `high content://settings/system/notification_sound`: without `sound`, the system's notification sound is used.
- Then it prints `low`.
- The two channels "Orders" and "Promotions" appear under the app's notification settings in the system settings.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `new NotificationChannel(id, name, importance)` | `new NotificationChannel({ id, name, importance })` |
| `channel.setDescription(text)` | `description: text` |
| `channel.setShowBadge(b)` | `showBadge: b` |
| `channel.enableLights(true)` plus `setLightColor(color)` | `lightColor: Color.RED` (32-bit ARGB integer) |
| `channel.enableLights(false)` | `lightColor: null` (the default) |
| `channel.enableVibration(true)` plus `setVibrationPattern(pattern)` | `vibrationPattern: [...]` |
| `channel.enableVibration(true)` without a pattern | `vibrationPattern: []` |
| `channel.enableVibration(false)` | `vibrationPattern: null` (the default) |
| `channel.setLockscreenVisibility(v)` | Nothing corresponds: only the system can change it, see [`lockscreenVisibility`](notification-channel/lockscreenvisibility.md) |
| `channel.setBypassDnd(b)` | Nothing corresponds, see [`bypassDnd`](notification-channel/bypassdnd.md) |
| `channel.setSound(uri, attributes)` | `sound: '…'` |
| `channel.setSound(null, null)` | `sound: null` |
| `channel.getId()`, `getName()`, `getImportance()`… | `channel.id`, `channel.name`, `channel.importance`… |

Java's `NotificationChannel` can still be changed with setters after it is created; here it is a frozen value, written in full in the constructor.

## See also

- [`NotificationManager`](notification-manager.md): creating, reading and deleting channels
- [`ANotification`](a-notification.md): the notifications posted to a channel
- [Posting notifications](../guides/notifications.md)
