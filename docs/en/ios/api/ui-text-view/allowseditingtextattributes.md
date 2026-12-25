---
type: reference
native: UITextView.allowsEditingTextAttributes
---

# `UITextView`: `allowsEditingTextAttributes` property

The **`allowsEditingTextAttributes`** property indicates whether the user can change the style of selected text, such as making it bold, from the edit menu.

## Value

A boolean.

| Value | Effect |
| --- | --- |
| `true` | After text is selected, the edit menu has options for changing its style |
| `false` | No such options |

- Readable and writable.
- The default value and the behavior of each option follow Apple's documentation.
- Values of other types are converted to a boolean by truthiness: `0` is `false`, `'false'` is `true`.
- There is no change event: only the app's own code changes it.

## Examples

```js
const input = new UITextView();
input.allowsEditingTextAttributes = true;
console.log(input.allowsEditingTextAttributes);
```

**Effect**: the console logs `true`. After text is selected, the edit menu has options for changing its style.

## Corresponding iOS API

`UITextView.allowsEditingTextAttributes`.
