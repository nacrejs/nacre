---
type: reference
native: UITextField.textColor
---

# `UITextField`: `textColor` property

The **`textColor`** property is the color of the text in the field.

## Value

A [`UIColor`](../ui-color.md) object, or `null`.

- Readable and writable. Accepts only a `UIColor` object or `null` on write; reads back a `UIColor` object or `null`.
- The default value is **not verified in the simulator**.
- There is no change event: only the app's own code changes it.

### Invalid values

Writing a non-`UIColor` value (other than `null`, such as a color string) throws `TypeError`; see [Colors](../ui-color.md#type-validation).

## Examples

```js
const field = new UITextField();
field.textColor = UIColor.systemBlueColor;
```

**Effect**: The text in the field is blue. **Not verified in the simulator.**

## Corresponding iOS API

`UITextField.textColor`.

## See also

- [Colors](../ui-color.md)
- [`font`](font.md)
