---
type: reference
native: UILabel.highlightedTextColor
---

# `UILabel`: `highlightedTextColor` property

The **`highlightedTextColor`** property is the text color when the label is in the highlighted state.

## Value

A [`UIColor`](../ui-color.md) object, or `null`.

- Readable and writable.
- The default is `null`, meaning the color does not change when highlighted.
- Accepts only a `UIColor` object or `null` on write; reads back a `UIColor` object or `null`.
- Only takes effect when [`isHighlighted`](ishighlighted.md) is `true`.

### Invalid values

Writing a non-`UIColor` value (other than `null`) throws `TypeError`, and the color keeps its previous value; see [Colors](../ui-color.md#type-validation).

## Examples

```js
const label = new UILabel();
label.highlightedTextColor = UIColor.systemYellowColor;
console.log(label.highlightedTextColor === UIColor.systemYellowColor);
```

**Result**: The console prints `true`.

## Corresponding iOS API

`UILabel.highlightedTextColor`.

## See also

- [`isHighlighted`](ishighlighted.md)
- [`textColor`](textcolor.md)
