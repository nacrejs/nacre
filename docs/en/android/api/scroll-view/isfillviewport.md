---
type: reference
native: "android.widget.ScrollView#setFillViewport"
---

# `ScrollView`: `isFillViewport` property

The **`isFillViewport`** property decides whether, when the content is shorter than the `ScrollView`, the content is stretched to the same height as the `ScrollView`.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `false`: the content is as tall as it is, and when it is shorter than the `ScrollView` the space below is left empty.
- Writes are converted with `Boolean()`.
- When it is `true`, content that is taller than the `ScrollView` is not affected and scrolls as usual.

## Examples

```js
const scroller = new ScrollView();
const screen = new LinearLayout();
screen.orientation = 'vertical';
screen.background = new ColorDrawable('#f4f5fa');
scroller.contentView = screen;
scroller.isFillViewport = true;
```

**Effect**: After `scroller` is put in an activity, even if `screen` holds only a few lines of text, its background color extends to the bottom edge of `scroller`.

## Corresponding Android API

`ScrollView.setFillViewport(boolean)` and `isFillViewport()`.

## See also

- [`contentView`](contentview.md)
- [Making a scrollable activity](../../guides/scrolling.md#filling-the-screen-when-the-content-is-short)
