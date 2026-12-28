---
type: reference
native: "android.app.Notification.Builder#setColor"
---

# `ANotification`：`color` 属性

**`color`** 只读属性是通知的强调色：系统用它画小图标的底色、App 的名字和按钮上的字。

## 值

一个 32 位 ARGB 颜色整数（例如 `Color.BLUE`），或者 `null`。

- 可读：是。读回构造时写的 32 位整数值。
- 可写：否。给它赋值抛 `TypeError`。
- 默认 `null`：用系统的颜色。

### 写错时

构造时写的不是有限数字，抛 `TypeError`：`Failed to construct 'ANotification': options.color must be a finite ARGB color integer, got "#GGG"`。

## 示例

```js
const n = new ANotification({ channelId: 'orders', contentTitle: '订单已发货', color: Color.BLUE });
console.log(n.color === Color.BLUE);
```

**结果**：控制台输出 `true`。

## 对应的 Android API

`Notification.Builder.setColor(int)`，直接传入 32 位 ARGB 整数。

## 参见

- [`Color`](../color.md)
