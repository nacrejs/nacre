---
type: reference
native: "android.app.NotificationManager#deleteNotificationChannel"
---

# `NotificationManager`：`deleteNotificationChannel()` 方法

**`deleteNotificationChannel()`** 方法删掉本 App 的一个通知渠道。

## 语法

```
deleteNotificationChannel(id)
```

### 参数

**`id`**

渠道的 `id`，字符串。别的值照 `String()` 转成字符串。

### 返回值

无（`undefined`）。

- 返回之后 [`getNotificationChannel(id)`](getnotificationchannel.md) 读到 `null`，[`notificationChannels`](notificationchannels.md) 里也没有它。在 Pixel 6（Android 17）上验证过。
- 这个渠道里还显示着的通知一起消失。
- 没有这个 `id` 的渠道时什么都不做，不抛异常。
- 系统记得删掉的渠道：之后用同一个 `id` 再 [`createNotificationChannel()`](createnotificationchannel.md)，渠道恢复成删之前的设置。要换一套设置，换一个新的 `id`。

### 异常

**`TypeError`**

- 没传参数：`Failed to execute 'deleteNotificationChannel' on 'NotificationManager': 1 argument required, but only 0 present.`

## 示例

### 不再用的渠道删掉

```js
const manager = application.notificationManager;
manager.deleteNotificationChannel('promotions');
console.log(manager.getNotificationChannel('promotions'));
```

**结果**：控制台输出 `null`。

## 对应的 Android API

`NotificationManager.deleteNotificationChannel(String)`。

## 参见

- [`createNotificationChannel()`](createnotificationchannel.md)
- [`notificationChannels`](notificationchannels.md)
