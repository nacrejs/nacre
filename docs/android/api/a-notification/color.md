---
type: reference
native: "android.app.Notification.Builder#setColor"
---

# `ANotification`：`color` 属性

**`color`** 只读属性是通知的强调色：系统用它画小图标的底色、App 的名字和按钮上的字。

## 值

一个[颜色](../colors.md)字符串，或者 `null`。

- 可读：是。读回构造时写的字符串，原样：写 `'#1A73E8'` 读回 `'#1A73E8'`。
- 可写：否。给它赋值抛 `TypeError`。
- 默认 `null`：用系统的颜色。

### 写错时

构造时写的不是合法的颜色，抛 `TypeError`：`Failed to construct 'ANotification': options.color: "#GGG" is not a valid color`。能写哪些颜色见[颜色](../colors.md)。

## 示例

```js
const n = new ANotification({ channelId: 'orders', contentTitle: '订单已发货', color: '#1A73E8' });
console.log(n.color);
```

**结果**：控制台输出 `#1A73E8`。

## 对应的 Android API

`Notification.Builder.setColor(int)`。Java 的颜色是 ARGB 整数，这里是 CSS 写法的字符串，见[颜色](../colors.md)。

## 参见

- [颜色](../colors.md)
