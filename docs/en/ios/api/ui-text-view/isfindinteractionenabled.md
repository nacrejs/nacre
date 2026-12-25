---
type: reference
native: UITextView.findInteractionEnabled
---

# `UITextView`: `isFindInteractionEnabled` property

The **`isFindInteractionEnabled`** property indicates whether system find and replace is turned on.

## Value

A boolean.

| Value | Effect |
| --- | --- |
| `true` | The user can use system find and replace |
| `false` | No find and replace |

- Readable and writable.
- Values of other types are converted to a boolean by truthiness: `0` is `false`, `'false'` is `true`.
- There is no change event: only the app's own code changes it.

## Examples

```js
const input = new UITextView();
input.isFindInteractionEnabled = true;
console.log(input.isFindInteractionEnabled);
```

**Effect**: the console logs `true`. The user can use system find and replace.

## Corresponding iOS API

`UITextView.findInteractionEnabled`.
