---
type: reference
native: android.app.NotificationManager
status: partial
---

# `NotificationManager`

**`NotificationManager`** 表示系统里属于本 App 的通知：建通知渠道、发通知、取消通知、查看现在显示着哪几条。整个 App 只有一个，从 [`application.notificationManager`](application/notificationmanager.md) 拿到。

通知是 App 在后台、甚至没有打开时也能告诉用户一件事的方式。一条通知显示在通知栏里：用户从屏幕顶端往下拉出来的那个列表；屏幕顶端的状态栏上同时出现它的小图标。用户点通知会打开 App，把它划掉它就不再显示。

每条通知都属于一个**通知渠道**（[`NotificationChannel`](notification-channel.md)）：App 的一类通知，比如「订单」「聊天消息」。渠道决定这一类通知有多打扰人：出不出声、会不会在屏幕顶端弹出来。用户在系统设置里按渠道开关通知、改声音。发通知之前，先把它要发到的渠道建好。

一条通知的内容是一个 [`ANotification`](a-notification.md)，用 [`notify()`](notification-manager/notify.md) 发出去。用户点了通知或者它上面的按钮，`application` 上派发 [`notificationclick`](application/notificationclick-event.md)；用户把它划掉，派发 [`notificationclose`](application/notificationclose-event.md)。

从 Android 13 起，发通知要用户同意运行时权限 `android.permission.POST_NOTIFICATIONS`：在 `nacre.config.json` 里声明，用 [`activity.requestPermissions()`](activity/requestpermissions.md) 申请。

**继承关系**：`EventTarget` → `NotificationManager`

怎么建渠道、申请权限、发通知、响应点击，见指南[发通知](../guides/notifications.md)。

## 构造函数

不能用 `new` 创建。`new NotificationManager()` 抛 `TypeError`。用 [`application.notificationManager`](application/notificationmanager.md)，每次读到的是同一个对象。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| [`areNotificationsEnabled`](notification-manager/arenotificationsenabled.md) <small>只读</small> | 用户让不让本 App 显示通知 |
| [`notificationChannels`](notification-manager/notificationchannels.md) <small>只读</small> | App 建过的全部渠道，是系统里现在的设置 |
| [`activeNotifications`](notification-manager/activenotifications.md) <small>只读</small> | App 现在显示着的通知 |

## 实例方法

渠道：

| 方法 | 说明 |
| --- | --- |
| [`createNotificationChannel()`](notification-manager/createnotificationchannel.md) | 建一个渠道；已经有了时改它的名字和说明 |
| [`getNotificationChannel()`](notification-manager/getnotificationchannel.md) | 按 `id` 读一个渠道在系统里现在的设置 |
| [`deleteNotificationChannel()`](notification-manager/deletenotificationchannel.md) | 删掉一个渠道 |

通知：

| 方法 | 说明 |
| --- | --- |
| [`notify()`](notification-manager/notify.md) | 发一条通知，或者替换 `id` 和 `tag` 都一样的那条 |
| [`cancel()`](notification-manager/cancel.md) | 取消一条通知 |
| [`cancelAll()`](notification-manager/cancelall.md) | 取消 App 的全部通知 |

## 事件

| 事件 | 什么时候派发 |
| --- | --- |
| [`notificationsenabledchange`](notification-manager/notificationsenabledchange-event.md) | 用户在系统设置里关掉或者打开了本 App 的通知 |
| [`channelblockchange`](notification-manager/channelblockchange-event.md) | 用户在系统设置里关掉或者打开了一个渠道 |
| [`notificationclick`](application/notificationclick-event.md)（在 `application` 上） | 用户点了一条通知或者通知上的按钮 |
| [`notificationclose`](application/notificationclose-event.md)（在 `application` 上） | 用户划掉了一条通知 |

## 通知的 id 和 tag

每条通知用一个 `id`（32 位整数）和一个可以不给的 `tag`（字符串）来认。`id` 和 `tag` 都一样的是同一条：再 [`notify()`](notification-manager/notify.md) 一次是替换它，[`cancel()`](notification-manager/cancel.md) 用它们找到要取消的那条。`id` 一样、`tag` 不一样的，是两条不同的通知。

`id` 和 `tag` 由 App 自己定，系统不分配。点通知、划掉通知时，事件对象上带着这两个值。

## 示例

### 发一条通知，点了它在控制台输出

从空白 App 开始。先在项目的 `nacre.config.json` 里声明通知权限，改完重新生成工程、装到手机上：

```json
{
  "permissions": ["android.permission.POST_NOTIFICATIONS"]
}
```

`main.js`：

```js
const POST = 'android.permission.POST_NOTIFICATIONS';
const manager = application.notificationManager;
manager.createNotificationChannel(new NotificationChannel({ id: 'orders', name: '订单', importance: 'high' }));

application.addEventListener('notificationclick', (e) => {
  console.log('点了通知', e.id, JSON.stringify(e.data));
});

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const button = new TextView();
  button.text = '发通知';
  button.textSize = 24;
  button.paddingTop = 80;
  button.paddingStart = 24;
  button.addEventListener('click', async () => {
    if (!manager.areNotificationsEnabled) {
      const result = await activity.requestPermissions([POST]);
      if (result[POST] !== 'granted') {
        console.log('用户没有允许通知');
        return;
      }
    }
    manager.notify(1, new ANotification({
      channelId: 'orders',
      contentTitle: '订单已发货',
      contentText: '订单 A-1024 已经发出',
      data: { order: 'A-1024' },
    }));
  });
  activity.contentView = button;
});
```

**效果**

- 屏幕上显示「发通知」。
- Android 13 起，第一次点「发通知」时系统弹出对话框，问要不要允许本 App 发通知。用户允许了，通知栏里出现「订单已发货」；用户不允许，控制台输出 `用户没有允许通知`。
- 下拉通知栏，点这条通知：控制台输出 `点了通知 1 {"order":"A-1024"}`。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `context.getSystemService(NotificationManager.class)` | `application.notificationManager` |
| `nm.areNotificationsEnabled()` | `nm.areNotificationsEnabled` |
| `nm.createNotificationChannel(channel)` | `nm.createNotificationChannel(channel)` |
| `nm.getNotificationChannel(id)` | `nm.getNotificationChannel(id)` |
| `nm.getNotificationChannels()` | `nm.notificationChannels` |
| `nm.deleteNotificationChannel(id)` | `nm.deleteNotificationChannel(id)` |
| `nm.notify(id, notification)` | `nm.notify(id, notification)` |
| `nm.notify(tag, id, notification)` | `nm.notify(id, notification, { tag })` |
| `nm.cancel(id)`、`nm.cancel(tag, id)` | `nm.cancel(id)`、`nm.cancel(id, { tag })` |
| `nm.cancelAll()` | `nm.cancelAll()` |
| `nm.getActiveNotifications()` | `nm.activeNotifications` |
| 接收 `ACTION_APP_BLOCK_STATE_CHANGED` 广播 | `nm.addEventListener('notificationsenabledchange', …)` |
| 接收 `ACTION_NOTIFICATION_CHANNEL_BLOCK_STATE_CHANGED` 广播 | `nm.addEventListener('channelblockchange', …)` |
| `builder.setContentIntent(…)`、`builder.addAction(…)` | `application` 上的 `notificationclick` |
| `builder.setDeleteIntent(…)` | `application` 上的 `notificationclose` |

## 参见

- [发通知](../guides/notifications.md)
- [`NotificationChannel`](notification-channel.md)：通知渠道
- [`ANotification`](a-notification.md)：一条通知的内容
- [`NotificationEvent`](notification-event.md)：点通知、划掉通知的事件对象
- [申请运行时权限](../guides/permissions.md)：Android 13 起的通知权限
