---
type: reference
native: "android.app.Notification.Builder#setPublicVersion"
---

# `ANotification`: `publicVersion` property

The **`publicVersion`** read-only property is another version of the notification shown on the lock screen: content without the private parts. When [`visibility`](visibility.md) is `'private'`, a lock screen protected by a password shows it instead of the notification itself.

## Value

An `ANotification`, or `null`.

- Readable: yes. Reads back the `ANotification` given in the constructor, the same object.
- Writable: no. Assigning to it throws `TypeError`.
- Defaults to `null`: the lock screen shows the notification as `visibility` says, with no other version.
- Only its text, icons and style are used. Its own [`actions`](actions.md) and [`data`](data.md) aren't.
- Its [`channelId`](channelid.md) must be given too; write the same one as the outer notification.

### Invalid values

Anything other than an `ANotification` in the constructor throws `TypeError`: `Failed to construct 'ANotification': options.publicVersion must be an ANotification, got Object`.

## Examples

### Hide chat content on the lock screen

```js
const n = new ANotification({
  channelId: 'chat',
  contentTitle: 'Alex',
  contentText: 'My new password is...',
  visibility: 'private',
  publicVersion: new ANotification({ channelId: 'chat', contentTitle: 'New message', contentText: 'Unlock to view' }),
});
console.log(n.publicVersion?.contentTitle);
```

**Result**: The console prints `New message`. On the lock screen the notification shows "New message / Unlock to view"; after unlocking, it shows the original content.

## Corresponding Android API

`Notification.Builder.setPublicVersion(Notification)`.

## See also

- [`visibility`](visibility.md)
- [`NotificationChannel.lockscreenVisibility`](../notification-channel/lockscreenvisibility.md)
