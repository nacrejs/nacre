---
type: reference
native: "android.app.Notification.Builder#setTimeoutAfter"
---

# `ANotification`：`timeoutAfter` 属性

**`timeoutAfter`** 只读属性是这条通知发出去之后过多久自动消失，毫秒。`null` 是不自动消失。

## 值

一个不小于 1 的整数（毫秒），或者 `null`。

- 可读：是。读回构造时写的值：照 `Number()` 转换、向零取整之后的。
- 可写：否。给它赋值抛 `TypeError`。
- 默认 `null`：一直显示，直到用户划掉、点掉，或者 App 取消。
- 到时间还显示着的，系统把它去掉。

过了时间就没意义的通知（验证码、限时活动）给一个时长。

### 写错时

构造时写错，抛异常：

- 转不成有限的数：`TypeError: Failed to construct 'ANotification': options.timeoutAfter: expected a finite number, got "x"`
- 小于 1：`RangeError: Failed to construct 'ANotification': options.timeoutAfter must be between 1 and 9007199254740991, got 0`

## 示例

### 验证码 5 分钟后消失

```js
const n = new ANotification({
  channelId: 'security',
  contentTitle: '验证码 123456',
  timeoutAfter: 5 * 60 * 1000,
});
console.log(n.timeoutAfter);
```

**结果**：控制台输出 `300000`。发出去 5 分钟后，还在的这条通知自动消失。

## 对应的 Android API

`Notification.Builder.setTimeoutAfter(long)`。

## 参见

- [`cancel()`](../notification-manager/cancel.md)：App 自己取消
