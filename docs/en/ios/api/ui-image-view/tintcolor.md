---
type: reference
native: UIImageView.tintColor
---

# `UIImageView`: `tintColor` property

The **`tintColor`** property is the color the image view uses to tint template images. A template image is an image that uses only its shape, not its own colors: every non-transparent part of the image is shown in this color.

## Value

A [`UIColor`](../ui-color.md) object (accepts `null` on write).

- Readable and writable.
- The default value is the system's default accent color. The `UIColor` read for the default value is **not verified in the simulator**.
- Accepts only a `UIColor` object or `null` on write; reads back a `UIColor` object. Writing `null` restores the default value.
- It affects only template images. SF Symbols icons are treated as template images in an image view; your own images show their original colors by default and must first be converted to template images with [`imageWithRenderingMode('alwaysTemplate')`](../ui-image/imagewithrenderingmode.md). This color has no effect when the image's `renderingMode` is `'alwaysOriginal'`. See [Rendering mode and `tintColor`](../ui-image.md#rendering-mode-and-tintcolor).

### Invalid values

Writing a non-`UIColor` value (other than `null`) throws `TypeError`, and the color keeps its previous value; see [Colors](../ui-color.md#type-validation).

## Examples

```js
const iv = new UIImageView();
iv.image = UIImage.systemImageNamed('star.fill');
iv.tintColor = UIColor.systemRedColor;
console.log(iv.tintColor === UIColor.systemRedColor);
```

**Effect**

- The star appears red. **Not verified in the simulator.**
- The console logs `true`.

## Corresponding iOS API

`UIView.tintColor`. Natively it is a property of every view; here it is provided on both `UIView` and `UIImageView`.

## See also

- [`UIColor`](../ui-color.md): available colors and type validation
- [`renderingMode`](../ui-image/renderingmode.md)
