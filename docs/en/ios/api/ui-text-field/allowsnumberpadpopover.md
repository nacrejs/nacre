---
type: reference
native: UITextField.allowsNumberPadPopover
---

# `UITextField`: `allowsNumberPadPopover` property

The **`allowsNumberPadPopover`** property indicates whether the number pad can be shown as a small panel floating next to the text field (iOS 26 and later; `undefined` on iOS versions below 26).

## Value

A boolean.

- Readable and writable.
- Apple's documentation describes this property for iPad; Nacre supports only iPhone.
- Values of other types are converted to a boolean by truthiness: `0` becomes `false` and `'false'` becomes `true`.
- There is no change event: only the app's own code changes it.

## Examples

```js
const field = new UITextField();
field.allowsNumberPadPopover = false;
console.log(field.allowsNumberPadPopover);
```

**Result**: Prints `false`.

## Corresponding iOS API

`UITextField.allowsNumberPadPopover` (iOS 26 and later).

## See also

- [`keyboardType`](keyboardtype.md)
