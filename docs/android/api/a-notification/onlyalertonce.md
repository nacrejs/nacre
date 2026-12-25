---
type: reference
native: "android.app.Notification.Builder#setOnlyAlertOnce"
---

# `ANotification`：`onlyAlertOnce` 属性

**`onlyAlertOnce`** 只读属性表示用这条通知替换一条还显示着的通知时，要不要再出声、振动、弹出来一次。

## 值

布尔值。

- 可读：是。读回构造时写的值，照 `Boolean()` 转换过。
- 可写：否。给它赋值抛 `TypeError`。
- `false`（默认）：每次 [`notify()`](../notification-manager/notify.md)，哪怕是替换同一个 `id` 和 `tag` 的通知，都按渠道的设置再提醒一次。
- `true`：替换一条还显示着的通知时不再提醒，只更新内容。第一次发出去时照常提醒。

不停更新的通知（下载进度、计时）设成 `true`，不然每更新一次手机就响一次。

## 示例

```js
const manager = application.notificationManager;
for (const done of [20, 60, 100]) {
  manager.notify(7, new ANotification({
    channelId: 'downloads',
    contentTitle: '正在下载',
    progress: { max: 100, progress: done },
    onlyAlertOnce: true,
  }));
}
```

**效果**：通知栏里只有一条，进度停在 100。只在第一次发出去时提醒。`downloads` 渠道要先建好，Android 13 起要先有通知权限。

## 对应的 Android API

`Notification.Builder.setOnlyAlertOnce(boolean)`。

## 参见

- [`notify()`](../notification-manager/notify.md)：替换同一个 `id` 和 `tag` 的通知
- [`progress`](progress.md)
