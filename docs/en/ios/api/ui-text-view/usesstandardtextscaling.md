---
type: reference
native: UITextView.usesStandardTextScaling
---

# `UITextView`: `usesStandardTextScaling` property

The **`usesStandardTextScaling`** property indicates whether text is scaled by the system's standard ratio.

## Value

A boolean.

| Value | Effect |
| --- | --- |
| `true` | Text is scaled by the standard ratio |
| `false` | Not scaled |

- Readable and writable.
- Values of other types are converted to a boolean by truthiness: `0` is `false`, `'false'` is `true`.
- There is no change event: only the app's own code changes it.

## Examples

```js
const input = new UITextView();
input.usesStandardTextScaling = true;
console.log(input.usesStandardTextScaling);
```

**Effect**: the console logs `true`. Text is scaled by the standard ratio.

## Corresponding iOS API

`UITextView.usesStandardTextScaling`.
