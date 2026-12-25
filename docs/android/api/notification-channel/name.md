---
type: reference
native: "android.app.NotificationChannel#getName"
---

# `NotificationChannel`：`name` 属性

**`name`** 只读属性是渠道的名字：用户在系统设置里看到的那一个，比如「订单」。

## 值

字符串，不是空串。

- 可读：是。读回构造时写的值。
- 可写：否。给它赋值抛 `TypeError`。
- 系统设置里，本 App 的通知设置下按这个名字列出渠道，用户按它找到要关掉的那一类。
- 渠道建好之后也能改：用同一个 `id`、新的 `name` 再 [`createNotificationChannel()`](../notification-manager/createnotificationchannel.md) 一次。用户换了手机的语言时，用这个办法换成那种语言的名字。

起名字时说清这一类通知是什么，用户才知道关掉它会少收到什么。

## 示例

```js
const manager = application.notificationManager;
manager.createNotificationChannel(new NotificationChannel({ id: 'orders', name: '订单', importance: 'high' }));
manager.createNotificationChannel(new NotificationChannel({ id: 'orders', name: '订单和物流', importance: 'high' }));
console.log(manager.getNotificationChannel('orders')?.name);
```

**结果**：控制台输出 `订单和物流`。

## 对应的 Android API

`NotificationChannel.getName()`，在 Java 的构造函数里给。Java 的名字是 `CharSequence`，这里是字符串。

## 参见

- [`description`](description.md)：名字下面的说明
- [`createNotificationChannel()`](../notification-manager/createnotificationchannel.md)
