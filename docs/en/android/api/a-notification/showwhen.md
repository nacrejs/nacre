---
type: reference
native: "android.app.Notification.Builder#setShowWhen"
---

# `ANotification`: `showWhen` property

The **`showWhen`** read-only property says whether the notification shows the moment in [`when`](when.md).

## Value

A boolean.

- Readable: yes. Reads back the value written in the constructor, converted with `Boolean()`.
- Writable: no. Assigning to it throws `TypeError`.
- `false` (default): the notification shows no time.
- `true`: the notification shows the moment in `when`; when `when` is `null`, it shows the moment it was posted.

Set it to `true` for notifications where the time something happened matters (chat messages, missed calls).

## Examples

```js
const sentAt = Date.parse('2026-12-09T08:30:00Z');
const n = new ANotification({
  channelId: 'chat',
  contentTitle: 'Alex',
  contentText: 'Good morning',
  when: sentAt,
  showWhen: true,
});
console.log(n.showWhen, n.when === sentAt);
```

**Result**: The console prints `true true`. Once it is posted with [`notify()`](../notification-manager/notify.md), the notification shows when the message was sent.

## Corresponding Android API

`Notification.Builder.setShowWhen(boolean)`. When not given it is `false`, the same as Java's default for apps that target Android 7 or later.

## See also

- [`when`](when.md): which moment is shown
