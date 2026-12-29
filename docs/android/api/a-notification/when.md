---
type: reference
native: "android.app.Notification.Builder#setWhen"
---

# `ANotification`：`when` 属性

**`when`** 只读属性是这条通知说的那件事发生的时刻，比如消息是什么时候发来的。`null` 是发出去的那一刻。[`showWhen`](showwhen.md) 是 `true` 时，通知上显示这个时刻。

## 值

一个数，或者 `null`。数是毫秒，从 1970 年 1 月 1 日（UTC）算起，和 `Date.now()` 同一个钟。

- 可读：是。读回构造时写的值，照 `Number()` 转换过。
- 可写：否。给它赋值抛 `TypeError`。
- 默认 `null`：用 [`notify()`](../notification-manager/notify.md) 发出去的那一刻。
- 只有 [`showWhen`](showwhen.md) 是 `true` 时，通知上才显示这个时刻。
- 系统还按它给通知排序。
- 和发出去的时刻不是一回事：发出去的时刻在 [`activeNotifications`](../notification-manager/activenotifications.md) 的 `postTime` 里。

### 写错时

构造时转不成有限的数，抛 `TypeError`：`Failed to construct 'ANotification': options.when must be a finite number, got "today"`。

## 示例

```js
const sentAt = Date.parse('2026-12-09T08:30:00Z');
const n = new ANotification({ channelId: 'chat', contentTitle: '小明', contentText: '早上好', when: sentAt, showWhen: true });
console.log(n.when === sentAt);
```

**结果**：控制台输出 `true`。发出去之后，通知上显示消息发来的时刻。

## 对应的 Android API

`Notification.Builder.setWhen(long)`。Java 不设时是建 `Builder` 的那一刻，这里不设时是 `null`，发出去的那一刻。

## 参见

- [`showWhen`](showwhen.md)：通知上显不显示这个时刻
- [`activeNotifications`](../notification-manager/activenotifications.md)：`postTime` 是发出去的时刻
- [单位](../units.md#时间毫秒与纳秒)：时间的单位
