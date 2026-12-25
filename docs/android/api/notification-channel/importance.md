---
type: reference
native: "android.app.NotificationChannel#getImportance"
---

# `NotificationChannel`：`importance` 属性

**`importance`** 只读属性是渠道的重要程度：这一类通知有多打扰人，出不出声、会不会在屏幕顶端弹出来。

## 值

下面五个字符串之一：

| 取值 | 效果 |
| --- | --- |
| `'high'` | 出声，并在屏幕顶端弹出来一会儿（悬浮通知），同时出现在通知栏和状态栏里 |
| `'default'` | 出声，出现在通知栏和状态栏里，不弹出来 |
| `'low'` | 不出声，出现在通知栏里 |
| `'min'` | 不出声，只出现在通知栏里，排在下面，状态栏上没有图标 |
| `'none'` | 不显示。用户在系统设置里关掉一个渠道，它就变成这个值 |

- 可读：是。读回构造时写的值。
- 可写：否。给它赋值抛 `TypeError`。
- 用 [`getNotificationChannel()`](../notification-manager/getnotificationchannel.md) 读到的是系统里现在的值：用户可以在系统设置里调高、调低、关掉，读到的是调过之后的。
- 渠道建好之后，App 用同一个 `id` 再建一次改不了它，只有一个例外：新的更低、用户又没改过这个渠道的设置时，系统把它降下来。

按通知对用户有多要紧来选：用户在等的（订单状态、聊天消息）用 `'high'` 或 `'default'`，可看可不看的（活动推荐）用 `'low'`。

### 写错时

构造时写的不是这五个名字之一，抛 `TypeError`：

```
TypeError: Failed to construct 'NotificationChannel': init.importance has no value "max"; expected one of: none / min / low / default / high
```

## 示例

```js
const manager = application.notificationManager;
manager.createNotificationChannel(new NotificationChannel({ id: 'chat', name: '聊天消息', importance: 'high' }));
const channel = manager.getNotificationChannel('chat');
console.log(channel?.importance === 'none' ? '用户关掉了聊天消息' : '聊天消息开着');
```

**结果**：用户没动过时输出 `聊天消息开着`。

## 对应的 Android API

`NotificationChannel.getImportance()`，在 Java 的构造函数里给。Java 的整数常量和这里的字符串：

| Java | JS |
| --- | --- |
| `NotificationManager.IMPORTANCE_HIGH` | `'high'` |
| `NotificationManager.IMPORTANCE_DEFAULT` | `'default'` |
| `NotificationManager.IMPORTANCE_LOW` | `'low'` |
| `NotificationManager.IMPORTANCE_MIN` | `'min'` |
| `NotificationManager.IMPORTANCE_NONE` | `'none'` |

`IMPORTANCE_MAX` 在 Java 里没有用，这里没有。

## 参见

- [`NotificationChannel()`](constructor.md)
- [`getNotificationChannel()`](../notification-manager/getnotificationchannel.md)
- [`channelblockchange`](../notification-manager/channelblockchange-event.md)：用户关掉或者打开了一个渠道
