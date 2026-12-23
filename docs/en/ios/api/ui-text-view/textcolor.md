---
type: reference
native: UITextView.textColor
---

# `UITextView`: `textColor` property

The **`textColor`** property is the color of the text.

## Value

A [`UIColor`](../ui-color.md) object, or `null`.

- Readable and writable. Accepts only a `UIColor` object or `null` on write; reads back a `UIColor` object or `null`.
- The default value is `UIColor.labelColor`.
- After writing `null`, it reads as `null`.
- How values look on screen is **not verified in the simulator**.
- There is no change event: only the app's own code changes it.

### Invalid values

Writing a non-`UIColor` value (other than `null`, such as a color string) throws `TypeError`; see [Colors](../ui-color.md#type-validation).

## Examples

```js
const input = new UITextView();
input.textColor = UIColor.systemBlueColor;
console.log(input.textColor === UIColor.systemBlueColor);
```

**Effect**: the console logs `true`. The text is blue.

## Corresponding iOS API

`UITextView.textColor`.

## See also

- [Colors](../ui-color.md)
