---
type: reference
native: "android.app.Notification.Builder#setStyle"
---

# `ANotification`: `style` property

The **`style`** read-only property is how the notification looks when expanded: a whole long piece of text, a big picture, or a few lines of a list. The notification expands when the user pulls down on it. `null` means it has no expanded look.

## Value

A frozen object, or `null`. The object is one of the three kinds below; `type` says which:

| `type` | Other members | When expanded |
| --- | --- | --- |
| `'bigText'` | `bigText`: a string | Shows the whole piece of text instead of cutting it to one line |
| `'bigPicture'` | `bigPicture`: a [`Bitmap`](../bitmap.md) | Shows a big picture |
| `'inbox'` | `lines`: a frozen array of strings | Shows a few lines of text, one item per line, such as the subjects of several emails |

All three kinds also have two more members:

| Member | Type | Meaning |
| --- | --- | --- |
| `bigContentTitle` | A string or `null` | The title when expanded, in place of [`contentTitle`](contenttitle.md) |
| `summaryText` | A string or `null` | A line of text at the bottom when expanded |

- Readable: yes. Reads back the value written in the constructor: text converted to strings with `String()`; a `bigContentTitle` or `summaryText` not given is `null`; `bigPicture` is the `Bitmap` that was given. The object has only the members above; anything else written isn't kept. Every read on the same `ANotification` returns the same object.
- Writable: no. Assigning to it throws `TypeError`; the object and `lines` are frozen and can't be changed.
- Defaults to `null`: the notification looks the same expanded as collapsed.

### Invalid values

An invalid value in the constructor throws `TypeError`:

- Not an object: `Failed to construct 'ANotification': options.style must be an object, got "bigText"`
- `type` isn't one of the three: `Failed to construct 'ANotification': options.style.type has no value "media"; expected one of: bigText / bigPicture / inbox`
- A `bigPicture` style without a picture: `Failed to construct 'ANotification': options.style.bigPicture is required`
- `bigPicture` isn't a `Bitmap`: `Failed to construct 'ANotification': options.style.bigPicture must be a Bitmap, got Object`
- The `lines` of an `inbox` style isn't an array: `Failed to construct 'ANotification': options.style.lines must be an array of strings, got undefined`

## Examples

### Long text

```js
const n = new ANotification({
  channelId: 'news',
  contentTitle: 'Scheduled maintenance',
  contentText: 'Service is down for maintenance from 23:00 tonight to 6:00 tomorrow',
  style: {
    type: 'bigText',
    bigText: 'Service is down for maintenance from 23:00 tonight to 6:00 tomorrow. During maintenance you can\'t place orders or pay; orders already placed aren\'t affected.',
  },
});
console.log(n.style?.type);
```

**Result**: The console prints `bigText`. Collapsed, the notification shows only the one line of `contentText`; expanded, it shows the whole `bigText`.

### A few lines of a list

```js
const n = new ANotification({
  channelId: 'mail',
  contentTitle: '3 new emails',
  style: { type: 'inbox', lines: ['Weekly report', 'Meeting notes', 'Invoice'], summaryText: 'work@example.com' },
});
const style = n.style;
if (style !== null && style.type === 'inbox') console.log(style.lines.join(' / '));
```

**Result**: The console prints `Weekly report / Meeting notes / Invoice`.

### Big picture

```js
const photo = await AImageDecoder.decodeBitmap('images/package.jpg', { targetSize: { width: 1024, height: 512 } });
const n = new ANotification({
  channelId: 'orders',
  contentTitle: 'Your package was left at the door',
  style: { type: 'bigPicture', bigPicture: photo, summaryText: 'Photo taken by the courier' },
});
console.log(n.style?.type);
```

**Result**: The console prints `bigPicture`. Expanded, it shows the photo. The image is at `assets/images/package.jpg` in the project.

## Corresponding Android API

`Notification.Builder.setStyle(Notification.Style)`:

| Java | JS |
| --- | --- |
| `new Notification.BigTextStyle().bigText(t)` | `{ type: 'bigText', bigText: t }` |
| `new Notification.BigPictureStyle().bigPicture(b)` | `{ type: 'bigPicture', bigPicture: b }` |
| `new Notification.InboxStyle().addLine(a).addLine(b)` | `{ type: 'inbox', lines: [a, b] }` |
| `style.setBigContentTitle(t)` | `bigContentTitle: t` |
| `style.setSummaryText(t)` | `summaryText: t` |

## See also

- [`contentTitle`](contenttitle.md), [`contentText`](contenttext.md)
- [`largeIcon`](largeicon.md): the small picture on the right when collapsed
- [`AImageDecoder`](../a-image-decoder.md): decode an image file into a `Bitmap`
