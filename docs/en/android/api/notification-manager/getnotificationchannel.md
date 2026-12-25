---
type: reference
native: "android.app.NotificationManager#getNotificationChannel"
---

# `NotificationManager`: `getNotificationChannel()` method

The **`getNotificationChannel()`** method reads, by `id`, the current settings in the system of one of this app's notification channels, including the user's changes.

## Syntax

```
getNotificationChannel(id)
```

### Parameters

**`id`**

The channel's `id`, a string. Other values are converted to a string with `String()`.

### Return value

A [`NotificationChannel`](../notification-channel.md), or `null`.

- `null` when there is no channel with this `id`: it was never created, or it has been deleted.
- Each property is the current value in the system, not the value written when the channel was created. What the user changed in the system settings (for example, turning off the sound, or turning off the whole channel) reads as changed.
- [`lightColor`](../notification-channel/lightcolor.md) reads the color the system stored, written as lowercase `'#rrggbb'`, or `'#rrggbbaa'` with transparency; it isn't necessarily the same string written when the channel was created: written as `'#F00'`, it reads as `'#ff0000'`.
- [`vibrationPattern`](../notification-channel/vibrationpattern.md) reads `[]` for the system's default vibration, and `null` for no vibration.
- Each call returns a new object. When the channel's settings change, an object you already have isn't updated; call it again.

### Exceptions

**`TypeError`**

- No argument: `Failed to execute 'getNotificationChannel' on 'NotificationManager': 1 argument required, but only 0 present.`

## Examples

### Check whether the user turned off a channel

```js
const manager = application.notificationManager;
const channel = manager.getNotificationChannel('orders');
if (channel === null) {
  console.log('Not created yet');
} else if (channel.importance === 'none') {
  console.log('The user turned off "' + channel.name + '"');
} else {
  console.log('"' + channel.name + '" is on, importance ' + channel.importance);
}
```

**Result**: When the `orders` channel has been created and the user hasn't touched it, it prints, for example, `"Orders" is on, importance high`. When the user has turned the channel off in the system settings, it prints `The user turned off "Orders"`.

## Corresponding Android API

`NotificationManager.getNotificationChannel(String)`. Java returns the system's `NotificationChannel` object; here it returns a frozen `NotificationChannel` value holding the settings at the moment of the call.

## See also

- [`NotificationChannel`](../notification-channel.md)
- [`notificationChannels`](notificationchannels.md): all channels
- [`channelblockchange`](channelblockchange-event.md): the user turned a channel off or on
