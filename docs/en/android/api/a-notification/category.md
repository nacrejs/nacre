---
type: reference
native: "android.app.Notification.Builder#setCategory"
---

# `ANotification`: `category` property

The **`category`** read-only property is the notification's category: a message, an email, an alarm, a reminder, and so on. The system sorts notifications by category, and Do Not Disturb also decides by category whether to let them through.

## Value

A string, or `null`.

- Readable: yes. Reads back the value written in the constructor; other values were converted to strings with `String()`.
- Writable: no. Assigning to it throws `TypeError`.
- Defaults to `null`: no category.
- Write a category name defined by Android. The system knows these:

| Value | Category | Java constant |
| --- | --- | --- |
| `'msg'` | A message sent directly to the user | `CATEGORY_MESSAGE` |
| `'email'` | An email | `CATEGORY_EMAIL` |
| `'call'` | An incoming call | `CATEGORY_CALL` |
| `'alarm'` | An alarm or timer | `CATEGORY_ALARM` |
| `'reminder'` | A reminder the user set | `CATEGORY_REMINDER` |
| `'event'` | A calendar event | `CATEGORY_EVENT` |
| `'progress'` | The progress of an operation in progress | `CATEGORY_PROGRESS` |
| `'social'` | A social network update | `CATEGORY_SOCIAL` |
| `'promo'` | A promotion or advertisement | `CATEGORY_PROMO` |
| `'recommendation'` | Recommended content | `CATEGORY_RECOMMENDATION` |
| `'status'` | Ongoing information about the device or a situation | `CATEGORY_STATUS` |
| `'transport'` | Media playback controls | `CATEGORY_TRANSPORT` |
| `'navigation'` | Navigation | `CATEGORY_NAVIGATION` |
| `'err'` | An error | `CATEGORY_ERROR` |

- Writing another string doesn't throw; it reads back as written.

## Examples

```js
const n = new ANotification({ channelId: 'chat', contentTitle: 'Alex', contentText: 'Are you there?', category: 'msg' });
console.log(n.category);
```

**Result**: The console prints `msg`.

## Corresponding Android API

`Notification.Builder.setCategory(String)`. The values are the strings of constants such as `Notification.CATEGORY_MESSAGE`, written as is.

## See also

- [`NotificationChannel.bypassDnd`](../notification-channel/bypassdnd.md): the user lets this channel alert even in Do Not Disturb
