---
type: reference
native: UITextView.clearsOnInsertion
---

# `UITextView`: `clearsOnInsertion` property

The **`clearsOnInsertion`** property indicates whether inserting text first replaces the whole content.

## Value

A boolean.

| Value | Effect |
| --- | --- |
| `true` | Inserting text replaces the whole content |
| `false` | Text is inserted at the cursor |

- Readable and writable.
- The default value and the behavior of each option follow Apple's documentation.
- Values of other types are converted to a boolean by truthiness: `0` is `false`, `'false'` is `true`.
- There is no change event: only the app's own code changes it.

## Examples

```js
const input = new UITextView();
input.clearsOnInsertion = true;
console.log(input.clearsOnInsertion);
```

**Effect**: the console logs `true`, and inserting text replaces the whole content.

## Corresponding iOS API

`UITextView.clearsOnInsertion`.
