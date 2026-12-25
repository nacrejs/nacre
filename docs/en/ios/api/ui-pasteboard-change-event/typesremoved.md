---
type: reference
native: UIPasteboardChangedTypesRemovedKey
---

# `UIPasteboardChangeEvent`: `typesRemoved` property

The **`typesRemoved`** property is the type identifiers this change removed.

## Value

A frozen array of strings.

- Read-only; assigning to it throws `TypeError`. The array itself cannot be changed either.
- Each element is a type identifier; see [Items and types](../ui-pasteboard.md#items-and-types).
- When new content replaces old content, the old content's types are here.
- When created with [`new`](constructor.md) without it, it is an empty array.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.addEventListener('change', (e) => {
  console.log('Types removed: ' + e.typesRemoved.join(', '));
});
scratch.string = 'one';
scratch.URL = 'https://example.com/';
```

**Effect**: A little later, prints several lines of `Types removed: …`.

## Corresponding iOS API

`userInfo[UIPasteboardChangedTypesRemovedKey]` of `UIPasteboardChangedNotification`.

## See also

- [`typesAdded`](typesadded.md)
