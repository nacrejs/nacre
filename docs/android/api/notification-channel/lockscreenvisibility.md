---
type: reference
native: "android.app.NotificationChannel#getLockscreenVisibility"
---

# `NotificationChannel`：`lockscreenVisibility` 属性

**`lockscreenVisibility`** 只读属性是这一类通知在设了密码的锁屏上显示多少，由系统和用户定，App 不能设。`null` 是不管，由每条通知自己的 [`visibility`](../a-notification/visibility.md) 决定。

## 值

`'public'`、`'private'`、`'secret'` 之一，或者 `null`。

| 取值 | 效果 |
| --- | --- |
| `'public'` | 锁屏上显示通知的全部内容 |
| `'private'` | 锁屏上只显示有这么一条通知，不显示内容；通知给了 [`publicVersion`](../a-notification/publicversion.md) 时显示那一份 |
| `'secret'` | 锁屏上完全不显示 |
| `null` | 不管，按每条通知自己的 `visibility` |

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。构造函数的 init 里也没有它。
- 用 [`new NotificationChannel()`](constructor.md) 建的渠道读出 `null`。
- 用 [`getNotificationChannel()`](../notification-manager/getnotificationchannel.md) 读回来的渠道，读出用户在系统设置里给这个渠道定的值。App 刚建、用户还没改过的渠道是 `null`。
- 锁屏上最后显示多少还要看用户的锁屏通知设置。

App 要控制锁屏上显示多少，设每条通知的 [`visibility`](../a-notification/visibility.md) 和 [`publicVersion`](../a-notification/publicversion.md)。

## 示例

```js
const manager = application.notificationManager;
manager.createNotificationChannel(new NotificationChannel({ id: 'security', name: '登录验证码', importance: 'high' }));
const channel = manager.getNotificationChannel('security');
console.log(channel?.lockscreenVisibility);
```

**结果**：控制台输出 `null`。用户在系统设置里给「登录验证码」定了锁屏上不显示之后，再运行一遍输出 `secret`。

## 对应的 Android API

`NotificationChannel.getLockscreenVisibility()`。Java 的 `setLockscreenVisibility()` 只有系统能改（它的文档写着 only modifiable by the system and notification ranker），这里没有对应的写法。Java 的 `Notification.VISIBILITY_PUBLIC`、`VISIBILITY_PRIVATE`、`VISIBILITY_SECRET` 在这里是 `'public'`、`'private'`、`'secret'`；Java 用一个特殊的数表示「不管」，这里是 `null`。

## 参见

- [`ANotification.visibility`](../a-notification/visibility.md)：每条通知自己的设置
- [`ANotification.publicVersion`](../a-notification/publicversion.md)
- [`getNotificationChannel()`](../notification-manager/getnotificationchannel.md)：读系统里现在的设置
