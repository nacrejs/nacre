---
type: reference
native: "android.app.NotificationChannel#getVibrationPattern"
---

# `NotificationChannel`: `vibrationPattern` property

The **`vibrationPattern`** read-only property is how the phone vibrates when this kind of notification arrives: a list of milliseconds, wait for so long, vibrate for so long, wait for so long… in turn. `null` is no vibration.

## Value

A frozen array whose items are milliseconds (integers not less than 0); or `null`.

- Readable: yes. Reads back the value written in the constructor: each number after converting with `Number()` and truncating toward zero. Every read on the same channel gives the same array.
- Writable: no. Assigning to it throws `TypeError`; the array is frozen and can't be changed.
- Defaults to `null`: no vibration.
- `[]`: vibrates, using the system's default vibration.
- A non-empty array: the first number is how long to wait before vibrating, the second how long to vibrate, the third how long to wait again, and so on in turn. `[0, 100, 50, 100]` vibrates right away for 100 milliseconds, pauses 50 milliseconds, then vibrates 100 milliseconds again.
- What [`getNotificationChannel()`](../notification-manager/getnotificationchannel.md) reads is the system's current setting: when the user turned off this channel's vibration, it reads `null`.

### Invalid values

Writing it wrong in the constructor throws:

- Not an array: `TypeError: Failed to construct 'NotificationChannel': init.vibrationPattern must be an array of durations, got 100`
- An item can't be converted to a finite number: `TypeError: Failed to construct 'NotificationChannel': init.vibrationPattern: expected a finite number, got "x"`
- An item is negative: `RangeError: Failed to construct 'NotificationChannel': init.vibrationPattern must be between 0 and 9007199254740991, got -1`

## Examples

### Vibrate twice

```js
const channel = new NotificationChannel({
  id: 'chat',
  name: 'Chat messages',
  importance: 'high',
  vibrationPattern: [0, 100, 50, 100],
});
console.log(JSON.stringify(channel.vibrationPattern), Object.isFrozen(channel.vibrationPattern));
```

**Result**: The console prints `[0,100,50,100] true`.

### Use the system's default vibration

```js
const channel = new NotificationChannel({ id: 'orders', name: 'Orders', importance: 'high', vibrationPattern: [] });
console.log(channel.vibrationPattern?.length);
```

**Result**: The console prints `0`.

## Corresponding Android API

`NotificationChannel.enableVibration(boolean)` and `setVibrationPattern(long[])` combined into this one value: `null` is `enableVibration(false)`; `[]` is `enableVibration(true)` without a pattern; a non-empty array is `enableVibration(true)` plus `setVibrationPattern()`. Reading is `shouldVibrate()` and `getVibrationPattern()`.

## See also

- [`sound`](sound.md): the alert sound
- [`NotificationChannel()`](constructor.md)
