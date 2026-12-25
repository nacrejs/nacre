---
type: reference
native: "android.view.ViewGroup#setClipChildren"
---

# `ViewGroup`: `clipChildren` property

The **`clipChildren`** property decides whether the part of a child that goes beyond the container's bounds is drawn. When `true`, the part beyond is clipped.

## Value

A boolean.

- Readable: yes. What you read back is the value you wrote.
- Writable: yes. It can be written while the view is free, and takes effect once the view is put into an activity.
- Default: `true`; the part beyond is not drawn.
- The value you write is converted with `Boolean()`: `0` is `false`, and `'false'` is `true` (a non-empty string). It doesn't throw.

When a child can go beyond the container:

- The child's [`layout`](../view/layout.md) writes a negative margin, or a fixed width and height larger than the container.
- The child has been moved out with [`translationX`](../view/translationx.md), or enlarged with [`scaleX`](../view/scalex.md) or [`scaleY`](../view/scaley.md).

After writing `false`, the part beyond is drawn outside the container. But that part falls inside the container's parent, and when the parent's `clipChildren` is `true` it is clipped by the parent: to have it drawn all the way outside, write `false` on every container along the way.

It only affects drawing, not tapping: the part drawn outside the container can't be tapped.

## Examples

```js
const card = new FrameLayout();
const badge = new View();
card.layout = { width: 120, height: 80 };
badge.layout = { width: 24, height: 24, gravity: ['end', 'top'], margin: { top: -8, end: -8 } };
badge.background = new ColorDrawable('#e53935');
card.addView(badge);
card.clipChildren = false;
console.log(card.clipChildren);
```

**Effect**: The console prints `false`. After `card` is put into an activity, half of the red badge shows outside the card's top-right corner; `card`'s parent also has to write `clipChildren = false` for the part sticking out to be visible.

## Corresponding Android API

`ViewGroup.setClipChildren(boolean)` and `getClipChildren()`.

## See also

- [`clipToPadding`](cliptopadding.md): whether children are drawn into the padding
- [`View`: `clipToOutline`](../view/cliptooutline.md): clip the view itself to its outline (rounded corners, for example)
