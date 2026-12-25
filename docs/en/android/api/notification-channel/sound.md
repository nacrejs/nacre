---
type: reference
native: "android.app.NotificationChannel#getSound"
---

# `NotificationChannel`: `sound` property

The **`sound`** read-only property is the alert sound played when this kind of notification arrives: the address of a sound. `null` is silent.

## Value

A string, or `null`.

- Readable: yes. Reads back the value written in the constructor.
- Writable: no. Assigning to it throws `TypeError`.
- Defaults to `'content://settings/system/notification_sound'`: the notification sound the user chose in the system settings.
- `null`: silent.
- Any other string: the address of a sound, starting with `content://`.
- Whether it makes a sound also depends on [`importance`](importance.md): `'low'` and `'min'` channels make no sound.
- The user can replace this channel's sound in the system settings; what [`getNotificationChannel()`](../notification-manager/getnotificationchannel.md) reads is the sound after that.

### Invalid values

Writing an empty string in the constructor throws `TypeError`:

```
TypeError: Failed to construct 'NotificationChannel': init.sound is empty
```

## Examples

```js
const quiet = new NotificationChannel({ id: 'sync', name: 'Sync', importance: 'default', sound: null });
const normal = new NotificationChannel({ id: 'orders', name: 'Orders', importance: 'default' });
console.log(quiet.sound, normal.sound);
```

**Result**: The console prints `null content://settings/system/notification_sound`.

## Corresponding Android API

`NotificationChannel.getSound()` and `setSound(Uri, AudioAttributes)`. Java's `Uri` is the address string here; `setSound(null, null)` is `sound: null`. When not given, it is `Settings.System.DEFAULT_NOTIFICATION_URI`, the same as a channel newly created in Java.

## See also

- [`vibrationPattern`](vibrationpattern.md): vibration
- [`importance`](importance.md)
