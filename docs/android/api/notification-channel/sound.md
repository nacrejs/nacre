---
type: reference
native: "android.app.NotificationChannel#getSound"
---

# `NotificationChannel`：`sound` 属性

**`sound`** 只读属性是这一类通知到了时放的提示音，一个声音的地址。`null` 是不出声。

## 值

字符串，或者 `null`。

- 可读：是。读回构造时写的值。
- 可写：否。给它赋值抛 `TypeError`。
- 默认 `'content://settings/system/notification_sound'`：用户在系统设置里选的通知提示音。
- `null`：不出声。
- 别的字符串：一个 `content://` 开头的声音地址。
- 出不出声还要看 [`importance`](importance.md)：`'low'`、`'min'` 的渠道不出声。
- 用户可以在系统设置里换掉这个渠道的提示音，[`getNotificationChannel()`](../notification-manager/getnotificationchannel.md) 读到的是换过之后的。

### 写错时

构造时写空串，抛 `TypeError`：

```
TypeError: Failed to construct 'NotificationChannel': init.sound is empty
```

## 示例

```js
const quiet = new NotificationChannel({ id: 'sync', name: '同步', importance: 'default', sound: null });
const normal = new NotificationChannel({ id: 'orders', name: '订单', importance: 'default' });
console.log(quiet.sound, normal.sound);
```

**结果**：控制台输出 `null content://settings/system/notification_sound`。

## 对应的 Android API

`NotificationChannel.getSound()` 和 `setSound(Uri, AudioAttributes)`。Java 的 `Uri` 在这里是地址的字符串；`setSound(null, null)` 是 `sound: null`。不给时和 Java 新建的渠道一样，是 `Settings.System.DEFAULT_NOTIFICATION_URI`。

## 参见

- [`vibrationPattern`](vibrationpattern.md)：振动
- [`importance`](importance.md)
