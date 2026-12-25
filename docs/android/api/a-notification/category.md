---
type: reference
native: "android.app.Notification.Builder#setCategory"
---

# `ANotification`：`category` 属性

**`category`** 只读属性是这条通知的类别：消息、邮件、闹钟、提醒……系统按类别给通知排序，勿扰模式也按类别决定放不放行。

## 值

字符串，或者 `null`。

- 可读：是。读回构造时写的值，别的值照 `String()` 转成了字符串。
- 可写：否。给它赋值抛 `TypeError`。
- 默认 `null`：不归类。
- 写 Android 定下的类别名。系统认识的有这些：

| 取值 | 类别 | Java 的常量 |
| --- | --- | --- |
| `'msg'` | 直接发给用户的消息 | `CATEGORY_MESSAGE` |
| `'email'` | 邮件 | `CATEGORY_EMAIL` |
| `'call'` | 来电 | `CATEGORY_CALL` |
| `'alarm'` | 闹钟、定时器 | `CATEGORY_ALARM` |
| `'reminder'` | 用户自己设的提醒 | `CATEGORY_REMINDER` |
| `'event'` | 日程 | `CATEGORY_EVENT` |
| `'progress'` | 正在进行的操作的进度 | `CATEGORY_PROGRESS` |
| `'social'` | 社交网络的动态 | `CATEGORY_SOCIAL` |
| `'promo'` | 推广、广告 | `CATEGORY_PROMO` |
| `'recommendation'` | 推荐的内容 | `CATEGORY_RECOMMENDATION` |
| `'status'` | 设备或者状况的持续信息 | `CATEGORY_STATUS` |
| `'transport'` | 媒体播放的控制 | `CATEGORY_TRANSPORT` |
| `'navigation'` | 导航 | `CATEGORY_NAVIGATION` |
| `'err'` | 出错 | `CATEGORY_ERROR` |

- 写别的字符串不报错，原样读回。

## 示例

```js
const n = new ANotification({ channelId: 'chat', contentTitle: '小明', contentText: '在吗？', category: 'msg' });
console.log(n.category);
```

**结果**：控制台输出 `msg`。

## 对应的 Android API

`Notification.Builder.setCategory(String)`，值是 `Notification.CATEGORY_MESSAGE` 这类常量的字符串，原样写。

## 参见

- [`NotificationChannel.bypassDnd`](../notification-channel/bypassdnd.md)：用户让这个渠道在勿扰模式下照样提醒
