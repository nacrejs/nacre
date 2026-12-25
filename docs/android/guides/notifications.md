# 发通知

这一篇讲怎么让 App 发通知：建通知渠道，Android 13 起先请用户同意，发一条通知、更新它、取消它，以及用户点了通知、点了通知上的按钮、把通知划掉时 App 怎么接着做。用到 [`NotificationManager`](../api/notification-manager.md)、[`NotificationChannel`](../api/notification-channel.md)、[`ANotification`](../api/a-notification.md)，和 `application` 上的 [`notificationclick`](../api/application/notificationclick-event.md)、[`notificationclose`](../api/application/notificationclose-event.md) 事件。

几个词：

- **通知栏**：用户从屏幕顶端往下拉出来的列表，一条通知显示在这里。屏幕顶端的**状态栏**上同时出现它的小图标。
- **通知渠道**：App 的一类通知，比如「订单」「聊天消息」「活动」。渠道定下这一类通知出不出声、会不会在屏幕顶端弹出来。用户在系统设置里按渠道开关通知。每条通知都发到一个渠道里。
- Android 的通知类在 JS 里叫 `ANotification`：Web 上已经有一个叫 `Notification` 的接口。

## 推荐的做法

- **在 `main.js` 的顶层建好全部渠道。** 每次启动都建一遍没有问题：已经有了的只更新名字和说明。
- **按用户会想分开关掉的类别分渠道**，重要程度按通知对用户有多要紧来选。渠道建好之后它的设置归用户，App 改不了。
- **在用户要用到通知时请他同意，不在启动时请。** 比如用户下了单、点了「发货时通知我」再请，他知道为什么。
- **`id` 和 `tag` 按内容定。** 同一个订单的通知用同一个 `id` 和 `tag`，状态变了就用新的内容替换它，通知栏里不会堆出好几条。
- **`data` 放编号，不放整份内容。** 点开时按编号去取最新的内容：通知可能过了很久才被点。
- **`notificationclick` 的监听器在 `main.js` 的顶层注册。** 点击到达时没有监听器，这次点击就丢了。

## 第一个通知

先在项目的 `nacre.config.json` 里声明通知权限。Android 13 起发通知要用户同意这个权限，没声明时 [`notify()`](../api/notification-manager/notify.md) 抛 `TypeError`：

```json
{
  "permissions": ["android.permission.POST_NOTIFICATIONS"]
}
```

改了 `permissions` 之后重新生成工程、重新装到手机上，见[配置 App](project-config.md#声明权限)。

然后是 `main.js`。启动时建渠道、注册 `notificationclick`；用户点按钮时，没有通知权限先请用户同意，再发一条通知：

```js
const POST = 'android.permission.POST_NOTIFICATIONS';
const manager = application.notificationManager;
manager.createNotificationChannel(new NotificationChannel({ id: 'orders', name: '订单', importance: 'high' }));

application.addEventListener('notificationclick', (e) => {
  console.log('点了通知', e.id, JSON.stringify(e.data));
});

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const button = new TextView();
  button.text = '发货时通知我';
  button.textSize = 24;
  button.paddingTop = 80;
  button.paddingStart = 24;
  button.addEventListener('click', async () => {
    if (!manager.areNotificationsEnabled) {
      const result = await activity.requestPermissions([POST]);
      if (result[POST] !== 'granted') {
        console.log('用户没有允许通知');
        return;
      }
    }
    manager.notify(1024, new ANotification({
      channelId: 'orders',
      contentTitle: '订单已发货',
      contentText: '订单 A-1024 已经交给快递',
      autoCancel: true,
      data: { order: 'A-1024' },
    }), { tag: 'order' });
  });
  activity.contentView = button;
});
```

**效果**

- 屏幕上显示「发货时通知我」。
- Android 13 起，第一次点它时系统弹出对话框，问要不要允许本 App 发通知。用户允许了，通知栏里出现「订单已发货」，正文是「订单 A-1024 已经交给快递」；用户不允许，控制台输出 `用户没有允许通知`。
- 下拉通知栏，点这条通知：App 回到前台，控制台输出 `点了通知 1024 {"order":"A-1024"}`，通知消失。

下面各节沿用这里的 `POST`、`manager` 和 `orders` 渠道，有几节还用到一个页面 `activity`。单独试某一节时，先写下面几行，再接着写那一节的代码：

```js
const POST = 'android.permission.POST_NOTIFICATIONS';
const manager = application.notificationManager;
manager.createNotificationChannel(new NotificationChannel({ id: 'orders', name: '订单', importance: 'high' }));
const activity = application.activities[0];
if (activity === undefined) throw new Error('还没有页面');
```

## 规划渠道

一个渠道是一类通知。用户在系统设置里看到的是渠道的名字，关掉一个渠道，这一类通知就都不显示了。所以按用户会想分开关掉的类别来分：

```js
manager.createNotificationChannel(new NotificationChannel({
  id: 'chat',
  name: '聊天消息',
  description: '好友和群发来的消息',
  importance: 'high',
}));
manager.createNotificationChannel(new NotificationChannel({
  id: 'promotions',
  name: '活动和优惠',
  importance: 'low',
  showBadge: false,
}));
console.log(manager.notificationChannels.length);
```

**效果**：控制台输出 App 现在有的渠道个数，包括上面建的 `orders`。系统设置里本 App 的通知设置下列出这几个渠道。

重要程度（[`importance`](../api/notification-channel/importance.md)）定下这一类通知有多打扰人：

| 取值 | 效果 |
| --- | --- |
| `'high'` | 出声，并在屏幕顶端弹出来一会儿 |
| `'default'` | 出声，不弹出来 |
| `'low'` | 不出声 |
| `'min'` | 不出声，状态栏上没有图标，在通知栏里排在下面 |

渠道建好之后，重要程度、声音、振动这些设置归用户。App 用同一个 `id` 再建一次，只改得了名字和说明。要换一个渠道的声音，只能用一个新的 `id` 建一个新渠道，再删掉旧的；用旧的 `id` 再建，系统恢复成删之前的设置：

```js
manager.createNotificationChannel(new NotificationChannel({
  id: 'chat-v2',
  name: '聊天消息',
  importance: 'high',
  sound: null,
}));
manager.deleteNotificationChannel('chat');
```

**效果**：系统设置里「聊天消息」变成新的这个渠道，不出声。之后发聊天通知用 `channelId: 'chat-v2'`。

## Android 13 起先请用户同意

从 Android 13 起，发通知要用户同意运行时权限 `android.permission.POST_NOTIFICATIONS`。和别的运行时权限一样，先在 `nacre.config.json` 里声明（见[第一个通知](#第一个通知)），用到时用 [`requestPermissions()`](../api/activity/requestpermissions.md) 请用户同意，见[申请运行时权限](permissions.md)。

- 用户同意之前，[`areNotificationsEnabled`](../api/notification-manager/arenotificationsenabled.md) 是 `false`。这时 `notify()` 不抛异常，但通知不显示。所以发之前先读它，是 `false` 就先请用户同意。
- Android 11、12 没有这个权限，`areNotificationsEnabled` 默认是 `true`。
- 用户可以随时在系统设置里关掉本 App 的通知。页面回到前台时再读一次：

```js
activity.addEventListener('resume', () => {
  console.log('通知', manager.areNotificationsEnabled ? '开着' : '关着');
});
```

**效果**：用户从系统设置里关掉本 App 的通知、再回到 App 时，控制台输出 `通知 关着`。

把「看一看、没有就请用户同意」写成一个函数，发通知之前调：

```js
async function canNotify() {
  if (manager.areNotificationsEnabled) return true;
  const result = await activity.requestPermissions([POST]);
  return result[POST] === 'granted';
}

if (await canNotify()) {
  manager.notify(1, new ANotification({ channelId: 'orders', contentTitle: '你好' }));
}
```

**效果**：有通知权限时直接发；没有时弹出系统的对话框，用户允许了才发。用户拒绝过两次之后系统不再弹对话框，`canNotify()` 直接得到 `false`，见[申请运行时权限](permissions.md#用户拒绝了之后)。

## 更新一条通知

用同一个 `id` 和 `tag` 再 `notify()` 一次，新的内容替换通知栏里的那一条。不停更新的通知设 [`onlyAlertOnce`](../api/a-notification/onlyalertonce.md)，不然每更新一次就提醒一次：

```js
let done = 0;
const timer = setInterval(() => {
  done += 25;
  const finished = done >= 100;
  manager.notify(7, new ANotification({
    channelId: 'orders',
    contentTitle: finished ? '上传完成' : '正在上传',
    progress: finished ? null : { max: 100, progress: done },
    onlyAlertOnce: true,
    ongoing: !finished,
  }), { tag: 'upload' });
  if (finished) clearInterval(timer);
}, 1000);
```

**效果**：通知栏里只有一条通知，进度条每秒往前走一格，4 秒后变成「上传完成」、没有进度条，用户可以划掉它。只在第一次发出去时提醒。

## 用户点了通知

用户点了一条通知，App 打开，回到前台，`application` 上派发 `notificationclick`。事件对象（[`NotificationEvent`](../api/notification-event.md)）上有这条通知的 `id`、`tag`、`data`，和打开的页面 `activity`：

```js
/** @type {WeakMap<Activity, TextView>} */
const titles = new WeakMap();

application.addEventListener('activitycreate', (e) => {
  const title = new TextView();
  title.text = '首页';
  title.textSize = 24;
  title.paddingTop = 80;
  title.paddingStart = 24;
  e.activity.contentView = title;
  titles.set(e.activity, title);
});

application.addEventListener('notificationclick', (e) => {
  if (e.activity === null) return;
  const title = titles.get(e.activity);
  const data = /** @type {{ order?: string } | null} */ (e.data);
  if (title === undefined || data === null || data.order === undefined) return;
  title.text = '订单 ' + data.order;
});
```

**效果**：用户点了 `data` 是 `{ order: 'A-1024' }` 的通知，页面上显示「订单 A-1024」。

点击什么时候到：

| App 当时的情况 | 发生什么 |
| --- | --- |
| 有页面 | 点击交给已经在的那个页面，不新建页面 |
| 进程在，一个页面都没有 | 系统新建一个页面：先派发 `activitycreate`，再派发 `notificationclick` |
| 进程不在 | 系统先启动进程、执行 `main.js`，再像上一行那样新建页面、派发 `notificationclick` |

在 `activitycreate` 里同步把界面建好，在 `notificationclick` 里只做跳转：新页面的 `activitycreate` 一定排在 `notificationclick` 前面，App 开着时点、App 没开时点，用的是同一段代码。

监听器要在 `main.js` 的顶层注册，或者最晚在 `activitycreate` 的回调里注册。点击到达时 `application` 上没有监听器，这次点击就丢了，事件不会补发。

## 加按钮

一条通知上最多 3 个按钮（[`actions`](../api/a-notification/actions.md)）。点按钮也会打开 App、派发 `notificationclick`，事件的 [`action`](../api/notification-event/action.md) 是这个按钮的 `id`；点的是通知本身时 `action` 是空串：

```js
manager.notify(2048, new ANotification({
  channelId: 'orders',
  contentTitle: '订单待确认收货',
  actions: [{ id: 'confirm', title: '确认收货' }],
  data: { order: 'A-2048' },
}), { tag: 'order' });

application.addEventListener('notificationclick', (e) => {
  if (e.action !== 'confirm') return;
  console.log('确认收货', JSON.stringify(e.data));
  manager.cancel(e.id, { tag: e.tag });
});
```

**效果**：通知上有一个「确认收货」按钮。用户点了它，App 打开，控制台输出 `确认收货 {"order":"A-2048"}`，这条通知被取消。点按钮之后通知不会自己消失的情况下，`cancel()` 把它去掉。

## 用户划掉了通知

用户把一条通知划掉，`application` 上派发 `notificationclose`，事件对象和 `notificationclick` 是同一个类，`action` 是空串、`activity` 是 `null`：

```js
application.addEventListener('notificationclose', (e) => {
  console.log('划掉了', e.id, e.tag);
});
```

**效果**：用户在通知栏里把 `id` 是 `1024`、`tag` 是 `'order'` 的通知划掉，控制台输出 `划掉了 1024 order`。

- 只在 App 的进程开着、`application` 上有这个监听器时才派发。进程不在时划掉的，事后不补发。所以不能拿它可靠地记录用户划掉了哪些通知。
- App 自己 `cancel()` 掉的不派发。

## 取消通知

```js
manager.cancel(1024, { tag: 'order' });
manager.cancelAll();
```

**效果**：第一行去掉 `id` 是 `1024`、`tag` 是 `'order'` 的那一条；第二行去掉本 App 的全部通知。都不派发 `notificationclose`。

通知是系统稍后去掉的：刚 `cancel()` 完，[`activeNotifications`](../api/notification-manager/activenotifications.md) 里那一条可能还在，等一会儿再读就没了。`activeNotifications` 列出本 App 现在显示着的通知：

```js
for (const n of manager.activeNotifications) {
  console.log(n.id, n.tag, n.channelId, new Date(n.postTime).toISOString());
}
```

**效果**：每条还显示着的通知输出一行：`id`、`tag`、渠道、发出去的时刻。

## 用户在系统设置里关掉了通知

用户关掉本 App 的整个通知，`notificationManager` 上派发 [`notificationsenabledchange`](../api/notification-manager/notificationsenabledchange-event.md)；只关掉某一个渠道，派发 [`channelblockchange`](../api/notification-manager/channelblockchange-event.md)：

```js
manager.addEventListener('notificationsenabledchange', () => {
  console.log('通知', manager.areNotificationsEnabled ? '打开了' : '关掉了');
});
manager.addEventListener('channelblockchange', (e) => {
  console.log(e.channelId, e.isBlocked ? '被关掉了' : '被打开了');
});
```

**效果**：用户在系统设置里关掉 `orders` 渠道，控制台输出 `orders 被关掉了`。

这两个事件也只在 App 的进程开着时派发。用户改设置时 App 多半在后台，回来时在页面的 `resume` 里读一次 `areNotificationsEnabled` 和 [`getNotificationChannel()`](../api/notification-manager/getnotificationchannel.md)，就不会漏掉。

## 在测试里模拟一次点击

自己构造一个 [`NotificationEvent`](../api/notification-event.md)，派发到 `application` 上。`id` 必须给：

```js
application.dispatchEvent(new NotificationEvent('notificationclick', {
  id: 1024,
  tag: 'order',
  data: { order: 'A-1024' },
  activity,
}));
```

**效果**：`notificationclick` 的监听器当场被调用一次，`e.id` 是 `1024`，`e.activity` 是这个页面。系统那边什么都不发生。

## 参见

- [`NotificationManager`](../api/notification-manager.md)：建渠道、发通知、取消通知
- [`NotificationChannel`](../api/notification-channel.md)：通知渠道
- [`ANotification`](../api/a-notification.md)：一条通知的内容
- [`notificationclick`](../api/application/notificationclick-event.md)、[`notificationclose`](../api/application/notificationclose-event.md)、[`NotificationEvent`](../api/notification-event.md)
- [申请运行时权限](permissions.md)：`requestPermissions()` 的细节
- [配置 App](project-config.md#声明权限)：在 `nacre.config.json` 里声明权限
- [接入远程推送（FCM）](push.md)：通过 `@nacrejs/android-push` 获取 FCM 推送令牌与接收远程消息
