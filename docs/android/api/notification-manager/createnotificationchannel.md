---
type: reference
native: "android.app.NotificationManager#createNotificationChannel"
---

# `NotificationManager`：`createNotificationChannel()` 方法

**`createNotificationChannel()`** 方法按一个 [`NotificationChannel`](../notification-channel.md) 在系统里建一个通知渠道。同一个 `id` 的渠道已经有了时，只改它的名字和说明。

## 语法

```
createNotificationChannel(channel)
```

### 参数

**`channel`**

一个 [`NotificationChannel`](../notification-channel.md)，用 [`new NotificationChannel()`](../notification-channel/constructor.md) 建。

### 返回值

无（`undefined`）。

- 返回时渠道已经建好，紧接着 [`getNotificationChannel()`](getnotificationchannel.md) 就能读到，也在 [`notificationChannels`](notificationchannels.md) 里。
- 建渠道不需要通知权限：Android 13 起，用户还没同意通知权限时也能建。
- 同一个 `id` 的渠道已经有了：系统把它的名字和说明换成 `channel` 的，别的设置不变。渠道建好之后，重要程度、声音、振动这些设置归用户管，App 改不了。在 Pixel 6（Android 17）上验证过改名字。
- 例外：新的 [`importance`](../notification-channel/importance.md) 比现在的低、用户又没改过这个渠道的设置时，系统把重要程度降下来。
- 被 [`deleteNotificationChannel()`](deletenotificationchannel.md) 删掉的渠道用同一个 `id` 再建，系统把它恢复成删之前的设置，不用 `channel` 里的。
- 系统不一定照 `channel` 里写的每个值保存：要知道系统实际保存的设置，建好之后用 [`getNotificationChannel()`](getnotificationchannel.md) 读。

所以每次启动都建一遍 App 的全部渠道没有问题：已经有了的只更新名字和说明。

### 异常

**`TypeError`**

- 没传参数：`Failed to execute 'createNotificationChannel' on 'NotificationManager': 1 argument required, but only 0 present.`
- `channel` 不是 `NotificationChannel`，比如一个长得像渠道的普通对象：`Failed to execute 'createNotificationChannel' on 'NotificationManager': expected a NotificationChannel, got Object`

## 示例

### 启动时建好渠道

```js
const manager = application.notificationManager;
manager.createNotificationChannel(new NotificationChannel({ id: 'orders', name: '订单', importance: 'high' }));
manager.createNotificationChannel(new NotificationChannel({ id: 'promotions', name: '活动', importance: 'low' }));
console.log(manager.notificationChannels.map((c) => c.id).join(', '));
```

**结果**：控制台输出 `orders, promotions`，App 之前还建过别的渠道的，也一起列出来。在系统设置里本 App 的通知设置下，出现「订单」和「活动」两个渠道。

### 改渠道的名字

```js
const manager = application.notificationManager;
manager.createNotificationChannel(new NotificationChannel({ id: 'orders', name: '订单', importance: 'high' }));
manager.createNotificationChannel(new NotificationChannel({ id: 'orders', name: '订单通知', importance: 'low' }));
const channel = manager.getNotificationChannel('orders');
console.log(channel?.name);
```

**结果**：控制台输出 `订单通知`。重要程度还是第一次建时的 `'high'`，除非碰上上面说的「降下来」的例外。

## 对应的 Android API

`NotificationManager.createNotificationChannel(NotificationChannel)`。Java 的 `createNotificationChannels(list)` 写成对每个渠道调一次。

## 参见

- [`NotificationChannel`](../notification-channel.md)
- [`getNotificationChannel()`](getnotificationchannel.md)：读系统里现在的设置
- [`deleteNotificationChannel()`](deletenotificationchannel.md)
