---
type: reference
native: UITextField.font
---

# `UITextField`: `font` property

The **`font`** property is the font and size of the text in the field.

## Value

A [`UIFont`](../ui-font.md).

- Readable and writable.
- The default is the 17 pt system font.
- The text field computes its own height from the font.
- There is no change event: only the app's own code changes it.

## Examples

```js
const field = new UITextField();
field.font = UIFont.systemFontOfSize(20);
```

**Effect**: The text in the field renders at the configured font size.

## Corresponding iOS API

`UITextField.font`.

## See also

- [`UIFont`](../ui-font.md)
- [`textColor`](textcolor.md)
