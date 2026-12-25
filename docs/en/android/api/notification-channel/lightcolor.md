---
type: reference
native: "android.app.NotificationChannel#getLightColor"
---

# `NotificationChannel`: `lightColor` property

The **`lightColor`** read-only property is the notification light's color: on phones with a notification light, the light blinks in this color when this kind of notification arrives. `null` is no light.

## Value

A [color](../colors.md) string, or `null`.

- Readable: yes. Reads back the string written in the constructor, unchanged: writing `'#F00'` reads back `'#F00'`.
- Writable: no. Assigning to it throws `TypeError`.
- Defaults to `null`: no light.
- What [`getNotificationChannel()`](../notification-manager/getnotificationchannel.md) reads is the color the system saved, written as a lowercase `'#rrggbb'`, or `'#rrggbbaa'` with transparency: when the channel was created with `'#F00'`, it reads `'#ff0000'`.
- Many phones have no notification light, and then setting it has no visible effect.

### Invalid values

Writing anything other than a valid color in the constructor throws `TypeError`:

```
TypeError: Failed to construct 'NotificationChannel': init.lightColor: "#GGG" is not a valid color
```

## Examples

```js
const channel = new NotificationChannel({ id: 'chat', name: 'Chat messages', importance: 'high', lightColor: '#00ff00' });
console.log(channel.lightColor);
```

**Result**: The console prints `#00ff00`.

## Corresponding Android API

`NotificationChannel.enableLights(boolean)` and `setLightColor(int)` combined into this one value: `null` is `enableLights(false)`, and a color is `enableLights(true)` plus `setLightColor()`. Reading is `shouldShowLights()` and `getLightColor()`. Java's color is an ARGB integer; here it is a string in CSS notation; see [Colors](../colors.md).

## See also

- [Colors](../colors.md): which colors you can write
