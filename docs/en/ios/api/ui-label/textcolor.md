---
type: reference
native: UILabel.textColor
---

# `UILabel`: `textColor` property

The **`textColor`** property is the color of the label's text.

## Value

A [`UIColor`](../ui-color.md) object (accepts `null` on write).

- Readable and writable.
- The default is the semantic color `UIColor.labelColor`: black in light mode, white in dark mode, switching automatically.
- Accepts only a `UIColor` object or `null` on write; reads back a `UIColor` object.
- Writing `null` restores the default (**not verified in the simulator**). It never reads as `null`.
- System and semantic colors (`UIColor.systemRedColor`, `UIColor.labelColor`, and the like) change automatically with dark mode.

### Invalid values

Writing a non-`UIColor` value (other than `null`) throws `TypeError`, and the color keeps its previous value; see [Colors](../ui-color.md#type-validation).

## Examples

```js
const label = new UILabel();
label.text = 'Warning';
label.textColor = UIColor.systemRedColor;
```

**Effect**: The text turns red.

```js
const label = new UILabel();
label.textColor = UIColor.systemBlueColor;
console.log(label.textColor === UIColor.systemBlueColor);
```

**Result**: The console prints `true`.

## Corresponding iOS API

`UILabel.textColor`.

## See also

- [`UIColor`](../ui-color.md): available colors and type validation
- [`highlightedTextColor`](highlightedtextcolor.md): the text color when highlighted
