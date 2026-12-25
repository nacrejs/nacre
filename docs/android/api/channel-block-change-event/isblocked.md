---
type: reference
native: "android.app.NotificationManager#EXTRA_BLOCKED_STATE"
---

# `ChannelBlockChangeEvent`：`isBlocked` 属性

**`isBlocked`** 只读属性表示渠道现在是关着还是开着。

## 值

布尔值。

- 只读。给它赋值抛 `TypeError`。
- `true`：用户关掉了这个渠道，它的通知不再显示。
- `false`：用户打开了这个渠道。
- 自己用 [`new ChannelBlockChangeEvent()`](constructor.md) 建的，是构造时给的值，不给是 `false`。

## 示例

```js
application.notificationManager.addEventListener('channelblockchange', (e) => {
  if (e.isBlocked) console.log('「' + e.channelId + '」的通知用户不想收了');
});
```

**效果**：用户在系统设置里关掉 `orders` 渠道，控制台输出 `「orders」的通知用户不想收了`。

## 对应的 Android API

广播 `Intent` 里的 extra `NotificationManager.EXTRA_BLOCKED_STATE`。

## 参见

- [`channelId`](channelid.md)
- [`NotificationChannel.importance`](../notification-channel/importance.md)：关掉的渠道是 `'none'`
