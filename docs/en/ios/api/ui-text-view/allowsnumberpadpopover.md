---
type: reference
native: UITextView.allowsNumberPadPopover
---

# `UITextView`: `allowsNumberPadPopover` property

The **`allowsNumberPadPopover`** property indicates whether the number pad can be shown as a small panel floating beside the text view (iOS 26 and later; `undefined` on iOS versions below 26). Apple's documentation describes this property as being for iPad.

## Value

A boolean.

| Value | Effect |
| --- | --- |
| `true` | The number pad may be shown as a popover |
| `false` | Not allowed |

- Readable and writable.
- The default value and the behavior of each option follow Apple's documentation.
- Values of other types are converted to a boolean by truthiness: `0` is `false`, `'false'` is `true`.
- There is no change event: only the app's own code changes it.

## Examples

```js
const input = new UITextView();
input.allowsNumberPadPopover = true;
console.log(input.allowsNumberPadPopover);
```

**Effect**: the console logs `true`, and the number pad may be shown as a popover.

## Corresponding iOS API

`UITextView.allowsNumberPadPopover` (iOS 26 and later).
