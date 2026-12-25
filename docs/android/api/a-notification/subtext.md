---
type: reference
native: "android.app.Notification.Builder#setSubText"
---

# `ANotification`：`subText` 属性

**`subText`** 只读属性是通知顶上、App 名字旁边的一小段文字，比如账号名、「3 条新消息」。

## 值

字符串，或者 `null`。

- 可读：是。读回构造时写的值，别的值照 `String()` 转成了字符串。
- 可写：否。给它赋值抛 `TypeError`。
- 默认 `null`：不显示。

## 示例

```js
const n = new ANotification({ channelId: 'mail', contentTitle: '新邮件', subText: 'work@example.com' });
console.log(n.subText);
```

**结果**：控制台输出 `work@example.com`。

## 对应的 Android API

`Notification.Builder.setSubText(CharSequence)`。

## 参见

- [`contentTitle`](contenttitle.md)
- [`contentText`](contenttext.md)
