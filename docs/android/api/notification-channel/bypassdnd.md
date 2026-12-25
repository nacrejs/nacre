---
type: reference
native: "android.app.NotificationChannel#canBypassDnd"
---

# `NotificationChannel`：`bypassDnd` 属性

**`bypassDnd`** 只读属性表示手机开着勿扰模式时，这一类通知还能不能出声、弹出来。勿扰模式是用户在系统里打开的一个开关，开着时大部分通知不出声。这个值由系统和用户定，App 不能设。

## 值

布尔值。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。构造函数的 init 里也没有它。
- `false`：照勿扰模式的规则，被挡住。
- `true`：勿扰模式下照样提醒。
- 用 [`new NotificationChannel()`](constructor.md) 建的渠道读出 `false`。
- 用 [`getNotificationChannel()`](../notification-manager/getnotificationchannel.md) 读回来的渠道，读出用户在系统设置里给这个渠道定的值。App 刚建、用户还没改过的渠道是 `false`。

## 示例

```js
const manager = application.notificationManager;
manager.createNotificationChannel(new NotificationChannel({ id: 'alarms', name: '闹钟', importance: 'high' }));
console.log(manager.getNotificationChannel('alarms')?.bypassDnd);
```

**结果**：控制台输出 `false`。用户在系统设置里让「闹钟」在勿扰模式下照样提醒之后，再运行一遍输出 `true`。

## 对应的 Android API

`NotificationChannel.canBypassDnd()`。Java 的 `setBypassDnd()` 要 App 拿到勿扰模式的访问权限才生效，这里没有对应的写法。

## 参见

- [`importance`](importance.md)
- [`ANotification.category`](../a-notification/category.md)：勿扰模式也按通知的类别放行
