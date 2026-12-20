---
type: reference
native: UITextView.textColor
---

# `UITextView`: `textColor` property

The **`textColor`** property is the color of the text.

## Value

A [color](../ui-color.md) string, or `null`.

- Readable and writable.
- The default value is `'label'`.
- After writing `null`, it reads as `null`.
- How values look on screen is **not verified in the simulator**.
- There is no change event: only the app's own code changes it.

### Invalid values

Writing a non-`UIColor` value (such as a color string) throws `TypeError`; see [Colors](../ui-color.md#type-validation).

## Examples

```js
const input = new UITextView();
input.textColor = 'systemBlue';
console.log(input.textColor);
```

**Effect**: the console logs `systemBlue`. The text is blue.

## Corresponding iOS API

`UITextView.textColor`. `UIColor.labelColor` is written `'label'`.

## See also

- [Colors](../ui-color.md)
