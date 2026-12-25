---
type: reference
native: "android.app.Notification.Builder#setOngoing"
---

# `ANotification`：`ongoing` 属性

**`ongoing`** 只读属性表示这条通知说的是一件正在进行的事（下载、上传、导航），用户不能把它划掉。

## 值

布尔值。

- 可读：是。读回构造时写的值，照 `Boolean()` 转换过。
- 可写：否。给它赋值抛 `TypeError`。
- `false`（默认）：用户可以划掉。
- `true`：用户划不掉，通知栏里的「全部清除」也清不掉，要 App 自己 [`cancel()`](../notification-manager/cancel.md)。从 Android 14 起，用户在多数情况下还是能把它划掉。

事情做完了（下载完了）就 `cancel()` 它，或者用同一个 `id` 发一条 `ongoing` 是 `false` 的替换它。

## 示例

```js
const n = new ANotification({
  channelId: 'downloads',
  contentTitle: '正在下载 report.pdf',
  ongoing: true,
  progress: { max: 100, progress: 40 },
});
console.log(n.ongoing);
```

**结果**：控制台输出 `true`。

## 对应的 Android API

`Notification.Builder.setOngoing(boolean)`。

## 参见

- [`progress`](progress.md)：进度条
- [`autoCancel`](autocancel.md)
- [`cancel()`](../notification-manager/cancel.md)
