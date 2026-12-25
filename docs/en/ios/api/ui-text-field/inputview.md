---
type: reference
native: UITextField.inputView
---

# `UITextField`: `inputView` property

The **`inputView`** property is a view shown in place of the system keyboard when the text field begins editing, such as a custom-drawn number pad.

## Value

A [`UIView`](../ui-view.md), or `null`.

- Readable and writable.
- `null` means the system keyboard is used.
- There is no change event: only the app's own code changes it.

## Examples

```js
const field = new UITextField();
const pad = new UIView();
pad.frame = new CGRect(0, 0, 0, 260);
pad.backgroundColor = UIColor.secondarySystemBackgroundColor;
field.inputView = pad;
```

**Effect**: When the text field is tapped, what slides up from the bottom of the screen is this 260 pt tall gray view, not the system keyboard.

## Corresponding iOS API

`UITextField.inputView`.

## See also

- [`inputAccessoryView`](inputaccessoryview.md): a view attached above the keyboard
