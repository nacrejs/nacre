---
type: reference
native: "android.app.Notification.Builder#setOnlyAlertOnce"
---

# `ANotification`: `onlyAlertOnce` property

The **`onlyAlertOnce`** read-only property says whether to make a sound, vibrate and pop up again when this notification replaces one that is still showing.

## Value

A boolean.

- Readable: yes. Reads back the value written in the constructor, converted with `Boolean()`.
- Writable: no. Assigning to it throws `TypeError`.
- `false` (default): every [`notify()`](../notification-manager/notify.md), even one that replaces a notification with the same `id` and `tag`, alerts again as the channel's settings say.
- `true`: replacing a notification that is still showing doesn't alert again; only the content is updated. The first time it is posted, it alerts as usual.

Set it to `true` for notifications that keep updating (download progress, a timer); otherwise the phone sounds every time one updates.

## Examples

```js
const manager = application.notificationManager;
for (const done of [20, 60, 100]) {
  manager.notify(7, new ANotification({
    channelId: 'downloads',
    contentTitle: 'Downloading',
    progress: { max: 100, progress: done },
    onlyAlertOnce: true,
  }));
}
```

**Effect**: There is only one notification in the notification shade, and its progress stops at 100. It alerts only the first time it is posted. The `downloads` channel has to be created first, and since Android 13 the app needs the notification permission first.

## Corresponding Android API

`Notification.Builder.setOnlyAlertOnce(boolean)`.

## See also

- [`notify()`](../notification-manager/notify.md): replace a notification with the same `id` and `tag`
- [`progress`](progress.md)
