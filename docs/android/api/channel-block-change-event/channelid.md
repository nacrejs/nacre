---
type: reference
native: "android.app.NotificationManager#EXTRA_NOTIFICATION_CHANNEL_ID"
---

# `ChannelBlockChangeEvent`：`channelId` 属性

**`channelId`** 只读属性是被用户关掉或者打开的那个通知渠道的 `id`：建渠道时 [`NotificationChannel`](../notification-channel.md) 的 [`id`](../notification-channel/id.md)。

## 值

字符串。

- 只读。给它赋值抛 `TypeError`。
- 运行时派发的：本 App 的一个渠道的 `id`。
- 自己用 [`new ChannelBlockChangeEvent()`](constructor.md) 建的，是构造时给的值。

## 示例

```js
const manager = application.notificationManager;
manager.addEventListener('channelblockchange', (e) => {
  const channel = manager.getNotificationChannel(e.channelId);
  console.log(channel?.name, e.isBlocked ? '关掉了' : '打开了');
});
```

**效果**：用户在系统设置里关掉「订单」渠道，控制台输出 `订单 关掉了`。

## 对应的 Android API

广播 `Intent` 里的 extra `NotificationManager.EXTRA_NOTIFICATION_CHANNEL_ID`。

## 参见

- [`isBlocked`](isblocked.md)
- [`getNotificationChannel()`](../notification-manager/getnotificationchannel.md)
