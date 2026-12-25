---
type: reference
native: "android.app.NotificationManager#cancel"
---

# `NotificationManager`: `cancel()` method

The **`cancel()`** method cancels one of this app's notifications: it disappears from the notification shade.

## Syntax

```
cancel(id)
cancel(id, { tag })
```

### Parameters

**`id`**

The `id` of the notification to cancel: the one passed to [`notify()`](notify.md) when it was posted. A 32-bit integer; other values are converted with `Number()`, then truncated toward zero.

**`options.tag`**

Optional. The `tag` of the notification to cancel, a string; other values are converted to a string with `String()`. Without it, or with `null` or `undefined`, it looks for the one without a tag. If a `tag` was given when posting, give the same `tag` when canceling.

### Return value

None (`undefined`).

- The system removes the notification a little later: when it returns, it may still be in [`activeNotifications`](activenotifications.md), and is gone after a moment. Verified on a Pixel 6 (Android 17).
- It doesn't dispatch [`notificationclose`](../application/notificationclose-event.md): that event is dispatched only when the user swipes the notification away. Verified on a Pixel 6 (Android 17).
- When there is no notification with this `id` and `tag`, it does nothing.

### Exceptions

**`TypeError`**

- No argument: `Failed to execute 'cancel' on 'NotificationManager': 1 argument required, but only 0 present.`
- `id` can't be converted to a finite number: `Failed to execute 'cancel' on 'NotificationManager': id: expected a finite number, got "abc"`
- The second argument isn't an object: `Failed to execute 'cancel' on 'NotificationManager': options must be an object, got "x"`

**`RangeError`**

- `id` is outside the range of a 32-bit integer: `Failed to execute 'cancel' on 'NotificationManager': id must be between -2147483648 and 2147483647, got 2147483648`

## Examples

### Remove the notification after a button is tapped

```js
const manager = application.notificationManager;
application.addEventListener('notificationclick', (e) => {
  if (e.action !== '') manager.cancel(e.id, { tag: e.tag });
});
```

**Effect**: When the user taps any button on a notification, that notification disappears from the notification shade.

## Corresponding Android API

`NotificationManager.cancel(int id)` and `cancel(String tag, int id)`. Java puts `tag` as the first argument; here it is in the options.

## See also

- [`cancelAll()`](cancelall.md): cancel all of them
- [`notify()`](notify.md)
