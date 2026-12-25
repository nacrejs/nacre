---
type: reference
native: "android.app.Notification.Builder#setContentText"
---

# `ANotification`: `contentText` property

The **`contentText`** read-only property is the notification's text: the line below the title.

## Value

A string, or `null`.

- Readable: yes. Reads back the value written in the constructor; other values were converted to strings with `String()`.
- Writable: no. Assigning to it throws `TypeError`.
- Defaults to `null`: no text.
- When the notification is collapsed, the text shows on a single line and long text is cut off. To show the whole piece of text when expanded, use `bigText` in [`style`](style.md).

## Examples

```js
const n = new ANotification({ channelId: 'chat', contentTitle: 'Alex', contentText: 'Dinner tonight?' });
console.log(n.contentText);
```

**Result**: The console prints `Dinner tonight?`.

## Corresponding Android API

`Notification.Builder.setContentText(CharSequence)`.

## See also

- [`contentTitle`](contenttitle.md): the title
- [`style`](style.md): show the whole long text
