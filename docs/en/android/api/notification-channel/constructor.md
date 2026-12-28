---
type: reference
native: "android.app.NotificationChannel#NotificationChannel"
---

# `NotificationChannel()` constructor

The **`NotificationChannel()`** constructor creates a [`NotificationChannel`](../notification-channel.md) from an `id`, a name, an importance and other settings.

What it creates is only a value; the system doesn't have this channel yet. It is created in the system only when it is passed to [`createNotificationChannel()`](../notification-manager/createnotificationchannel.md).

## Syntax

```
new NotificationChannel({ id, name, importance })
new NotificationChannel({ id, name, importance, description, showBadge, lightColor, vibrationPattern, sound })
```

### Parameters

A member whose value is `undefined` counts as not given.

**`init.id`**

Required. The channel's `id`, unique within the app, for example `'orders'`. A string; other values are converted with `String()`. It can't be an empty string. See [`id`](id.md).

**`init.name`**

Required. The name the user sees in the system settings, for example `'Orders'`. A string; other values are converted with `String()`. It can't be an empty string. See [`name`](name.md).

**`init.importance`**

Required. The importance: one of `'none'`, `'min'`, `'low'`, `'default'` and `'high'`. For the effect of each value, see [`importance`](importance.md).

**`init.description`**

Optional. The description under the name in the system settings. A string; other values are converted with `String()`. When not given, or given as `null`, it is `null`. See [`description`](description.md).

**`init.showBadge`**

Optional. Whether the app's icon on the home screen may show a dot for this kind of notification. Converted with `Boolean()`; defaults to `true`. See [`showBadge`](showbadge.md).

**`init.lightColor`**

Optional. The notification light's color, a 32-bit ARGB integer such as `Color.RED`. When not given, or given as `null`, it is `null`: no light. See [`lightColor`](lightcolor.md).

**`init.vibrationPattern`**

Optional. The vibration rhythm: a list of milliseconds, wait for so long, vibrate for so long, wait for so long… in turn. Each number is converted with `Number()` and then truncated toward zero, and can't be negative. `[]` uses the system's default vibration. When not given, or given as `null`, it is `null`: no vibration. See [`vibrationPattern`](vibrationpattern.md).

**`init.sound`**

Optional. The address of the alert sound, a string; other values are converted with `String()`, and it can't be an empty string. `null` is silent. When not given, it is the system's notification sound `'content://settings/system/notification_sound'`. See [`sound`](sound.md).

### Return value

A new `NotificationChannel`, frozen. Every property reads back what was written here (after conversion); what wasn't given has the default described above. [`lockscreenVisibility`](lockscreenvisibility.md) reads `null` and [`bypassDnd`](bypassdnd.md) reads `false`.

### Exceptions

**`TypeError`**

- No argument: `Failed to construct 'NotificationChannel': 1 argument required, but only 0 present.`
- The argument isn't an object, for example a string: `Failed to construct 'NotificationChannel': init must be an object, got "orders"`
- `id` not given: `Failed to construct 'NotificationChannel': init.id is required`. The same when `name` isn't given, with `id` replaced by `name`. This is also the error when the argument is `null` or `undefined`.
- `id` is an empty string: `Failed to construct 'NotificationChannel': init.id is empty`. The same for `name`.
- `importance` not given: `Failed to construct 'NotificationChannel': init.importance is required`
- `importance` isn't one of the five names: `Failed to construct 'NotificationChannel': init.importance: invalid value "max"`
- `lightColor` isn't a finite number: `Failed to construct 'NotificationChannel': init.lightColor must be a finite ARGB color integer, got "#GGG"`
- `vibrationPattern` isn't an array: `Failed to construct 'NotificationChannel': init.vibrationPattern must be an array of durations, got 100`
- `vibrationPattern` has an item that can't be converted to a finite number: `Failed to construct 'NotificationChannel': init.vibrationPattern: expected a finite number, got "x"`
- `sound` is an empty string: `Failed to construct 'NotificationChannel': init.sound is empty`

**`RangeError`**

- `vibrationPattern` has a negative number: `Failed to construct 'NotificationChannel': init.vibrationPattern must be between 0 and 9007199254740991, got -1`

## Examples

### Only the required members

```js
const channel = new NotificationChannel({ id: 'orders', name: 'Orders', importance: 'high' });
console.log(channel.description, channel.showBadge, channel.vibrationPattern, channel.bypassDnd);
```

**Result**: The console prints `null true null false`.

### A quiet channel

```js
const channel = new NotificationChannel({
  id: 'sync',
  name: 'Sync',
  importance: 'low',
  sound: null,
  showBadge: false,
});
console.log(channel.sound, channel.showBadge);
```

**Result**: The console prints `null false`.

### Invalid values

```js
try {
  new NotificationChannel({ id: 'orders', name: 'Orders', importance: /** @type {any} */ ('max') });
} catch (err) {
  if (err instanceof Error) console.log(err.name, err.message);
}
```

**Result**: The console prints `TypeError Failed to construct 'NotificationChannel': init.importance: invalid value "max"`.

## Corresponding Android API

`new NotificationChannel(String id, CharSequence name, int importance)`, followed by calls to the setters. Here everything is written in one init object. Java's importance is an integer such as `NotificationManager.IMPORTANCE_HIGH`; here it is a string such as `'high'`. Java's `IMPORTANCE_MAX` is unused and isn't here. Java's `setLockscreenVisibility()` and `setBypassDnd()` have no matching init members: the system and the user set these two settings, see [`lockscreenVisibility`](lockscreenvisibility.md) and [`bypassDnd`](bypassdnd.md).

## See also

- [`NotificationChannel`](../notification-channel.md)
- [`createNotificationChannel()`](../notification-manager/createnotificationchannel.md): creating it in the system
