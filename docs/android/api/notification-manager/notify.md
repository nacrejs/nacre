---
type: reference
native: "android.app.NotificationManager#notify"
---

# `NotificationManager`：`notify()` 方法

**`notify()`** 方法发一条通知。`id` 和 `tag` 都一样的通知还显示着时，替换它。

## 语法

```
notify(id, notification)
notify(id, notification, { tag })
```

### 参数

**`id`**

这条通知的编号，一个 32 位整数：-2147483648 到 2147483647。别的值照 `Number()` 转换，再向零取整。

**`notification`**

一个 [`ANotification`](../a-notification.md)：通知的内容，用 [`new ANotification()`](../a-notification/constructor.md) 建。同一个 `ANotification` 可以发好几次。

**`options.tag`**

可选。字符串，别的值照 `String()` 转成字符串。不给、给 `null` 或 `undefined` 时没有 tag。`id` 一样、`tag` 不一样的是两条不同的通知，见[通知的 id 和 tag](../notification-manager.md#通知的-id-和-tag)。

### 返回值

无（`undefined`）。

- 通知是系统稍后显示的：返回时 [`activeNotifications`](activenotifications.md) 里不一定已经有它。在 Pixel 6（Android 17）上，等一会儿就出现在通知栏和 `activeNotifications` 里。
- `id` 和 `tag` 都一样的通知还显示着时，新的这条替换它，不另外多一条。替换时要不要再响一次，由 [`onlyAlertOnce`](../a-notification/onlyalertonce.md) 决定。
- 用户没让本 App 显示通知时（[`areNotificationsEnabled`](arenotificationsenabled.md) 是 `false`），不抛异常，通知不显示，也不在 `activeNotifications` 里。在 Pixel 6（Android 17）上验证过：Android 13 起，用户同意通知权限之前就是这样。
- 通知所在的渠道被用户关掉了时，同样不抛异常、不显示。

通知怎么显示、响不响，由它所在的渠道（[`NotificationChannel`](../notification-channel.md)）和它自己的设置一起决定。

### 异常

**`TypeError`**

- 参数少于两个：`Failed to execute 'notify' on 'NotificationManager': 2 arguments required, but only 1 present.`
- `id` 转不成有限的数：`Failed to execute 'notify' on 'NotificationManager': id: expected a finite number, got "abc"`
- `notification` 不是 `ANotification`：`Failed to execute 'notify' on 'NotificationManager': expected an ANotification, got Object`
- 第三个参数不是对象，比如一个字符串：`Failed to execute 'notify' on 'NotificationManager': options must be an object, got "x"`
- Android 13 起，项目的 `nacre.config.json` 里没有声明 `android.permission.POST_NOTIFICATIONS`：`Failed to execute 'notify' on 'NotificationManager': "android.permission.POST_NOTIFICATIONS" is not declared in the App's manifest; add it to "permissions" in nacre.config.json`。在 `permissions` 里加上这个权限，重新生成工程，见[配置 App](../../guides/project-config.md#声明权限)。Android 11、12 上不检查这一条。

**`RangeError`**

- `id` 超出 32 位整数的范围：`Failed to execute 'notify' on 'NotificationManager': id must be between -2147483648 and 2147483647, got 2147483648`

**[`DOMException`](../dom-exception.md)**

- `name` 是 `'NotFoundError'`：`notification` 的 [`channelId`](../a-notification/channelid.md) 指的渠道还没建。信息是 `notify: there is no channel with id "orders"; create it first`。这个异常没有 `cause`。先用 [`createNotificationChannel()`](createnotificationchannel.md) 建好。

这几种情况都在当场抛出，什么都不发。

## 示例

### 发一条，再替换它

```js
const manager = application.notificationManager;
manager.createNotificationChannel(new NotificationChannel({ id: 'downloads', name: '下载', importance: 'low' }));

manager.notify(7, new ANotification({
  channelId: 'downloads',
  contentTitle: '正在下载',
  progress: { max: 100, progress: 30 },
  onlyAlertOnce: true,
}), { tag: 'report.pdf' });

manager.notify(7, new ANotification({
  channelId: 'downloads',
  contentTitle: '下载完成',
}), { tag: 'report.pdf' });
```

**效果**：通知栏里只有一条「下载完成」：第二次 `notify()` 替换了第一条。Android 13 起要先有通知权限，见[发通知](../../guides/notifications.md)。

### 渠道没建时

```js
const manager = application.notificationManager;
try {
  manager.notify(1, new ANotification({ channelId: 'no-such-channel', contentTitle: '你好' }));
} catch (err) {
  if (err instanceof DOMException) console.log(err.name);
}
```

**结果**：控制台输出 `NotFoundError`。

## 对应的 Android API

`NotificationManager.notify(int id, Notification)` 和 `notify(String tag, int id, Notification)`。Java 把 `tag` 放在第一个参数，这里放在 options 里。渠道不存在时 Java 不报错，只是不发这条通知；这里抛 `NotFoundError`。Java 的 `Notification` 在这里是 `ANotification`。

## 参见

- [`ANotification`](../a-notification.md)：通知的内容
- [`cancel()`](cancel.md)：取消一条通知
- [`activeNotifications`](activenotifications.md)：现在显示着的通知
- [发通知](../../guides/notifications.md)
