---
type: reference
native: "android.app.NotificationChannel#canShowBadge"
---

# `NotificationChannel`：`showBadge` 属性

**`showBadge`** 只读属性表示这一类通知显示着时，桌面上 App 的图标能不能显示一个圆点（通知圆点），提示用户有没看的通知。

## 值

布尔值。

- 可读：是。读回构造时写的值。
- 可写：否。给它赋值抛 `TypeError`。
- `true`（默认）：可以显示圆点。显不显示还要看用户的设置和桌面程序。
- `false`：这一类通知不让图标显示圆点。
- 用户可以在系统设置里改，[`getNotificationChannel()`](../notification-manager/getnotificationchannel.md) 读到的是改过之后的。

## 示例

```js
const channel = new NotificationChannel({ id: 'sync', name: '同步', importance: 'low', showBadge: false });
console.log(channel.showBadge);
```

**结果**：控制台输出 `false`。

## 对应的 Android API

`NotificationChannel.canShowBadge()` 和 `setShowBadge(boolean)`。

## 参见

- [`ANotification.number`](../a-notification/number.md)
