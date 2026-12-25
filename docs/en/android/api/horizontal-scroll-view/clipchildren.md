---
type: reference
native: "android.view.ViewGroup#setClipChildren"
---

# `HorizontalScrollView`: `clipChildren` property

The **`clipChildren`** property decides whether the part of the content that goes beyond the edges of the `HorizontalScrollView` is clipped.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `true`: only the part inside the edges of the `HorizontalScrollView` is drawn.
- A written value is converted with `Boolean()`.

## Examples

```js
const strip = new HorizontalScrollView();
strip.clipChildren = false;
console.log(strip.clipChildren);
```

**Result**: The console prints `false`.

## Corresponding Android API

`ViewGroup.setClipChildren(boolean)` and `getClipChildren()`. Java's `HorizontalScrollView` is a `ViewGroup`, and this member is inherited from `ViewGroup`; the JS `HorizontalScrollView` is not a `ViewGroup`, so this member is defined on it separately.

## See also

- [`clipToPadding`](cliptopadding.md)
- [`ViewGroup.clipChildren`](../view-group/clipchildren.md)
