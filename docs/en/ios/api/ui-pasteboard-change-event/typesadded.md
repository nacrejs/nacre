---
type: reference
native: UIPasteboardChangedTypesAddedKey
---

# `UIPasteboardChangeEvent`: `typesAdded` property

The **`typesAdded`** property is the type identifiers this change added.

## Value

A frozen array of strings.

- Read-only; assigning to it throws `TypeError`. The array itself cannot be changed either.
- Each element is a type identifier, such as `'public.utf8-plain-text'`; see [Items and types](../ui-pasteboard.md#items-and-types).
- After writing [`string`](../ui-pasteboard/string.md), it includes `'public.utf8-plain-text'`. Which other text types the system adds is decided by the system.
- When created with [`new`](constructor.md) without it, it is an empty array.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.addEventListener('change', (e) => {
  if (e.typesAdded.includes('public.utf8-plain-text')) {
    console.log('Text was put in');
  }
});
scratch.string = 'watched';
```

**Effect**: A little later, prints `Text was put in`.

## Corresponding iOS API

`userInfo[UIPasteboardChangedTypesAddedKey]` of `UIPasteboardChangedNotification`.

## See also

- [`typesRemoved`](typesremoved.md)
