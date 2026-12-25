---
type: reference
native: "android.app.NotificationManager#areNotificationsEnabled"
---

# `NotificationManager`：`areNotificationsEnabled` 属性

**`areNotificationsEnabled`** 只读属性表示用户让不让本 App 显示通知。

## 值

布尔值。

- 可读：是。每次读都向系统问一次现在的状态。
- 可写：否。给它赋值抛 `TypeError`。
- `true`：本 App 发的通知会显示出来，除非它所在的渠道被用户关掉了。
- `false`：本 App 发的通知不显示。这时 [`notify()`](notify.md) 照常返回、不抛异常，通知不出现，也不在 [`activeNotifications`](activenotifications.md) 里。

什么时候是哪个值：

- Android 13 起：用户同意运行时权限 `android.permission.POST_NOTIFICATIONS` 之前是 `false`，同意之后是 `true`。在 Pixel 6（Android 17）上验证过。
- Android 11、12：没有这个权限，默认是 `true`。
- 用户在系统设置里关掉本 App 的通知之后是 `false`。
- 它只管整个 App。用户关掉的是某一个渠道时，它还是 `true`；那个渠道关没关，读 [`getNotificationChannel()`](getnotificationchannel.md) 得到的 [`importance`](../notification-channel/importance.md)，关掉的是 `'none'`。

用户在系统设置里改了之后，派发 [`notificationsenabledchange`](notificationsenabledchange-event.md)。页面回到前台时（页面的 `resume` 事件）再读一次也能拿到新的值。

## 示例

### 发通知之前先看能不能显示

```js
const manager = application.notificationManager;
if (manager.areNotificationsEnabled) {
  console.log('通知会显示');
} else {
  console.log('通知不会显示，先申请权限');
}
```

**结果**：Android 13 起，还没有通知权限时输出 `通知不会显示，先申请权限`；有了之后输出 `通知会显示`。

怎么申请权限见指南[发通知](../../guides/notifications.md)。

## 对应的 Android API

`NotificationManager.areNotificationsEnabled()`。

## 参见

- [`notificationsenabledchange`](notificationsenabledchange-event.md)：它变了
- [`notify()`](notify.md)
- [申请运行时权限](../../guides/permissions.md)
