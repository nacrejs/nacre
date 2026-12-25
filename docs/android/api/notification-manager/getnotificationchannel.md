---
type: reference
native: "android.app.NotificationManager#getNotificationChannel"
---

# `NotificationManager`：`getNotificationChannel()` 方法

**`getNotificationChannel()`** 方法按 `id` 读本 App 的一个通知渠道在系统里现在的设置，包括用户改过的。

## 语法

```
getNotificationChannel(id)
```

### 参数

**`id`**

渠道的 `id`，字符串。别的值照 `String()` 转成字符串。

### 返回值

一个 [`NotificationChannel`](../notification-channel.md)，或者 `null`。

- 没有这个 `id` 的渠道时是 `null`：没建过，或者已经删了。
- 各个属性是系统里现在的值，不是建的时候写的值。用户在系统设置里改过的（比如关掉了声音、关掉了整个渠道），读到的是改过之后的。
- [`lightColor`](../notification-channel/lightcolor.md) 读到的是系统保存的颜色，写成小写的 `'#rrggbb'`，带透明度时是 `'#rrggbbaa'`，不一定和建的时候写的字符串一样：建的时候写 `'#F00'`，读到 `'#ff0000'`。
- [`vibrationPattern`](../notification-channel/vibrationpattern.md) 读到 `[]` 表示用系统默认的振动方式，读到 `null` 表示不振动。
- 每次调用得到一个新的对象。渠道的设置变了不会改到已经拿到的对象上，要再调一次。

### 异常

**`TypeError`**

- 没传参数：`Failed to execute 'getNotificationChannel' on 'NotificationManager': 1 argument required, but only 0 present.`

## 示例

### 看用户有没有关掉一个渠道

```js
const manager = application.notificationManager;
const channel = manager.getNotificationChannel('orders');
if (channel === null) {
  console.log('还没建');
} else if (channel.importance === 'none') {
  console.log('用户关掉了「' + channel.name + '」');
} else {
  console.log('「' + channel.name + '」开着，重要程度 ' + channel.importance);
}
```

**结果**：建过 `orders` 渠道、用户没动过时，输出比如 `「订单」开着，重要程度 high`。用户在系统设置里关掉了这个渠道时，输出 `用户关掉了「订单」`。

## 对应的 Android API

`NotificationManager.getNotificationChannel(String)`。Java 返回系统的 `NotificationChannel` 对象；这里返回一个冻结的 `NotificationChannel` 值，是调用这一刻的设置。

## 参见

- [`NotificationChannel`](../notification-channel.md)
- [`notificationChannels`](notificationchannels.md)：全部渠道
- [`channelblockchange`](channelblockchange-event.md)：用户关掉或者打开了一个渠道
