---
type: reference
native: DDMatchEmailAddress.label
---

# `DDMatchEmailAddress`: `label` property

The **`label`** property is the address's label.

## Value

A string or `null`.

- Read-only; assigning to it throws `TypeError`.
- The address's label. When the text has none, it is `null`.
- It never changes; there is no change event.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Mail someone@example.com.';
scratch.detectValuesForPatterns(['emailAddress']).then((found) => {
  const match = found.emailAddress === undefined ? undefined : found.emailAddress[0];
  console.log(match === undefined ? 'Not recognized' : match.label);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**Result**: When it is recognized, prints the value of `label`.

## Corresponding iOS API

`DDMatchEmailAddress.label`.

## See also

- [`DDMatchEmailAddress`](../dd-match-email-address.md)
