---
type: reference
native: "android.app.Notification.Builder#setVisibility"
---

# `ANotification`: `visibility` property

The **`visibility`** read-only property sets how much of the notification shows on a lock screen protected by a password.

## Value

One of `'public'`, `'private'` or `'secret'`.

| Value | Effect |
| --- | --- |
| `'public'` | The lock screen shows all of the content |
| `'private'` | The lock screen shows only that there is a notification, not its content; when [`publicVersion`](publicversion.md) is given, it shows that instead |
| `'secret'` | The lock screen doesn't show it at all |

- Readable: yes. Reads back the value written in the constructor.
- Writable: no. Assigning to it throws `TypeError`.
- Defaults to `'private'`.
- When the user has set how much of the channel shows on the lock screen in the system settings (the channel's [`lockscreenVisibility`](../notification-channel/lockscreenvisibility.md) isn't `null`), the channel's value is used. How much finally shows on the lock screen also depends on the user's lock screen notification settings.

Use `'public'` for content that doesn't matter if others see it ("A package arrived"). For private content (chat messages, verification codes), use the default `'private'` and give a `publicVersion` without the private parts.

### Invalid values

A value in the constructor that isn't one of these three names (including `null`) throws `TypeError`:

```
TypeError: Failed to construct 'ANotification': options.visibility has no value "hidden"; expected one of: secret / private / public
```

## Examples

```js
const n = new ANotification({ channelId: 'orders', contentTitle: 'Your package arrived', visibility: 'public' });
console.log(n.visibility);
```

**Result**: The console prints `public`.

## Corresponding Android API

`Notification.Builder.setVisibility(int)`. Java's `Notification.VISIBILITY_PUBLIC`, `VISIBILITY_PRIVATE` and `VISIBILITY_SECRET` are `'public'`, `'private'` and `'secret'` here.

## See also

- [`publicVersion`](publicversion.md): the other version shown on the lock screen
- [`NotificationChannel.lockscreenVisibility`](../notification-channel/lockscreenvisibility.md)
