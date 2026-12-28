---
type: reference
native: "android.app.NotificationChannel#getLightColor"
---

# `NotificationChannel`: `lightColor` property

The **`lightColor`** read-only property is the notification light's color: on phones with a notification light, the light blinks in this color when this kind of notification arrives. `null` is no light.

## Value

A 32-bit ARGB color integer (such as `Color.GREEN`), or `null`.

- Readable: yes. Reads back the 32-bit integer written in the constructor.
- Writable: no. Assigning to it throws `TypeError`.
- Defaults to `null`: no light.
- [`getNotificationChannel()`](../notification-manager/getnotificationchannel.md) reads back the color integer saved by the system (or `null`).
- Many phones have no notification light, and then setting it has no visible effect.

### Invalid values

Writing anything other than a finite number in the constructor throws `TypeError`:

```
TypeError: Failed to construct 'NotificationChannel': init.lightColor must be a finite ARGB color integer, got "#GGG"
```

## Examples

```js
const channel = new NotificationChannel({ id: 'chat', name: 'Chat messages', importance: 'high', lightColor: Color.GREEN });
console.log(channel.lightColor === Color.GREEN);
```

**Result**: The console prints `true`.

## Corresponding Android API

`NotificationChannel.enableLights(boolean)` and `setLightColor(int)` combined into this one value: `null` is `enableLights(false)`, and an integer is `enableLights(true)` plus `setLightColor()`. Reading is `shouldShowLights()` and `getLightColor()`.

## See also

- [`Color`](../color.md): predefined color integer constants
