---
type: reference
native: "android.app.Notification.Builder#setStyle"
---

# `ANotification`：`style` 属性

**`style`** 只读属性是通知展开之后的样子：显示一整段长文字、一张大图，或者几行列表。用户在通知上往下拉，通知就展开。`null` 是没有展开的样子。

## 值

一个冻结的对象，或者 `null`。对象是下面三种之一，`type` 说明是哪种：

| `type` | 还有的成员 | 展开之后 |
| --- | --- | --- |
| `'bigText'` | `bigText`：字符串 | 显示完整的一段文字，不截成一行 |
| `'bigPicture'` | `bigPicture`：一个 [`Bitmap`](../bitmap.md) | 显示一张大图 |
| `'inbox'` | `lines`：字符串的冻结数组 | 一行一条地显示几行文字，比如几封邮件的标题 |

三种都还有两个成员：

| 成员 | 类型 | 意思 |
| --- | --- | --- |
| `bigContentTitle` | 字符串或 `null` | 展开之后的标题，代替 [`contentTitle`](contenttitle.md) |
| `summaryText` | 字符串或 `null` | 展开之后底下的一行文字 |

- 可读：是。读回构造时写的值：文字照 `String()` 转成字符串，没给的 `bigContentTitle`、`summaryText` 是 `null`，`bigPicture` 是给的那个 `Bitmap`。对象里只有上面这些成员，写了别的不保留。同一个 `ANotification` 每次读到同一个对象。
- 可写：否。给它赋值抛 `TypeError`；对象和 `lines` 是冻结的，不能改。
- 默认 `null`：通知展开之后和收起时一样。

### 写错时

构造时写错，抛 `TypeError`：

- 不是对象：`Failed to construct 'ANotification': options.style must be an object, got "bigText"`
- `type` 不是那三种之一：`Failed to construct 'ANotification': options.style.type has no value "media"; expected one of: bigText / bigPicture / inbox`
- `bigPicture` 样式没给图：`Failed to construct 'ANotification': options.style.bigPicture is required`
- `bigPicture` 不是 `Bitmap`：`Failed to construct 'ANotification': options.style.bigPicture must be a Bitmap, got Object`
- `inbox` 样式的 `lines` 不是数组：`Failed to construct 'ANotification': options.style.lines must be an array of strings, got undefined`

## 示例

### 长文字

```js
const n = new ANotification({
  channelId: 'news',
  contentTitle: '系统维护通知',
  contentText: '今晚 23:00 到明早 6:00 停服维护',
  style: {
    type: 'bigText',
    bigText: '今晚 23:00 到明早 6:00 停服维护。维护期间不能下单和付款，已经下的订单不受影响。',
  },
});
console.log(n.style?.type);
```

**结果**：控制台输出 `bigText`。通知收起时只显示 `contentText` 一行，展开之后显示完整的 `bigText`。

### 几行列表

```js
const n = new ANotification({
  channelId: 'mail',
  contentTitle: '3 封新邮件',
  style: { type: 'inbox', lines: ['周报', '会议纪要', '发票'], summaryText: 'work@example.com' },
});
const style = n.style;
if (style !== null && style.type === 'inbox') console.log(style.lines.join(' / '));
```

**结果**：控制台输出 `周报 / 会议纪要 / 发票`。

### 大图

```js
const photo = await AImageDecoder.decodeBitmap('images/package.jpg', { targetSize: { width: 1024, height: 512 } });
const n = new ANotification({
  channelId: 'orders',
  contentTitle: '包裹放在门口了',
  style: { type: 'bigPicture', bigPicture: photo, summaryText: '快递员拍的照片' },
});
console.log(n.style?.type);
```

**结果**：控制台输出 `bigPicture`。展开之后显示这张照片。图放在项目的 `assets/images/package.jpg`。

## 对应的 Android API

`Notification.Builder.setStyle(Notification.Style)`：

| Java | JS |
| --- | --- |
| `new Notification.BigTextStyle().bigText(t)` | `{ type: 'bigText', bigText: t }` |
| `new Notification.BigPictureStyle().bigPicture(b)` | `{ type: 'bigPicture', bigPicture: b }` |
| `new Notification.InboxStyle().addLine(a).addLine(b)` | `{ type: 'inbox', lines: [a, b] }` |
| `style.setBigContentTitle(t)` | `bigContentTitle: t` |
| `style.setSummaryText(t)` | `summaryText: t` |

## 参见

- [`contentTitle`](contenttitle.md)、[`contentText`](contenttext.md)
- [`largeIcon`](largeicon.md)：收起时右边的小图
- [`AImageDecoder`](../a-image-decoder.md)：把图片文件解码成 `Bitmap`
