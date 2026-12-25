---
type: reference
native: "android.app.Notification.Builder#setVisibility"
---

# `ANotification`：`visibility` 属性

**`visibility`** 只读属性定下这条通知在设了密码的锁屏上显示多少。

## 值

`'public'`、`'private'`、`'secret'` 之一。

| 取值 | 效果 |
| --- | --- |
| `'public'` | 锁屏上显示全部内容 |
| `'private'` | 锁屏上只显示有这么一条通知，不显示内容；给了 [`publicVersion`](publicversion.md) 时显示那一份 |
| `'secret'` | 锁屏上完全不显示 |

- 可读：是。读回构造时写的值。
- 可写：否。给它赋值抛 `TypeError`。
- 默认 `'private'`。
- 用户在系统设置里给渠道定了锁屏上显示多少（渠道的 [`lockscreenVisibility`](../notification-channel/lockscreenvisibility.md) 不是 `null`）时，按渠道的。锁屏上最后显示多少还要看用户的锁屏通知设置。

内容不怕别人看到的（「有一个包裹到了」）用 `'public'`；有隐私的（聊天内容、验证码）用默认的 `'private'`，再给一份不带隐私的 `publicVersion`。

### 写错时

构造时写的不是这三个名字之一（包括 `null`），抛 `TypeError`：

```
TypeError: Failed to construct 'ANotification': options.visibility has no value "hidden"; expected one of: secret / private / public
```

## 示例

```js
const n = new ANotification({ channelId: 'orders', contentTitle: '包裹到了', visibility: 'public' });
console.log(n.visibility);
```

**结果**：控制台输出 `public`。

## 对应的 Android API

`Notification.Builder.setVisibility(int)`。Java 的 `Notification.VISIBILITY_PUBLIC`、`VISIBILITY_PRIVATE`、`VISIBILITY_SECRET` 在这里是 `'public'`、`'private'`、`'secret'`。

## 参见

- [`publicVersion`](publicversion.md)：锁屏上显示的另一份
- [`NotificationChannel.lockscreenVisibility`](../notification-channel/lockscreenvisibility.md)
