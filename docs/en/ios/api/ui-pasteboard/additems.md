---
type: reference
native: "-[UIPasteboard addItems:]"
---

# `UIPasteboard`: `addItems()` method

The **`addItems()`** method adds items after the existing content of the clipboard.

## Syntax

```
addItems(items)
```

### Parameters

**`items`**

An array of objects, one object per item. Written the same way as the [`items`](items.md) property; see [Items and types](../ui-pasteboard.md#items-and-types).

### Return value

None (`undefined`).

### Exceptions

On an invalid write, the clipboard does not change. The messages are the same as for the [`items`](items.md#invalid-values) property: a malformed argument throws `TypeError`, and a value the clipboard cannot hold throws `DataCloneError`.

## Description

- The items are added at the end: with 1 item there before and 2 added, there are 3 afterward, and the new ones have indexes 1 and 2.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'three';
scratch.addItems([{ 'public.utf8-plain-text': 'four' }, { 'com.example.number': 4 }]);
console.log(scratch.numberOfItems, scratch.strings);
UIPasteboard.removePasteboardWithName(scratch.name);
```

**Result**: Prints `3 ["three", "four"]`.

## Corresponding iOS API

`-[UIPasteboard addItems:]`.

## See also

- [`setItems()`](setitems.md): replaces all the content
