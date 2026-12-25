---
type: reference
native: "android.app.Notification.Builder#setSmallIcon"
---

# `ANotification`: `smallIcon` property

The **`smallIcon`** read-only property is the notification's small icon: it shows in the status bar at the top of the screen, and also in the top-left corner of the notification.

## Value

A [`Bitmap`](../bitmap.md), or `null`.

- Readable: yes. Reads back the `Bitmap` given in the constructor, the same object.
- Writable: no. Assigning to it throws `TypeError`.
- Defaults to `null`: the app's icon is used.
- The system uses only the image's alpha, not its colors: opaque areas are drawn in a single color and transparent areas aren't drawn. So the small icon should be an image with a transparent background and an opaque shape. The app's icon is usually opaque all over, and as a small icon it becomes a solid shape.

### Invalid values

Anything other than a `Bitmap` in the constructor throws `TypeError`: `Failed to construct 'ANotification': options.smallIcon must be a Bitmap, got Object`.

## Examples

### Use an image from the project as the small icon

The image is at `assets/images/notification-icon.png` in the project: a transparent background with a white shape.

```js
const icon = await AImageDecoder.decodeBitmap('images/notification-icon.png');
const n = new ANotification({ channelId: 'orders', contentTitle: 'Order shipped', smallIcon: icon });
console.log(n.smallIcon === icon);
```

**Result**: The console prints `true`. Once posted, the status bar shows this shape.

## Corresponding Android API

`Notification.Builder.setSmallIcon(Icon)`; the `Bitmap` given here is handed to the system as `Icon.createWithBitmap()`. Java's `setSmallIcon(int)` takes an image resource in the app; there are no resources here, and when it isn't given, the app's icon is used.

## See also

- [`largeIcon`](largeicon.md): the large picture on the right of the notification
- [`AImageDecoder`](../a-image-decoder.md): decode an image file into a `Bitmap`
- [`color`](color.md): the color of the small icon
