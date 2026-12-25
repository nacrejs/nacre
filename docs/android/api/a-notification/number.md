---
type: reference
native: "android.app.Notification.Builder#setNumber"
---

# `ANotification`：`number` 属性

**`number`** 只读属性是这一条通知代表几件事，比如「5 条新消息」合成一条通知时写 `5`。有的桌面程序在长按 App 图标时显示这个数。

## 值

一个 32 位整数：-2147483648 到 2147483647。

- 可读：是。读回构造时写的值：照 `Number()` 转换、向零取整之后的。
- 可写：否。给它赋值抛 `TypeError`。
- 默认 `0`。
- 显示在哪里、怎么显示，看桌面程序。

### 写错时

构造时写错，抛异常：

- 转不成有限的数：`TypeError: Failed to construct 'ANotification': options.number: expected a finite number, got "x"`
- 超出 32 位整数的范围：`RangeError: Failed to construct 'ANotification': options.number must be between -2147483648 and 2147483647, got 2147483648`

## 示例

```js
const n = new ANotification({ channelId: 'chat', contentTitle: '5 条新消息', number: 5 });
console.log(n.number);
```

**结果**：控制台输出 `5`。

## 对应的 Android API

`Notification.Builder.setNumber(int)`。

## 参见

- [`NotificationChannel.showBadge`](../notification-channel/showbadge.md)：图标上的通知圆点
