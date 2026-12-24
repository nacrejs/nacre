---
type: reference
native: UIView.maskView
---

# `UIView`: `maskView` property

The **`maskView`** property is the view's mask: another view. This view shows through only beneath the opaque parts of the mask.

## Value

A [`UIView`](../ui-view.md), or `null`.

- Readable and writable.
- The default is `null` (verified by testing).
- Reads back as the same object that was written; writing `null` removes the mask (verified by testing).
- This view retains the mask view; you don't need to keep a separate reference, and don't add the mask view to the view hierarchy.
- Only the area beneath opaque parts of the mask view is visible.

## Examples

```js
const photo = new UIImageView();
photo.frame = new CGRect(0, 0, 120, 120);

const circle = new UIView();
circle.frame = new CGRect(0, 0, 120, 120);
circle.backgroundColor = UIColor.blackColor;
circle.layer.cornerRadius = 60;

photo.maskView = circle;
console.log(photo.maskView === circle);
```

**Effect**: The image shows only inside the circle. Logs `true`.

## Corresponding iOS API

`UIView.maskView`.

## See also

- [`CALayer`](../ca-layer.md): the layer's `mask`
- [`clipsToBounds`](clipstobounds.md)
