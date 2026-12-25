---
type: reference
native: android.app.Notification
status: partial
---

# `ANotification`

**`ANotification`** 表示一条通知的内容：标题、正文、图标、按钮、展开之后的样子、在锁屏上显示多少，和它发到哪个渠道、点开时带回来什么数据。

它就是 Android 的 `Notification`。Web 上已经有一个叫 `Notification` 的接口，所以在 JS 里名字前面加了 `A`，见[原生类](native-classes.md#类名和成员名)。全局上没有 `Notification` 这个名字。

`ANotification` 是一个值：建好之后不能改，对象和它里面的数组、对象都是冻结的，每个属性读回构造时写的值。用 [`new ANotification()`](a-notification/constructor.md) 建，交给 [`notify()`](notification-manager/notify.md) 发出去。同一个 `ANotification` 可以发好几次，每次用不同的 `id`。要改一条已经显示着的通知，建一个新的 `ANotification`，用同一个 `id` 和 `tag` 再 `notify()` 一次。

用户点了这条通知，或者它上面的按钮，App 打开，`application` 上派发 [`notificationclick`](application/notificationclick-event.md)；用户把它划掉，派发 [`notificationclose`](application/notificationclose-event.md)。两个事件都带着这条通知的 [`data`](a-notification/data.md)。

**继承关系**：没有父类。

怎么发通知、响应点击，见指南[发通知](../guides/notifications.md)。

## 构造函数

[`new ANotification()`](a-notification/constructor.md)：用一个 options 对象建一条通知。只有 `channelId` 必须给。

## 实例属性

全部只读，给它们赋值抛 `TypeError`。

发到哪里：

| 属性 | 说明 |
| --- | --- |
| [`channelId`](a-notification/channelid.md) <small>只读</small> | 发到哪个渠道 |

显示的内容：

| 属性 | 说明 |
| --- | --- |
| [`contentTitle`](a-notification/contenttitle.md) <small>只读</small> | 标题 |
| [`contentText`](a-notification/contenttext.md) <small>只读</small> | 正文 |
| [`subText`](a-notification/subtext.md) <small>只读</small> | App 名字旁边的一小段文字 |
| [`smallIcon`](a-notification/smallicon.md) <small>只读</small> | 状态栏上的小图标 |
| [`largeIcon`](a-notification/largeicon.md) <small>只读</small> | 通知右边的大图 |
| [`style`](a-notification/style.md) <small>只读</small> | 展开之后的样子：长文字、大图、几行列表 |
| [`progress`](a-notification/progress.md) <small>只读</small> | 进度条 |
| [`color`](a-notification/color.md) <small>只读</small> | 强调色 |
| [`when`](a-notification/when.md) <small>只读</small> | 通知说的事是什么时候发生的 |
| [`showWhen`](a-notification/showwhen.md) <small>只读</small> | 通知上显不显示 `when` |
| [`number`](a-notification/number.md) <small>只读</small> | 这条通知代表几件事 |

行为：

| 属性 | 说明 |
| --- | --- |
| [`autoCancel`](a-notification/autocancel.md) <small>只读</small> | 点了之后自动消失 |
| [`ongoing`](a-notification/ongoing.md) <small>只读</small> | 用户不能划掉 |
| [`onlyAlertOnce`](a-notification/onlyalertonce.md) <small>只读</small> | 替换时不再响 |
| [`timeoutAfter`](a-notification/timeoutafter.md) <small>只读</small> | 过多久自动消失 |
| [`category`](a-notification/category.md) <small>只读</small> | 类别：消息、闹钟、邮件…… |

锁屏：

| 属性 | 说明 |
| --- | --- |
| [`visibility`](a-notification/visibility.md) <small>只读</small> | 锁屏上显示多少 |
| [`publicVersion`](a-notification/publicversion.md) <small>只读</small> | 锁屏上显示的另一份 |

按钮和数据：

| 属性 | 说明 |
| --- | --- |
| [`actions`](a-notification/actions.md) <small>只读</small> | 通知上的按钮，最多 3 个 |
| [`data`](a-notification/data.md) <small>只读</small> | 点通知、划掉通知时带回来的数据 |

## 示例

### 一条带按钮的通知

从空白 App 开始。Android 13 起要先有通知权限，见指南[发通知](../guides/notifications.md)。

```js
const manager = application.notificationManager;
manager.createNotificationChannel(new NotificationChannel({ id: 'orders', name: '订单', importance: 'high' }));

const notification = new ANotification({
  channelId: 'orders',
  contentTitle: '订单已发货',
  contentText: '订单 A-1024 已经交给快递',
  autoCancel: true,
  actions: [{ id: 'track', title: '查看物流' }],
  data: { order: 'A-1024' },
});
manager.notify(1024, notification, { tag: 'order' });

application.addEventListener('notificationclick', (e) => {
  console.log(e.action === 'track' ? '查看物流' : '打开订单', JSON.stringify(e.data));
});
```

**效果**

- 通知栏里出现「订单已发货」，下面有一个「查看物流」按钮。
- 点通知本身：App 打开，控制台输出 `打开订单 {"order":"A-1024"}`，通知消失。
- 点「查看物流」：App 打开，控制台输出 `查看物流 {"order":"A-1024"}`。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `new Notification.Builder(context, channelId)` | `new ANotification({ channelId, … })` |
| `builder.setContentTitle(t)`、`setContentText(t)`、`setSubText(t)` | `contentTitle`、`contentText`、`subText` |
| `builder.setSmallIcon(Icon.createWithBitmap(b))`、`setLargeIcon(b)` | `smallIcon: b`、`largeIcon: b` |
| `builder.setAutoCancel(b)`、`setOngoing(b)`、`setOnlyAlertOnce(b)` | `autoCancel`、`ongoing`、`onlyAlertOnce` |
| `builder.setWhen(ms)`、`setShowWhen(b)` | `when`、`showWhen` |
| `builder.setCategory(c)`、`setColor(argb)`、`setNumber(n)` | `category`、`color: '#rrggbb'`、`number` |
| `builder.setVisibility(v)`、`setPublicVersion(n)` | `visibility: 'private'`、`publicVersion` |
| `builder.setTimeoutAfter(ms)` | `timeoutAfter` |
| `builder.setProgress(max, progress, indeterminate)` | `progress: { max, progress, indeterminate }` |
| `builder.setStyle(new Notification.BigTextStyle()…)` | `style: { type: 'bigText', … }` |
| `builder.addAction(icon, title, pendingIntent)` | `actions: [{ id, title }]` |
| `builder.setContentIntent(…)`、`setDeleteIntent(…)` | 运行时设好，点了、划掉了派发 `notificationclick`、`notificationclose` |
| `builder.addExtras(bundle)` | `data` |
| `builder.build()` | 不用：`new ANotification()` 就是建好的 |

Java 的 `Notification` 是 `Builder` 一步步设出来的；这里构造时用一个 options 对象写全。

## 参见

- [`NotificationManager`](notification-manager.md)：发通知、取消通知
- [`NotificationChannel`](notification-channel.md)：通知所在的渠道
- [`NotificationEvent`](notification-event.md)：点通知、划掉通知的事件对象
- [发通知](../guides/notifications.md)
