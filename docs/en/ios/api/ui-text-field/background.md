---
type: reference
native: UITextField.background
---

# `UITextField`: `background` property

The **`background`** property is the text field's background image.

## Value

A [`UIImage`](../ui-image.md), or `null`.

- Readable and writable.
- According to Apple's documentation, once it is set, the image is not shown when `borderStyle` is `'roundedRect'`.
- The default is `null`.
- There is no change event: only the app's own code changes it.

## Examples

```js
const field = new UITextField();
field.borderStyle = 'none';
field.background = UIImage.systemImageNamed('rectangle');
```

**Effect**: The text field uses this image as its background.

## Corresponding iOS API

`UITextField.background`.

## See also

- [`borderStyle`](borderstyle.md)
