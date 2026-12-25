---
type: reference
native: "android.view.ViewGroup#setClipToPadding"
---

# `ViewGroup`: `clipToPadding` property

The **`clipToPadding`** property decides whether children are drawn into the container's padding. When `true`, children are only drawn in the area inside the padding, and the part that reaches into the padding is clipped.

## Value

A boolean.

- Readable: yes. What you read back is the value you wrote.
- Writable: yes. It can be written while the view is free, and takes effect once the view is put into an activity.
- Default: `true`.
- The value you write is converted with `Boolean()`: `0` is `false`, and `'false'` is `true` (a non-empty string). It doesn't throw.

Children are normally laid out inside the padding, and only reach into it when they go beyond (a negative margin, a translation, enlargement); this property can only be seen then. When written as `false`, the part reaching into the padding is drawn as usual, up to the container's bounds; beyond the bounds it is up to [`clipChildren`](clipchildren.md).

It is most often used on scrollable views: the content is laid out inside the padding and, when scrolling, slides into the padding, all the way to the edge. That use is written on [`ScrollView`](../scroll-view.md)'s `clipToPadding`, which is a separate property from this one.

## Examples

```js
const frame = new FrameLayout();
frame.paddingTop = 16;
frame.paddingStart = 16;
frame.clipToPadding = false;
const photo = new View();
photo.layout = { width: 80, height: 80, margin: { top: -16, start: -16 } };
frame.addView(photo);
console.log(frame.clipToPadding);
```

**Effect**: The console prints `false`. After `frame` is put into an activity, `photo` reaches into the padding at the top-left, against `frame`'s top-left corner, and the whole block is drawn. When written as `true`, the strip that reaches into the padding is clipped.

## Corresponding Android API

`ViewGroup.setClipToPadding(boolean)` and `getClipToPadding()`.

## See also

- [`clipChildren`](clipchildren.md): whether children are drawn outside the container
- [`View`: `paddingTop`](../view/paddingtop.md): padding
