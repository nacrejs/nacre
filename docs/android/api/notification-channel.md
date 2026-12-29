---
type: reference
native: android.app.NotificationChannel
status: partial
---

# `NotificationChannel`

**`NotificationChannel`** 表示一个通知渠道：App 的一类通知，比如「订单」「聊天消息」「活动」。渠道定下这一类通知有多打扰人（出不出声、会不会在屏幕顶端弹出来）、用什么声音和振动。用户在系统设置里看到的是渠道的名字，可以按渠道开关通知、改声音。

每条通知都发到一个渠道：[`ANotification`](a-notification.md) 的 [`channelId`](a-notification/channelid.md) 写渠道的 `id`。渠道要先用 [`createNotificationChannel()`](notification-manager/createnotificationchannel.md) 建好，渠道没建时 [`notify()`](notification-manager/notify.md) 抛 `NotFoundError`。

`NotificationChannel` 是一个值：建好之后不能改，对象是冻结的，每个属性读回构造时写的值。[`lockscreenVisibility`](notification-channel/lockscreenvisibility.md) 和 [`bypassDnd`](notification-channel/bypassdnd.md) 例外：它们由系统和用户定，App 不能设，`new` 出来的渠道读出 `null` 和 `false`。渠道在系统里建好之后，它的设置归用户：App 用同一个 `id` 再建一次，只改名字和说明。要知道系统里现在的设置，用 [`getNotificationChannel()`](notification-manager/getnotificationchannel.md) 读，得到的也是一个 `NotificationChannel`。

**继承关系**：没有父类。

怎么规划渠道、选重要程度，见指南[发通知](../guides/notifications.md)。

## 构造函数

[`new NotificationChannel()`](notification-channel/constructor.md)：用 `id`、名字、重要程度和别的设置建一个渠道的值。

## 实例属性

全部只读，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`id`](notification-channel/id.md) <small>只读</small> | 渠道的 `id`，App 里唯一 |
| [`name`](notification-channel/name.md) <small>只读</small> | 用户在系统设置里看到的名字 |
| [`importance`](notification-channel/importance.md) <small>只读</small> | 重要程度：这类通知有多打扰人 |
| [`description`](notification-channel/description.md) <small>只读</small> | 系统设置里名字下面的说明 |
| [`showBadge`](notification-channel/showbadge.md) <small>只读</small> | 桌面上 App 的图标能不能因为这类通知显示一个圆点 |
| [`lightColor`](notification-channel/lightcolor.md) <small>只读</small> | 通知灯的颜色，`null` 是不亮灯 |
| [`vibrationPattern`](notification-channel/vibrationpattern.md) <small>只读</small> | 振动的节奏，`null` 是不振动 |
| [`lockscreenVisibility`](notification-channel/lockscreenvisibility.md) <small>只读</small> | 锁屏上显示多少，由系统和用户定 |
| [`bypassDnd`](notification-channel/bypassdnd.md) <small>只读</small> | 勿扰模式下还能不能响，由系统和用户定 |
| [`sound`](notification-channel/sound.md) <small>只读</small> | 提示音的地址，`null` 是不出声 |

## 示例

### 建两个渠道

从空白 App 开始，建一个会弹出来的「订单」渠道，和一个不出声的「活动」渠道。

```js
const manager = application.notificationManager;

const orders = new NotificationChannel({
  id: 'orders',
  name: '订单',
  description: '下单、发货、退款',
  importance: 'high',
});
const promotions = new NotificationChannel({
  id: 'promotions',
  name: '活动',
  importance: 'low',
  showBadge: false,
});
manager.createNotificationChannel(orders);
manager.createNotificationChannel(promotions);

console.log(orders.importance, orders.sound);
console.log(manager.getNotificationChannel('promotions')?.importance);
```

**效果**

- 控制台输出 `high content://settings/system/notification_sound`：没写 `sound` 时用系统的通知提示音。
- 接着输出 `low`。
- 系统设置里本 App 的通知设置下出现「订单」「活动」两个渠道。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `new NotificationChannel(id, name, importance)` | `new NotificationChannel({ id, name, importance })` |
| `channel.setDescription(text)` | `description: text` |
| `channel.setShowBadge(b)` | `showBadge: b` |
| `channel.enableLights(true)` 加 `setLightColor(color)` | `lightColor: Color.RED`（32 位 ARGB 整数） |
| `channel.enableLights(false)` | `lightColor: null`（默认） |
| `channel.enableVibration(true)` 加 `setVibrationPattern(pattern)` | `vibrationPattern: [...]` |
| `channel.enableVibration(true)`，不设节奏 | `vibrationPattern: []` |
| `channel.enableVibration(false)` | `vibrationPattern: null`（默认） |
| `channel.setLockscreenVisibility(v)` | 没有对应的写法：只有系统能改，见 [`lockscreenVisibility`](notification-channel/lockscreenvisibility.md) |
| `channel.setBypassDnd(b)` | 没有对应的写法，见 [`bypassDnd`](notification-channel/bypassdnd.md) |
| `channel.setSound(uri, attributes)` | `sound: '…'` |
| `channel.setSound(null, null)` | `sound: null` |
| `channel.getId()`、`getName()`、`getImportance()`… | `channel.id`、`channel.name`、`channel.importance`… |

Java 的 `NotificationChannel` 建好之后还能调 setter 改，这里的是冻结的值，构造时一次写全。

## 参见

- [`NotificationManager`](notification-manager.md)：建、读、删渠道
- [`ANotification`](a-notification.md)：发到渠道里的通知
- [发通知](../guides/notifications.md)
