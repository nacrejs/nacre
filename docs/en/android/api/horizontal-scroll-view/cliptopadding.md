---
type: reference
native: "android.view.ViewGroup#setClipToPadding"
---

# `HorizontalScrollView`: `clipToPadding` property

The **`clipToPadding`** property decides whether content that scrolls into the padding of the `HorizontalScrollView` is clipped.

Padding is the blank space between a view's edge and its content; see [`paddingStart`](../view/paddingstart.md).

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `true`: the content is drawn only inside the padding, and the part that scrolls into the padding can't be seen.
- A written value is converted with `Boolean()`.
- When it is `false`, content that scrolls into the padding is drawn too.

## Examples

```js
const strip = new HorizontalScrollView();
strip.paddingStart = 16;
strip.paddingEnd = 16;
strip.clipToPadding = false;
```

**Effect**: After `strip` is in an activity, the content starts 16 dp from the left edge; when scrolled left, the content is drawn all the way to the left edge of `strip` instead of being cut off at the padding.

## Corresponding Android API

`ViewGroup.setClipToPadding(boolean)` and `getClipToPadding()`. Java's `HorizontalScrollView` is a `ViewGroup`, and this member is inherited from `ViewGroup`; the JS `HorizontalScrollView` is not a `ViewGroup`, so this member is defined on it separately.

## See also

- [`clipChildren`](clipchildren.md)
- [`ScrollView.clipToPadding`](../scroll-view/cliptopadding.md)
