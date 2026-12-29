---
type: reference
---

# `NotificationEvent`：`action` 属性

**`action`** 只读属性说明用户点的是通知上的哪个按钮：按钮的 `id`。点的是通知本身时是空串。

## 值

字符串。

- 只读。给它赋值抛 `TypeError`。
- `notificationclick`：点的是通知上的按钮时，是这个按钮在 [`actions`](../a-notification/actions.md) 里的 `id`；点的是通知本身时是空串 `''`。在 Pixel 6（Android 17）上验证过。
- `notificationclose`：总是空串。
- 自己用 [`new NotificationEvent()`](constructor.md) 建的，是构造时给的值，不给是空串。

## 示例

```js
application.addEventListener('notificationclick', (e) => {
  switch (e.action) {
    case '':
      console.log('打开通知');
      break;
    case 'reply':
      console.log('回复');
      break;
    default:
      console.log('别的按钮', e.action);
  }
});
```

**效果**：用户点了通知本身，控制台输出 `打开通知`；点了 `id` 是 `'reply'` 的按钮，输出 `回复`。

## 对应的 Android API

Java 给每个按钮一个 `PendingIntent`（`Notification.Builder.addAction()` 的第三个参数），在打开的页面里按 `Intent` 分辨点的是哪个。这里运行时把按钮的 `id` 放在这个属性上。

## 参见

- [`ANotification.actions`](../a-notification/actions.md)
- [`notificationclick`](../notification-manager.md)
