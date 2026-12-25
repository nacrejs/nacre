---
type: reference
native: "android.app.Notification.Builder#setSubText"
---

# `ANotification`: `subText` property

The **`subText`** read-only property is a short piece of text at the top of the notification, beside the app's name, such as an account name or "3 new messages".

## Value

A string, or `null`.

- Readable: yes. Reads back the value written in the constructor; other values were converted to strings with `String()`.
- Writable: no. Assigning to it throws `TypeError`.
- Defaults to `null`: not shown.

## Examples

```js
const n = new ANotification({ channelId: 'mail', contentTitle: 'New email', subText: 'work@example.com' });
console.log(n.subText);
```

**Result**: The console prints `work@example.com`.

## Corresponding Android API

`Notification.Builder.setSubText(CharSequence)`.

## See also

- [`contentTitle`](contenttitle.md)
- [`contentText`](contenttext.md)
