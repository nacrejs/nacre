---
type: reference
native: "android.app.NotificationManager#cancelAll"
---

# `NotificationManager`: `cancelAll()` method

The **`cancelAll()`** method cancels all of this app's notifications: they all disappear from the notification shade. Other apps' notifications aren't affected.

## Syntax

```
cancelAll()
```

### Parameters

None.

### Return value

None (`undefined`).

- The system removes the notifications a little later: when it returns, some may still be in [`activeNotifications`](activenotifications.md), and it is empty after a moment. Verified on a Pixel 6 (Android 17).
- It doesn't dispatch [`notificationclose`](../notification-manager.md). Verified on a Pixel 6 (Android 17).
- Channels aren't affected; they are still there.

### Exceptions

None.

## Examples

### Clear all notifications when the user signs out

```js
const manager = application.notificationManager;
function signOut() {
  manager.cancelAll();
  console.log('All notifications cleared');
}
signOut();
```

**Effect**: All of this app's notifications disappear from the notification shade, and the console prints `All notifications cleared`.

## Corresponding Android API

`NotificationManager.cancelAll()`.

## See also

- [`cancel()`](cancel.md): cancel one
- [`activeNotifications`](activenotifications.md)
