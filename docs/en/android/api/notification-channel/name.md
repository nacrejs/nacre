---
type: reference
native: "android.app.NotificationChannel#getName"
---

# `NotificationChannel`: `name` property

The **`name`** read-only property is the channel's name: the one the user sees in the system settings, such as "Orders".

## Value

A string, not empty.

- Readable: yes. Reads back the value written in the constructor.
- Writable: no. Assigning to it throws `TypeError`.
- In the system settings, the channels are listed by this name under the app's notification settings, and the user finds the kind to turn off by it.
- It can be changed after the channel is created: call [`createNotificationChannel()`](../notification-manager/createnotificationchannel.md) again with the same `id` and a new `name`. When the user changes the phone's language, use this to switch to the name in that language.

Give a name that says what this kind of notification is, so the user knows what they will stop receiving when they turn it off.

## Examples

```js
const manager = application.notificationManager;
manager.createNotificationChannel(new NotificationChannel({ id: 'orders', name: 'Orders', importance: 'high' }));
manager.createNotificationChannel(new NotificationChannel({ id: 'orders', name: 'Orders and shipping', importance: 'high' }));
console.log(manager.getNotificationChannel('orders')?.name);
```

**Result**: The console prints `Orders and shipping`.

## Corresponding Android API

`NotificationChannel.getName()`, given in Java's constructor. Java's name is a `CharSequence`; here it is a string.

## See also

- [`description`](description.md): the description under the name
- [`createNotificationChannel()`](../notification-manager/createnotificationchannel.md)
