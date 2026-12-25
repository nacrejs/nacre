---
type: reference
native: UIPasteboard.hasURLs
---

# `UIPasteboard`: `hasURLs` property

The **`hasURLs`** property tells whether there is a URL on the clipboard. It only queries; it does not fetch the content and does not show a system prompt.

## Value

A boolean.

- Read-only; assigning to it throws `TypeError`.
- `true`: at least one item is a URL.
- `false`: there is none.
- When this app itself changes the content, the [`change`](change-event.md) event fires. There is no event when another app changes the content; read it again after returning to the foreground.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.URL = 'https://example.com/';
console.log(scratch.hasURLs, scratch.hasStrings);
UIPasteboard.removePasteboardWithName(scratch.name);
```

**Result**: The first value is `true`. The second value (whether a clipboard holding only a URL counts as having text) is decided by the system.

## Corresponding iOS API

`UIPasteboard.hasURLs`.

## See also

- [`URL`](url.md)
- [`detectPatternsForPatterns()`](detectpatternsforpatterns.md): whether the text looks like a URL
