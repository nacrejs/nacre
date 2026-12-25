---
type: reference
native: DDMatchPhoneNumber.label
---

# `DDMatchPhoneNumber`: `label` property

The **`label`** property is the number's label.

## Value

A string or `null`.

- Read-only; assigning to it throws `TypeError`.
- The number's label, such as "mobile" or "work" written in the text. When the text has none, it is `null`.
- It never changes; there is no change event.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Call +1 408 555 0100.';
scratch.detectValuesForPatterns(['phoneNumber']).then((found) => {
  const match = found.phoneNumber === undefined ? undefined : found.phoneNumber[0];
  console.log(match === undefined ? 'Not recognized' : match.label);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**Result**: When it is recognized, prints the value of `label`.

## Corresponding iOS API

`DDMatchPhoneNumber.label`.

## See also

- [`DDMatchPhoneNumber`](../dd-match-phone-number.md)
