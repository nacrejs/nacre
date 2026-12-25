---
type: reference
native: "android.app.Notification.Builder#setOngoing"
---

# `ANotification`: `ongoing` property

The **`ongoing`** read-only property says that the notification is about something in progress (a download, an upload, navigation), and the user can't swipe it away.

## Value

A boolean.

- Readable: yes. Reads back the value written in the constructor, converted with `Boolean()`.
- Writable: no. Assigning to it throws `TypeError`.
- `false` (default): the user can swipe it away.
- `true`: the user can't swipe it away, and "Clear all" in the notification shade doesn't clear it either; the app has to [`cancel()`](../notification-manager/cancel.md) it. Since Android 14, the user can still swipe it away in most cases.

When the thing is done (the download finished), `cancel()` the notification, or replace it by posting one with the same `id` whose `ongoing` is `false`.

## Examples

```js
const n = new ANotification({
  channelId: 'downloads',
  contentTitle: 'Downloading report.pdf',
  ongoing: true,
  progress: { max: 100, progress: 40 },
});
console.log(n.ongoing);
```

**Result**: The console prints `true`.

## Corresponding Android API

`Notification.Builder.setOngoing(boolean)`.

## See also

- [`progress`](progress.md): a progress bar
- [`autoCancel`](autocancel.md)
- [`cancel()`](../notification-manager/cancel.md)
