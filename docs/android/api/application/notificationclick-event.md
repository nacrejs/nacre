---
type: reference
native: "android.app.Notification.Builder#setContentIntent"
---

# `Application`：`notificationclick` 事件

**`notificationclick`** 事件在用户点了本 App 的一条通知、或者通知上的一个按钮时派发。点了之后 App 打开，回到前台。

## 语法

```
application.addEventListener('notificationclick', (event) => { })
```

## 事件对象

[`NotificationEvent`](../notification-event.md)：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| [`id`](../notification-event/id.md) | 数 | 这条通知的 `id`，发的时候传给 [`notify()`](../notification-manager/notify.md) 的那个 |
| [`tag`](../notification-event/tag.md) | 字符串或 `null` | 这条通知的 `tag`，没给是 `null` |
| [`action`](../notification-event/action.md) | 字符串 | 点的是按钮时是按钮的 `id`；点的是通知本身时是空串 `''` |
| [`data`](../notification-event/data.md) | 任意 | 这条通知的 [`data`](../a-notification/data.md)，没给是 `null` |
| [`activity`](../notification-event/activity.md) | [`Activity`](../activity.md) | 这次点击打开的页面 |

`target` 是 `application`。`cancelable` 是 `false`。

## 什么时候派发

用户在通知栏里点了一条通知，或者点了通知上的一个按钮（[`actions`](../a-notification/actions.md) 里的一个）。

| App 当时的情况 | 发生什么 |
| --- | --- |
| 有页面 | 点击交给已经在的那个页面，不新建页面。`activity` 是这个页面 |
| 进程在，一个页面都没有 | 系统新建一个页面：先派发 [`activitycreate`](activitycreate-event.md)，再派发 `notificationclick`，`activity` 是新页面 |
| 进程不在 | 系统先启动进程、执行 `main.js`，再像上一行那样新建页面、派发 `notificationclick` |

第一行在 Pixel 6（Android 17）上验证过：点通知本身、点通知上的按钮都收到了这个事件，`id`、`tag`、`action`、`data` 是发通知时给的。

- 每次点击派发一次。
- 在稍后派发，不在用户点的那一刻。`activitycreate` 的回调里注册的监听器也收得到新页面带来的这一次点击。
- **点击到达时 `application` 上没有监听器，这次点击就丢了**，事件不会补发。所以监听器在 `main.js` 的顶层注册，或者最晚在 `activitycreate` 的回调里注册。
- 系统把页面重建出来时（比如进程被结束之后从最近任务回来），不算一次新的点击，不派发。
- 在页面上监听 `notificationclick` 不报错，但它是一个自定义事件，永远不会派发。只在 `application` 上监听。

点了之后通知还在不在：

- 通知本身：[`autoCancel`](../a-notification/autocancel.md) 是 `false`（默认）时还在，在 Pixel 6（Android 17）上验证过；是 `true` 时消失。
- 按钮：要让通知在点了按钮之后消失，在监听器里调 [`cancel()`](../notification-manager/cancel.md)，见下面的示例。

## 示例

```js
const manager = application.notificationManager;

application.addEventListener('notificationclick', (e) => {
  if (e.action === 'archive') {
    console.log('归档', e.id);
    manager.cancel(e.id, { tag: e.tag });
    return;
  }
  console.log('打开', e.id, e.tag, JSON.stringify(e.data));
});
```

**效果**

- 用户点了一条 `id` 是 `1`、`tag` 是 `'order'`、`data` 是 `{ order: 'A-1024' }` 的通知：App 回到前台，控制台输出 `打开 1 order {"order":"A-1024"}`。
- 用户点了这条通知上 `id` 是 `'archive'` 的按钮：控制台输出 `归档 1`，通知从通知栏里消失。

在测试里不用真的点，可以自己派发一个 [`NotificationEvent`](../notification-event.md)，见 [`NotificationEvent()`](../notification-event/constructor.md)。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `builder.setContentIntent(PendingIntent.getActivity(…))` | 运行时自己设好，不用写。点了派发 `notificationclick`，`action` 是 `''` |
| `builder.addAction(icon, title, pendingIntent)` | `actions: [{ id, title }]`。点了派发 `notificationclick`，`action` 是这个 `id` |
| 页面建好时读 `getIntent()` 的 extras | `notificationclick`，在 `activitycreate` 之后派发 |
| `onNewIntent(intent)` 里读 extras | `notificationclick` |

## 参见

- [`NotificationEvent`](../notification-event.md)
- [`notificationclose`](notificationclose-event.md)：用户划掉了一条通知
- [`NotificationManager`](../notification-manager.md)
- [发通知](../../guides/notifications.md)
