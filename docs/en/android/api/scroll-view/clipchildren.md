---
type: reference
native: "android.view.ViewGroup#setClipChildren"
---

# `ScrollView`: `clipChildren` property

The **`clipChildren`** property decides whether the part of the content that goes beyond the boundary of the `ScrollView` is clipped.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `true`: only the part inside the `ScrollView`'s boundary is drawn.
- Writes are converted with `Boolean()`.

## Examples

```js
const scroller = new ScrollView();
scroller.clipChildren = false;
console.log(scroller.clipChildren);
```

**Result**: The console prints `false`.

## Corresponding Android API

`ViewGroup.setClipChildren(boolean)` and `getClipChildren()`. Java's `ScrollView` is a `ViewGroup`, and this member is inherited from `ViewGroup`; JS's `ScrollView` is not a `ViewGroup`, so this member is defined on it separately.

## See also

- [`clipToPadding`](cliptopadding.md)
- [`ViewGroup.clipChildren`](../view-group/clipchildren.md)
