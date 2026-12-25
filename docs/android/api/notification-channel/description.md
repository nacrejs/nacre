---
type: reference
native: "android.app.NotificationChannel#getDescription"
---

# `NotificationChannel`：`description` 属性

**`description`** 只读属性是渠道的说明：系统设置里显示在渠道名字下面，告诉用户这一类通知包括什么。

## 值

字符串，或者 `null`。

- 可读：是。读回构造时写的值。
- 可写：否。给它赋值抛 `TypeError`。
- 默认 `null`：没有说明。
- 渠道建好之后也能改：用同一个 `id`、新的 `description` 再 [`createNotificationChannel()`](../notification-manager/createnotificationchannel.md) 一次。

## 示例

```js
const channel = new NotificationChannel({
  id: 'orders',
  name: '订单',
  description: '下单、发货、退款的进度',
  importance: 'high',
});
console.log(channel.description);
```

**结果**：控制台输出 `下单、发货、退款的进度`。

## 对应的 Android API

`NotificationChannel.getDescription()` 和 `setDescription(String)`。

## 参见

- [`name`](name.md)
