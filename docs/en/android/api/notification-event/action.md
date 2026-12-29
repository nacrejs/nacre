---
type: reference
---

# `NotificationEvent`: `action` property

The **`action`** read-only property tells which button on the notification the user tapped: the button's `id`. It is an empty string when the notification itself was tapped.

## Value

A string.

- Read-only. Assigning to it throws `TypeError`.
- `notificationclick`: when a button on the notification was tapped, it is that button's `id` in [`actions`](../a-notification/actions.md); when the notification itself was tapped, it is an empty string `''`. Verified on a Pixel 6 (Android 17).
- `notificationclose`: always an empty string.
- For one you created with [`new NotificationEvent()`](constructor.md), it is the value given to the constructor; an empty string if omitted.

## Examples

```js
application.addEventListener('notificationclick', (e) => {
  switch (e.action) {
    case '':
      console.log('Opened the notification');
      break;
    case 'reply':
      console.log('Reply');
      break;
    default:
      console.log('Another button', e.action);
  }
});
```

**Effect**: When the user taps the notification itself, the console prints `Opened the notification`; when the user taps the button whose `id` is `'reply'`, it prints `Reply`.

## Corresponding Android API

Java gives each button a `PendingIntent` (the third argument of `Notification.Builder.addAction()`), and tells which one was tapped from the `Intent` in the activity that was opened. Here the runtime puts the button's `id` on this property.

## See also

- [`ANotification.actions`](../a-notification/actions.md)
- [`notificationclick`](../notification-manager.md)
