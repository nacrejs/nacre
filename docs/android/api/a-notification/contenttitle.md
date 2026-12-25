---
type: reference
native: "android.app.Notification.Builder#setContentTitle"
---

# `ANotification`：`contentTitle` 属性

**`contentTitle`** 只读属性是通知的标题：通知上加粗的第一行。

## 值

字符串，或者 `null`。

- 可读：是。读回构造时写的值，别的值照 `String()` 转成了字符串。
- 可写：否。给它赋值抛 `TypeError`。
- 默认 `null`：没有标题。
- 在 Pixel 6（Android 17）上，标题显示在通知栏里的这条通知上。
- 展开之后的标题可以用 [`style`](style.md) 的 `bigContentTitle` 换掉。

## 示例

```js
const n = new ANotification({ channelId: 'orders', contentTitle: '订单已发货', contentText: '订单 A-1024 已经交给快递' });
console.log(n.contentTitle);
```

**结果**：控制台输出 `订单已发货`。

## 对应的 Android API

`Notification.Builder.setContentTitle(CharSequence)`。

## 参见

- [`contentText`](contenttext.md)：正文
- [`subText`](subtext.md)
