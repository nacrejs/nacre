---
type: reference
native: "android.app.Notification.Builder#setContentText"
---

# `ANotification`：`contentText` 属性

**`contentText`** 只读属性是通知的正文：标题下面的那一行字。

## 值

字符串，或者 `null`。

- 可读：是。读回构造时写的值，别的值照 `String()` 转成了字符串。
- 可写：否。给它赋值抛 `TypeError`。
- 默认 `null`：没有正文。
- 通知收起时正文只显示一行，长的被截掉。要展开之后显示完整的一段，用 [`style`](style.md) 的 `bigText`。

## 示例

```js
const n = new ANotification({ channelId: 'chat', contentTitle: '小明', contentText: '晚上一起吃饭吗？' });
console.log(n.contentText);
```

**结果**：控制台输出 `晚上一起吃饭吗？`。

## 对应的 Android API

`Notification.Builder.setContentText(CharSequence)`。

## 参见

- [`contentTitle`](contenttitle.md)：标题
- [`style`](style.md)：显示完整的长文字
