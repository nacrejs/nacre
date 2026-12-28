---
type: reference
status: partial
---

# `NotificationEvent`

**`NotificationEvent`** 是 `application` 上 [`notificationclick`](notification-manager.md) 和 [`notificationclose`](notification-manager.md) 两个事件的事件对象：用户点了本 App 的一条通知（或者它上面的按钮），或者把它划掉了。它带着是哪一条通知（[`id`](notification-event/id.md)、[`tag`](notification-event/tag.md)）、点的是哪个按钮（[`action`](notification-event/action.md)）、通知的数据（[`data`](notification-event/data.md)）和打开的页面（[`activity`](notification-event/activity.md)）。

**继承关系**：[`Event`](event.md) → `NotificationEvent`

## 构造函数

[`NotificationEvent()`](notification-event/constructor.md)

创建一个 `NotificationEvent`，`id` 必须给。运行时派发这两个事件时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](event-target/dispatchevent.md) 派发到 `application` 上，在测试里模拟一次点击。

## 实例属性

还继承 [`Event`](event.md) 的属性，最常用的是 `type` 和 `target`。下表的属性都是只读的，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`id`](notification-event/id.md) <small>只读</small> | 这条通知的 `id` |
| [`tag`](notification-event/tag.md) <small>只读</small> | 这条通知的 `tag`，没有是 `null` |
| [`action`](notification-event/action.md) <small>只读</small> | 点的按钮的 `id`；点的是通知本身、划掉通知时是空串 |
| [`data`](notification-event/data.md) <small>只读</small> | 这条通知的 `data` |
| [`activity`](notification-event/activity.md) <small>只读</small> | 点通知打开的页面；划掉通知时是 `null` |

这些属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要一个一个读。见[带字段的事件](event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`Application`](application.md) | [`notificationclick`](notification-manager.md) |
| [`Application`](application.md) | [`notificationclose`](notification-manager.md) |

运行时派发的这两个事件不能取消：`cancelable` 是 `false`，`preventDefault()` 不起作用。`target` 是 `application`。

## 示例

```js
application.addEventListener('notificationclick', (e) => {
  console.log(e instanceof NotificationEvent, e.id, e.tag, e.action === '' ? '通知本身' : e.action);
});
application.addEventListener('notificationclose', (e) => {
  console.log('划掉', e.id, e.activity);
});
```

**效果**

- 用户点了 `id` 是 `1`、`tag` 是 `'order'` 的通知：控制台输出 `true 1 order 通知本身`。
- 点了它上面 `id` 是 `'track'` 的按钮：输出 `true 1 order track`。
- 把它划掉：输出 `划掉 1 null`。

## 对应的 Android API

没有对应的 Java 类。点通知时，Java 在打开的页面的 `Intent` 里读自己放进去的 extras；这里运行时把通知的 `id`、`tag`、按钮和数据放进事件对象，`activity` 是收到这个 `Intent` 的页面。划掉通知是 `setDeleteIntent()` 发来的那个 `Intent`。

## 参见

- [`notificationclick`](notification-manager.md)、[`notificationclose`](notification-manager.md)
- [`ANotification`](a-notification.md)：通知的内容
- [发通知](../guides/notifications.md)
