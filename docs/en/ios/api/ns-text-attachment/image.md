---
type: reference
native: NSTextAttachment.image
---

# `NSTextAttachment`: `image` property

The **`image`** property is the image the attachment shows.

## Value

A [`UIImage`](../ui-image.md), or `null`.

- Readable and writable.
- Defaults to `null`.
- Reading returns the same object that was written.

## Examples

```js
const attachment = new NSTextAttachment();
const star = UIImage.systemImageNamed('star.fill');
attachment.image = star;
console.log(attachment.image === star);
```

**Result**: the console logs `true`.

## Corresponding iOS API

`NSTextAttachment.image`.

## See also

- [`bounds`](bounds.md)
