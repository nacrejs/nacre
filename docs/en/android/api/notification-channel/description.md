---
type: reference
native: "android.app.NotificationChannel#getDescription"
---

# `NotificationChannel`: `description` property

The **`description`** read-only property is the channel's description: it shows under the channel's name in the system settings and tells the user what this kind of notification includes.

## Value

A string, or `null`.

- Readable: yes. Reads back the value written in the constructor.
- Writable: no. Assigning to it throws `TypeError`.
- Defaults to `null`: no description.
- It can be changed after the channel is created: call [`createNotificationChannel()`](../notification-manager/createnotificationchannel.md) again with the same `id` and a new `description`.

## Examples

```js
const channel = new NotificationChannel({
  id: 'orders',
  name: 'Orders',
  description: 'Progress of orders placed, shipped and refunded',
  importance: 'high',
});
console.log(channel.description);
```

**Result**: The console prints `Progress of orders placed, shipped and refunded`.

## Corresponding Android API

`NotificationChannel.getDescription()` and `setDescription(String)`.

## See also

- [`name`](name.md)
