---
type: reference
native: "android.app.Notification.Builder#setLargeIcon"
---

# `ANotification`: `largeIcon` property

The **`largeIcon`** read-only property is a large picture on the right of the notification, such as the avatar of the person who sent a message, or a picture of a product.

## Value

A [`Bitmap`](../bitmap.md), or `null`.

- Readable: yes. Reads back the `Bitmap` given in the constructor, the same object.
- Writable: no. Assigning to it throws `TypeError`.
- Defaults to `null`: no large picture.

### Invalid values

Anything other than a `Bitmap` in the constructor throws `TypeError`: `Failed to construct 'ANotification': options.largeIcon must be a Bitmap, got Object`.

## Examples

```js
const avatar = await AImageDecoder.decodeBitmap('images/avatar.png', { targetSize: { width: 128, height: 128 } });
const n = new ANotification({ channelId: 'chat', contentTitle: 'Alex', contentText: 'Are you there?', largeIcon: avatar });
console.log(n.largeIcon?.width);
```

**Result**: The console prints `128`. The image is at `assets/images/avatar.png` in the project.

## Corresponding Android API

`Notification.Builder.setLargeIcon(Bitmap)`.

## See also

- [`smallIcon`](smallicon.md)
- [`style`](style.md): show a big picture when expanded
- [`AImageDecoder`](../a-image-decoder.md)
