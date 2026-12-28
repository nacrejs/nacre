---
type: reference
native: "android.app.NotificationChannel#getLightColor"
---

# `NotificationChannel`：`lightColor` 属性

**`lightColor`** 只读属性是通知灯的颜色：有通知灯的手机上，这一类通知到了时灯用这个颜色闪。`null` 是不亮灯。

## 值

一个 32 位 ARGB 颜色整数（例如 `Color.GREEN`），或者 `null`。

- 可读：是。读回构造时写的 32 位整数值。
- 可写：否。给它赋值抛 `TypeError`。
- 默认 `null`：不亮灯。
- [`getNotificationChannel()`](../notification-manager/getnotificationchannel.md) 读到的是系统保存的颜色整数（或 `null`）。
- 很多手机没有通知灯，设了也看不到。

### 写错时

构造时写的不是有限数字，抛 `TypeError`：

```
TypeError: Failed to construct 'NotificationChannel': init.lightColor must be a finite ARGB color integer, got "#GGG"
```

## 示例

```js
const channel = new NotificationChannel({ id: 'chat', name: '聊天消息', importance: 'high', lightColor: Color.GREEN });
console.log(channel.lightColor === Color.GREEN);
```

**结果**：控制台输出 `true`。

## 对应的 Android API

`NotificationChannel.enableLights(boolean)` 和 `setLightColor(int)` 合成这一个值：`null` 是 `enableLights(false)`，传入整数是 `enableLights(true)` 加 `setLightColor()`。读是 `shouldShowLights()` 和 `getLightColor()`。

## 参见

- [`Color`](../color.md)：预定义的颜色整数常量
