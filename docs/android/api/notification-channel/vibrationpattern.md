---
type: reference
native: "android.app.NotificationChannel#getVibrationPattern"
---

# `NotificationChannel`：`vibrationPattern` 属性

**`vibrationPattern`** 只读属性是这一类通知到了时手机怎么振动：一组毫秒数，先停多久、再振多久、再停多久……轮流。`null` 是不振动。

## 值

一个冻结的数组，每项是一个毫秒数（不小于 0 的整数）；或者 `null`。

- 可读：是。读回构造时写的值：每个数照 `Number()` 转换、向零取整之后的。同一个渠道每次读到同一个数组。
- 可写：否。给它赋值抛 `TypeError`；数组是冻结的，不能改。
- 默认 `null`：不振动。
- `[]`：振动，用系统默认的振动方式。
- 不空的数组：第一个数是振动前先停多久，第二个是振多久，第三个是再停多久，依次轮流。`[0, 100, 50, 100]` 是马上振 100 毫秒，停 50 毫秒，再振 100 毫秒。
- [`getNotificationChannel()`](../notification-manager/getnotificationchannel.md) 读到的是系统里现在的设置：用户关掉了这个渠道的振动时读到 `null`。

### 写错时

构造时写错，抛异常：

- 不是数组：`TypeError: Failed to construct 'NotificationChannel': init.vibrationPattern must be an array of durations, got 100`
- 有一项转不成有限的数：`TypeError: Failed to construct 'NotificationChannel': init.vibrationPattern: expected a finite number, got "x"`
- 有一项是负数：`RangeError: Failed to construct 'NotificationChannel': init.vibrationPattern must be between 0 and 9007199254740991, got -1`

## 示例

### 振两下

```js
const channel = new NotificationChannel({
  id: 'chat',
  name: '聊天消息',
  importance: 'high',
  vibrationPattern: [0, 100, 50, 100],
});
console.log(JSON.stringify(channel.vibrationPattern), Object.isFrozen(channel.vibrationPattern));
```

**结果**：控制台输出 `[0,100,50,100] true`。

### 用系统默认的振动

```js
const channel = new NotificationChannel({ id: 'orders', name: '订单', importance: 'high', vibrationPattern: [] });
console.log(channel.vibrationPattern?.length);
```

**结果**：控制台输出 `0`。

## 对应的 Android API

`NotificationChannel.enableVibration(boolean)` 和 `setVibrationPattern(long[])` 合成这一个值：`null` 是 `enableVibration(false)`；`[]` 是 `enableVibration(true)`、不设节奏；不空的数组是 `enableVibration(true)` 加 `setVibrationPattern()`。读是 `shouldVibrate()` 和 `getVibrationPattern()`。

## 参见

- [`sound`](sound.md)：提示音
- [`NotificationChannel()`](constructor.md)
