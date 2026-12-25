---
type: reference
native: "android.app.Notification.Builder#setPublicVersion"
---

# `ANotification`：`publicVersion` 属性

**`publicVersion`** 只读属性是这条通知在锁屏上显示的另一份：不带隐私的内容。[`visibility`](visibility.md) 是 `'private'` 时，设了密码的锁屏上显示它，不显示这一条本身。

## 值

一个 `ANotification`，或者 `null`。

- 可读：是。读回构造时给的那个 `ANotification`，是同一个对象。
- 可写：否。给它赋值抛 `TypeError`。
- 默认 `null`：锁屏上照 `visibility` 显示，没有另一份。
- 只用它的文字、图标和样式。它自己的 [`actions`](actions.md)、[`data`](data.md) 不用。
- 它的 [`channelId`](channelid.md) 也必须给，写和外面这一条一样的。

### 写错时

构造时给的不是 `ANotification`，抛 `TypeError`：`Failed to construct 'ANotification': options.publicVersion must be an ANotification, got Object`。

## 示例

### 锁屏上不显示聊天内容

```js
const n = new ANotification({
  channelId: 'chat',
  contentTitle: '小明',
  contentText: '我的新密码是……',
  visibility: 'private',
  publicVersion: new ANotification({ channelId: 'chat', contentTitle: '新消息', contentText: '解锁后查看' }),
});
console.log(n.publicVersion?.contentTitle);
```

**结果**：控制台输出 `新消息`。锁屏上这条通知显示「新消息 / 解锁后查看」，解锁后显示原来的内容。

## 对应的 Android API

`Notification.Builder.setPublicVersion(Notification)`。

## 参见

- [`visibility`](visibility.md)
- [`NotificationChannel.lockscreenVisibility`](../notification-channel/lockscreenvisibility.md)
