---
type: reference
native: "android.app.Notification.Builder#setLargeIcon"
---

# `ANotification`：`largeIcon` 属性

**`largeIcon`** 只读属性是通知右边的一张大图，比如发消息的人的头像、商品的图。

## 值

一个 [`Bitmap`](../bitmap.md)，或者 `null`。

- 可读：是。读回构造时给的那个 `Bitmap`，是同一个对象。
- 可写：否。给它赋值抛 `TypeError`。
- 默认 `null`：没有大图。

### 写错时

构造时给的不是 `Bitmap`，抛 `TypeError`：`Failed to construct 'ANotification': options.largeIcon must be a Bitmap, got Object`。

## 示例

```js
const avatar = await AImageDecoder.decodeBitmap('images/avatar.png', { targetSize: { width: 128, height: 128 } });
const n = new ANotification({ channelId: 'chat', contentTitle: '小明', contentText: '在吗？', largeIcon: avatar });
console.log(n.largeIcon?.width);
```

**结果**：控制台输出 `128`。图放在项目的 `assets/images/avatar.png`。

## 对应的 Android API

`Notification.Builder.setLargeIcon(Bitmap)`。

## 参见

- [`smallIcon`](smallicon.md)
- [`style`](style.md)：展开之后显示一张大图
- [`AImageDecoder`](../a-image-decoder.md)
