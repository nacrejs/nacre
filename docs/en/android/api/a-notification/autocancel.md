---
type: reference
native: "android.app.Notification.Builder#setAutoCancel"
---

# `ANotification`: `autoCancel` property

The **`autoCancel`** read-only property says whether the notification disappears from the notification shade on its own after the user taps it.

## Value

A boolean.

- Readable: yes. Reads back the value written in the constructor, converted with `Boolean()`.
- Writable: no. Assigning to it throws `TypeError`.
- `false` (default): the notification stays after it is tapped. The app has to [`cancel()`](../notification-manager/cancel.md) it, or the user swipes it away.
- `true`: the notification disappears after it is tapped.
- Whichever the value, tapping the notification opens the app and dispatches [`notificationclick`](../application/notificationclick-event.md).
- Disappearing on its own doesn't dispatch [`notificationclose`](../application/notificationclose-event.md).
- It covers tapping the notification itself. To make the notification go away after a button on it is tapped, call `cancel()` in `notificationclick`.

Set it to `true` for notifications that tell the user one thing and are done once opened (a new message, an order's status).

## Examples

```js
const n = new ANotification({ channelId: 'chat', contentTitle: 'Alex', contentText: 'Are you there?', autoCancel: true });
console.log(n.autoCancel);
```

**Result**: The console prints `true`. Once posted, when the user taps it, the app opens and the notification disappears from the notification shade.

## Corresponding Android API

`Notification.Builder.setAutoCancel(boolean)`.

## See also

- [`ongoing`](ongoing.md): the user can't swipe it away
- [`cancel()`](../notification-manager/cancel.md)
