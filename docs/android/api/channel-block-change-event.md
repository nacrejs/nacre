---
type: reference
native: "android.app.NotificationManager#ACTION_NOTIFICATION_CHANNEL_BLOCK_STATE_CHANGED"
status: partial
---

# `ChannelBlockChangeEvent`

**`ChannelBlockChangeEvent`** 是 [`NotificationManager`](notification-manager.md) 上 [`channelblockchange`](notification-manager/channelblockchange-event.md) 事件的事件对象：用户在系统设置里关掉或者打开了本 App 的一个通知渠道。它带着是哪个渠道（[`channelId`](channel-block-change-event/channelid.md)）、现在是关着还是开着（[`isBlocked`](channel-block-change-event/isblocked.md)）。

**继承关系**：[`Event`](event.md) → `ChannelBlockChangeEvent`

## 构造函数

[`ChannelBlockChangeEvent()`](channel-block-change-event/constructor.md)

创建一个 `ChannelBlockChangeEvent`，`channelId` 必须给。运行时派发 `channelblockchange` 时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`Event`](event.md) 的属性，最常用的是 `type` 和 `target`。下表的属性都是只读的，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`channelId`](channel-block-change-event/channelid.md) <small>只读</small> | 被关掉或者打开的渠道的 `id` |
| [`isBlocked`](channel-block-change-event/isblocked.md) <small>只读</small> | `true`：关掉了；`false`：打开了 |

这些属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要一个一个读。见[带字段的事件](event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`NotificationManager`](notification-manager.md) | [`channelblockchange`](notification-manager/channelblockchange-event.md) |

运行时派发的 `channelblockchange` 不能取消：`cancelable` 是 `false`，`preventDefault()` 不起作用。`target` 是 `application.notificationManager`。

## 示例

```js
application.notificationManager.addEventListener('channelblockchange', (e) => {
  console.log(e instanceof ChannelBlockChangeEvent, e.channelId, e.isBlocked);
});
```

**效果**：用户在系统设置里关掉了 `orders` 渠道，控制台输出 `true orders true`。

## 对应的 Android API

系统广播 `NotificationManager.ACTION_NOTIFICATION_CHANNEL_BLOCK_STATE_CHANGED` 的 `Intent`：`channelId` 是 extra `EXTRA_NOTIFICATION_CHANNEL_ID`，`isBlocked` 是 extra `EXTRA_BLOCKED_STATE`。

## 参见

- [`channelblockchange`](notification-manager/channelblockchange-event.md)
- [`NotificationChannel`](notification-channel.md)
