---
type: reference
native: "android.app.Notification.Builder#setDeleteIntent"
---

# `Application`：`notificationclose` 事件

**`notificationclose`** 事件在用户划掉了本 App 的一条通知时派发。只在 App 的进程开着时派发。

## 语法

```
application.addEventListener('notificationclose', (event) => { })
```

## 事件对象

[`NotificationEvent`](../notification-event.md)：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| [`id`](../notification-event/id.md) | 数 | 这条通知的 `id` |
| [`tag`](../notification-event/tag.md) | 字符串或 `null` | 这条通知的 `tag`，没给是 `null` |
| [`action`](../notification-event/action.md) | 字符串 | 总是空串 `''` |
| [`data`](../notification-event/data.md) | 任意 | 这条通知的 [`data`](../a-notification/data.md)，没给是 `null` |
| [`activity`](../notification-event/activity.md) | `null` | 总是 `null`：划掉通知不打开页面 |

`target` 是 `application`。`cancelable` 是 `false`。

## 什么时候派发

- 用户在通知栏里把一条通知划掉。在 Pixel 6（Android 17）上验证过。
- 用户在通知栏里点「全部清除」，清掉的每一条各派发一次。
- App 自己调 [`cancel()`](../notification-manager/cancel.md)、[`cancelAll()`](../notification-manager/cancelall.md) 取消的，不派发。在 Pixel 6（Android 17）上验证过。
- 用户点了 [`autoCancel`](../a-notification/autocancel.md) 是 `true` 的通知、通知随之消失的，不派发：这是一次 [`notificationclick`](notificationclick-event.md)。
- 在稍后派发，不在用户划掉的那一刻。

**只在 App 的进程开着、`application` 上有这个事件的监听器时才派发。** 进程不在时用户划掉的通知、没有监听器时划掉的通知，事后不会补发。所以它适合用来更新还开着的界面，不能用来可靠地记录用户划掉了哪些通知。

## 示例

```js
application.addEventListener('notificationclose', (e) => {
  console.log('划掉了', e.id, JSON.stringify(e.data));
});

const manager = application.notificationManager;
manager.createNotificationChannel(new NotificationChannel({ id: 'news', name: '新闻', importance: 'default' }));
manager.notify(3, new ANotification({ channelId: 'news', contentTitle: '划掉我', data: 'bye' }));
```

**效果**：通知栏里出现「划掉我」。Android 13 起要先有通知权限，见 [`notify()`](../notification-manager/notify.md)。用户把它划掉，控制台输出 `划掉了 3 "bye"`。

## 对应的 Android API

`Notification.Builder.setDeleteIntent(PendingIntent)`。运行时自己设好删除时的意图，App 不用写；用户划掉通知时，系统把它发给运行时，运行时派发 `notificationclose`。

## 参见

- [`NotificationEvent`](../notification-event.md)
- [`notificationclick`](notificationclick-event.md)：用户点了一条通知
- [`activeNotifications`](../notification-manager/activenotifications.md)：现在还显示着哪些通知
- [发通知](../../guides/notifications.md)
