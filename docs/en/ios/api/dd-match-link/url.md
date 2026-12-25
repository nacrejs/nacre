---
type: reference
native: DDMatchLink.URL
---

# `DDMatchLink`: `URL` property

The **`URL`** property is the link's full URL.

## Value

A string.

- Read-only; assigning to it throws `TypeError`.
- The link's full URL, such as `'https://example.com/x'`.
- It never changes; there is no change event.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Visit https://example.com/x today.';
scratch.detectValuesForPatterns(['link']).then((found) => {
  const match = found.link === undefined ? undefined : found.link[0];
  console.log(match === undefined ? 'Not recognized' : match.URL);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**Result**: Prints `https://example.com/x`.

## Corresponding iOS API

`DDMatchLink.URL`. In ObjC it is an `NSURL`; here it is a string.

## See also

- [`DDMatchLink`](../dd-match-link.md)
