---
type: reference
native: "android.app.Notification.Builder#addAction"
---

# `ANotification`：`actions` 属性

**`actions`** 只读属性是通知上的按钮，最多 3 个。用户点了一个按钮，App 打开，`application` 上派发 [`notificationclick`](../application/notificationclick-event.md)，事件的 [`action`](../notification-event/action.md) 是这个按钮的 `id`。

## 值

一个冻结的数组，0 到 3 项。每项是一个冻结的对象，有两个成员：

| 成员 | 类型 | 意思 |
| --- | --- | --- |
| `id` | 字符串，不是空串 | 点了之后事件里的 `action`，App 用它分辨点的是哪个按钮 |
| `title` | 字符串，不是空串 | 按钮上的字 |

- 可读：是。读回构造时写的值：`id`、`title` 照 `String()` 转成了字符串，按给的顺序。同一个 `ANotification` 每次读到同一个数组。
- 可写：否。给它赋值抛 `TypeError`；数组和每一项都是冻结的。
- 默认空数组：没有按钮。
- 点按钮和点通知本身一样会打开 App：按钮上显示 `title`，点了收到 `action` 是这个 `id` 的 `notificationclick`。
- 要在点按钮之后让通知消失，在 `notificationclick` 里调 [`cancel()`](../notification-manager/cancel.md)。

### 写错时

构造时写错，抛异常：

- 不是数组：`TypeError: Failed to construct 'ANotification': options.actions must be an array, got "reply"`
- 某一项不是对象：`TypeError: Failed to construct 'ANotification': an action must be an object, got "reply"`
- 某一项没给 `id`：`TypeError: Failed to construct 'ANotification': action.id is required`；`id` 是空串：`TypeError: Failed to construct 'ANotification': action.id is empty`。`title` 同样。
- 超过 3 个：`RangeError: Failed to construct 'ANotification': at most 3 actions, got 4`

## 示例

### 两个按钮

```js
const manager = application.notificationManager;
const n = new ANotification({
  channelId: 'orders',
  contentTitle: '订单待确认收货',
  actions: [
    { id: 'confirm', title: '确认收货' },
    { id: 'later', title: '稍后' },
  ],
  data: { order: 'A-1024' },
});
console.log(n.actions.map((a) => a.title).join(', '));

application.addEventListener('notificationclick', (e) => {
  if (e.action === 'confirm') console.log('确认收货', JSON.stringify(e.data));
  if (e.action !== '') manager.cancel(e.id, { tag: e.tag });
});
```

**结果**：控制台输出 `确认收货, 稍后`。发出去之后，用户点「确认收货」：App 打开，控制台输出 `确认收货 {"order":"A-1024"}`，通知消失。

确认收货这类操作要不要再让用户在 App 里确认一次，由 App 自己定：点按钮会打开 App，界面就在眼前。

## 对应的 Android API

`Notification.Builder.addAction(Icon, CharSequence title, PendingIntent)`，加几个调几次。这里给 `id` 和 `title`，点了之后打开 App 的意图由运行时设好，`id` 带回到事件的 `action` 里。按钮的图标在这里不接。

## 参见

- [`notificationclick`](../application/notificationclick-event.md)
- [`NotificationEvent.action`](../notification-event/action.md)
