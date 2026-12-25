---
type: reference
native: "android.app.NotificationChannel#getImportance"
---

# `NotificationChannel`: `importance` property

The **`importance`** read-only property is the channel's importance: how intrusive this kind of notification is, whether it makes a sound and whether it pops up at the top of the screen.

## Value

One of these five strings:

| Value | Effect |
| --- | --- |
| `'high'` | Makes a sound and pops up at the top of the screen for a moment (a heads-up notification), and also shows in the notification shade and the status bar |
| `'default'` | Makes a sound and shows in the notification shade and the status bar, without popping up |
| `'low'` | No sound; shows in the notification shade |
| `'min'` | No sound; shows only in the notification shade, further down, with no icon in the status bar |
| `'none'` | Not shown. When the user turns a channel off in the system settings, it becomes this value |

- Readable: yes. Reads back the value written in the constructor.
- Writable: no. Assigning to it throws `TypeError`.
- What [`getNotificationChannel()`](../notification-manager/getnotificationchannel.md) reads is the system's current value: the user can raise it, lower it or turn it off in the system settings, and what is read is the value after that.
- Once the channel is created, the app can't change it by creating the channel again with the same `id`, with one exception: when the new value is lower and the user hasn't changed this channel's settings, the system lowers it.

Choose by how much the notification matters to the user: what the user is waiting for (order status, chat messages) uses `'high'` or `'default'`; what can be read or skipped (promotions) uses `'low'`.

### Invalid values

Writing anything other than these five names in the constructor throws `TypeError`:

```
TypeError: Failed to construct 'NotificationChannel': init.importance has no value "max"; expected one of: none / min / low / default / high
```

## Examples

```js
const manager = application.notificationManager;
manager.createNotificationChannel(new NotificationChannel({ id: 'chat', name: 'Chat messages', importance: 'high' }));
const channel = manager.getNotificationChannel('chat');
console.log(channel?.importance === 'none' ? 'The user turned chat messages off' : 'Chat messages are on');
```

**Result**: When the user hasn't touched it, the console prints `Chat messages are on`.

## Corresponding Android API

`NotificationChannel.getImportance()`, given in Java's constructor. Java's integer constants and the strings here:

| Java | JS |
| --- | --- |
| `NotificationManager.IMPORTANCE_HIGH` | `'high'` |
| `NotificationManager.IMPORTANCE_DEFAULT` | `'default'` |
| `NotificationManager.IMPORTANCE_LOW` | `'low'` |
| `NotificationManager.IMPORTANCE_MIN` | `'min'` |
| `NotificationManager.IMPORTANCE_NONE` | `'none'` |

`IMPORTANCE_MAX` is unused in Java and isn't here.

## See also

- [`NotificationChannel()`](constructor.md)
- [`getNotificationChannel()`](../notification-manager/getnotificationchannel.md)
- [`channelblockchange`](../notification-manager/channelblockchange-event.md): the user turned a channel off or on
