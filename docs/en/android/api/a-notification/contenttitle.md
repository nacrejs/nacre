---
type: reference
native: "android.app.Notification.Builder#setContentTitle"
---

# `ANotification`: `contentTitle` property

The **`contentTitle`** read-only property is the notification's title: the bold first line of the notification.

## Value

A string, or `null`.

- Readable: yes. Reads back the value written in the constructor; other values were converted to strings with `String()`.
- Writable: no. Assigning to it throws `TypeError`.
- Defaults to `null`: no title.
- On a Pixel 6 (Android 17), the title shows on the notification in the notification shade.
- The title shown when expanded can be replaced with `bigContentTitle` in [`style`](style.md).

## Examples

```js
const n = new ANotification({ channelId: 'orders', contentTitle: 'Order shipped', contentText: 'Order A-1024 has been handed to the courier' });
console.log(n.contentTitle);
```

**Result**: The console prints `Order shipped`.

## Corresponding Android API

`Notification.Builder.setContentTitle(CharSequence)`.

## See also

- [`contentText`](contenttext.md): the text
- [`subText`](subtext.md)
