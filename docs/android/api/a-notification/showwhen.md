---
type: reference
native: "android.app.Notification.Builder#setShowWhen"
---

# `ANotification`：`showWhen` 属性

**`showWhen`** 只读属性表示通知上显不显示 [`when`](when.md) 那个时刻。

## 值

布尔值。

- 可读：是。读回构造时写的值，照 `Boolean()` 转换过。
- 可写：否。给它赋值抛 `TypeError`。
- `false`（默认）：通知上不显示时刻。
- `true`：通知上显示 `when` 那个时刻；`when` 是 `null` 时显示发出去的那一刻。

「什么时候发生的」要紧的通知（聊天消息、未接来电）设成 `true`。

## 示例

```js
const sentAt = Date.parse('2026-12-09T08:30:00Z');
const n = new ANotification({
  channelId: 'chat',
  contentTitle: '小明',
  contentText: '早上好',
  when: sentAt,
  showWhen: true,
});
console.log(n.showWhen, n.when === sentAt);
```

**结果**：控制台输出 `true true`。用 [`notify()`](../notification-manager/notify.md) 发出去之后，通知上显示消息发来的时刻。

## 对应的 Android API

`Notification.Builder.setShowWhen(boolean)`。不给时是 `false`，和 Java 给目标版本是 Android 7 及以上的 App 的默认值一样。

## 参见

- [`when`](when.md)：显示的是哪个时刻
