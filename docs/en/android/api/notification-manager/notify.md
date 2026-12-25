---
type: reference
native: "android.app.NotificationManager#notify"
---

# `NotificationManager`: `notify()` method

The **`notify()`** method posts a notification. When a notification with the same `id` and `tag` is still showing, it replaces that one.

## Syntax

```
notify(id, notification)
notify(id, notification, { tag })
```

### Parameters

**`id`**

The notification's ID, a 32-bit integer: -2147483648 to 2147483647. Other values are converted with `Number()`, then truncated toward zero.

**`notification`**

An [`ANotification`](../a-notification.md): the content of the notification, created with [`new ANotification()`](../a-notification/constructor.md). The same `ANotification` can be posted several times.

**`options.tag`**

Optional. A string; other values are converted to a string with `String()`. Without it, or with `null` or `undefined`, there is no tag. Notifications with the same `id` but different `tag`s are two different notifications; see [Notification IDs and tags](../notification-manager.md#notification-ids-and-tags).

### Return value

None (`undefined`).

- The system shows the notification a little later: when it returns, the notification isn't necessarily in [`activeNotifications`](activenotifications.md) yet. On a Pixel 6 (Android 17), it appears in the notification shade and in `activeNotifications` after a moment.
- When a notification with the same `id` and `tag` is still showing, the new one replaces it rather than adding another. Whether it alerts again when replacing is decided by [`onlyAlertOnce`](../a-notification/onlyalertonce.md).
- When the user doesn't let this app show notifications ([`areNotificationsEnabled`](arenotificationsenabled.md) is `false`), it doesn't throw; the notification isn't shown and isn't in `activeNotifications`. Verified on a Pixel 6 (Android 17): from Android 13, this is what happens before the user grants the notification permission.
- When the user has turned off the notification's channel, it likewise doesn't throw and the notification isn't shown.

How a notification shows, and whether it makes a sound, is decided by its channel ([`NotificationChannel`](../notification-channel.md)) together with its own settings.

### Exceptions

**`TypeError`**

- Fewer than two arguments: `Failed to execute 'notify' on 'NotificationManager': 2 arguments required, but only 1 present.`
- `id` can't be converted to a finite number: `Failed to execute 'notify' on 'NotificationManager': id: expected a finite number, got "abc"`
- `notification` isn't an `ANotification`: `Failed to execute 'notify' on 'NotificationManager': expected an ANotification, got Object`
- The third argument isn't an object, for example a string: `Failed to execute 'notify' on 'NotificationManager': options must be an object, got "x"`
- From Android 13, the project's `nacre.config.json` doesn't declare `android.permission.POST_NOTIFICATIONS`: `Failed to execute 'notify' on 'NotificationManager': "android.permission.POST_NOTIFICATIONS" is not declared in the App's manifest; add it to "permissions" in nacre.config.json`. Add this permission to `permissions` and generate the project again; see [Configuring the app](../../guides/project-config.md#declaring-permissions). This isn't checked on Android 11 and 12.

**`RangeError`**

- `id` is outside the range of a 32-bit integer: `Failed to execute 'notify' on 'NotificationManager': id must be between -2147483648 and 2147483647, got 2147483648`

**[`DOMException`](../dom-exception.md)**

- `name` is `'NotFoundError'`: the channel that the `notification`'s [`channelId`](../a-notification/channelid.md) refers to hasn't been created. The message is `notify: there is no channel with id "orders"; create it first`. This exception has no `cause`. Create it first with [`createNotificationChannel()`](createnotificationchannel.md).

All of these are thrown on the spot, and nothing is posted.

## Examples

### Post one, then replace it

```js
const manager = application.notificationManager;
manager.createNotificationChannel(new NotificationChannel({ id: 'downloads', name: 'Downloads', importance: 'low' }));

manager.notify(7, new ANotification({
  channelId: 'downloads',
  contentTitle: 'Downloading',
  progress: { max: 100, progress: 30 },
  onlyAlertOnce: true,
}), { tag: 'report.pdf' });

manager.notify(7, new ANotification({
  channelId: 'downloads',
  contentTitle: 'Download complete',
}), { tag: 'report.pdf' });
```

**Effect**: The notification shade has only one notification, "Download complete": the second `notify()` replaced the first. From Android 13 the notification permission is needed first; see [Posting notifications](../../guides/notifications.md).

### When the channel hasn't been created

```js
const manager = application.notificationManager;
try {
  manager.notify(1, new ANotification({ channelId: 'no-such-channel', contentTitle: 'Hello' }));
} catch (err) {
  if (err instanceof DOMException) console.log(err.name);
}
```

**Result**: The console prints `NotFoundError`.

## Corresponding Android API

`NotificationManager.notify(int id, Notification)` and `notify(String tag, int id, Notification)`. Java puts `tag` as the first argument; here it is in the options. When the channel doesn't exist, Java doesn't report an error and just doesn't post the notification; here `NotFoundError` is thrown. Java's `Notification` is `ANotification` here.

## See also

- [`ANotification`](../a-notification.md): the content of a notification
- [`cancel()`](cancel.md): cancel a notification
- [`activeNotifications`](activenotifications.md): the notifications showing now
- [Posting notifications](../../guides/notifications.md)
