---
type: reference
native: "android.app.Notification.Builder#setSmallIcon"
---

# `ANotification`：`smallIcon` 属性

**`smallIcon`** 只读属性是通知的小图标：显示在屏幕顶端的状态栏上，也显示在通知的左上角。

## 值

一个 [`Bitmap`](../bitmap.md)，或者 `null`。

- 可读：是。读回构造时给的那个 `Bitmap`，是同一个对象。
- 可写：否。给它赋值抛 `TypeError`。
- 默认 `null`：用 App 的图标。
- 系统只用图的透明度，不用颜色：不透明的地方画成一种颜色，透明的地方不画。所以小图标要用一张透明底、图形不透明的图。App 的图标一般整块不透明，当小图标用时是一个实心的形状。

### 写错时

构造时给的不是 `Bitmap`，抛 `TypeError`：`Failed to construct 'ANotification': options.smallIcon must be a Bitmap, got Object`。

## 示例

### 用项目里的一张图做小图标

图放在项目的 `assets/images/notification-icon.png`：透明底，图形是白色。

```js
const icon = await AImageDecoder.decodeBitmap('images/notification-icon.png');
const n = new ANotification({ channelId: 'orders', contentTitle: '订单已发货', smallIcon: icon });
console.log(n.smallIcon === icon);
```

**结果**：控制台输出 `true`。发出去之后状态栏上显示这个图形。

## 对应的 Android API

`Notification.Builder.setSmallIcon(Icon)`，这里给的 `Bitmap` 照 `Icon.createWithBitmap()` 交给系统。Java 的 `setSmallIcon(int)` 收 App 里的图片资源，这里没有资源，不给时用 App 的图标。

## 参见

- [`largeIcon`](largeicon.md)：通知右边的大图
- [`AImageDecoder`](../a-image-decoder.md)：把图片文件解码成 `Bitmap`
- [`color`](color.md)：小图标的颜色
