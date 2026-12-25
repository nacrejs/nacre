---
type: reference
native: "android.app.Notification.Builder#setAutoCancel"
---

# `ANotification`：`autoCancel` 属性

**`autoCancel`** 只读属性表示用户点了这条通知之后，它是不是自动从通知栏里消失。

## 值

布尔值。

- 可读：是。读回构造时写的值，照 `Boolean()` 转换过。
- 可写：否。给它赋值抛 `TypeError`。
- `false`（默认）：点了之后通知还在，要 App 自己 [`cancel()`](../notification-manager/cancel.md)，或者用户划掉。
- `true`：点了之后通知消失。
- 不管是哪个值，点通知都会打开 App、派发 [`notificationclick`](../application/notificationclick-event.md)。
- 自动消失不派发 [`notificationclose`](../application/notificationclose-event.md)。
- 它管的是点通知本身。要在点通知上的按钮之后让通知消失，在 `notificationclick` 里调 `cancel()`。

告诉用户一件事、点开就看完了的通知（新消息、订单状态），设成 `true`。

## 示例

```js
const n = new ANotification({ channelId: 'chat', contentTitle: '小明', contentText: '在吗？', autoCancel: true });
console.log(n.autoCancel);
```

**结果**：控制台输出 `true`。发出去之后，用户点了它，App 打开，通知从通知栏里消失。

## 对应的 Android API

`Notification.Builder.setAutoCancel(boolean)`。

## 参见

- [`ongoing`](ongoing.md)：用户不能划掉
- [`cancel()`](../notification-manager/cancel.md)
