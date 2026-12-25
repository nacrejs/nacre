---
type: reference
native: "android.app.NotificationManager#ACTION_NOTIFICATION_CHANNEL_BLOCK_STATE_CHANGED"
---

# `NotificationManager`：`channelblockchange` 事件

**`channelblockchange`** 事件在用户关掉或者打开了本 App 的一个通知渠道时派发。

## 语法

```
application.notificationManager.addEventListener('channelblockchange', (event) => { })
```

## 事件对象

[`ChannelBlockChangeEvent`](../channel-block-change-event.md)：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| [`channelId`](../channel-block-change-event/channelid.md) | 字符串 | 被关掉或者打开的渠道的 `id` |
| [`isBlocked`](../channel-block-change-event/isblocked.md) | 布尔值 | `true`：关掉了；`false`：打开了 |

`target` 是 `application.notificationManager`。`cancelable` 是 `false`。

## 什么时候派发

- 用户在系统设置里，把本 App 的某一个渠道关掉或者打开。
- 在稍后派发，不在用户改的那一刻。
- 只在 App 的进程开着、有这个事件的监听器时派发。进程不在时用户改了，事后不补发。
- 用户关掉的是本 App 的整个通知时，派发的是 [`notificationsenabledchange`](notificationsenabledchange-event.md)。
- `removeEventListener` 之后不再收到。

要在 App 回到前台时知道渠道现在的状态，在页面的 `resume` 里读 [`getNotificationChannel()`](getnotificationchannel.md)：关掉的渠道 [`importance`](../notification-channel/importance.md) 是 `'none'`。

## 示例

```js
const manager = application.notificationManager;
manager.addEventListener('channelblockchange', (e) => {
  console.log(e.channelId, e.isBlocked ? '被关掉了' : '被打开了');
});
```

**效果**：用户在系统设置里关掉了 `orders` 渠道，控制台输出 `orders 被关掉了`。

## 对应的 Android API

系统广播 `NotificationManager.ACTION_NOTIFICATION_CHANNEL_BLOCK_STATE_CHANGED`：`channelId` 是 `EXTRA_NOTIFICATION_CHANNEL_ID`，`isBlocked` 是 `EXTRA_BLOCKED_STATE`。JS 里第一次加这个事件的监听器时，运行时才注册接收这个广播。

## 参见

- [`ChannelBlockChangeEvent`](../channel-block-change-event.md)
- [`getNotificationChannel()`](getnotificationchannel.md)
- [`notificationsenabledchange`](notificationsenabledchange-event.md)
