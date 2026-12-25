---
type: reference
native: "android.widget.HorizontalScrollView#setFillViewport"
---

# `HorizontalScrollView`: `isFillViewport` property

The **`isFillViewport`** property decides whether content narrower than the `HorizontalScrollView` is stretched to the same width as the `HorizontalScrollView`.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `false`: the content is as wide as it is, and when it is narrower than the `HorizontalScrollView` the right side is left empty.
- A written value is converted with `Boolean()`.
- When it is `true`, content wider than the `HorizontalScrollView` is not affected and scrolls as usual.

## Examples

```js
const strip = new HorizontalScrollView();
const row = new LinearLayout();
row.background = new ColorDrawable('#f4f5fa');
strip.contentView = row;
strip.isFillViewport = true;
```

**Effect**: After `strip` is in an activity, even if `row` holds only two or three tags, its background color extends to the right edge of `strip`.

## Corresponding Android API

`HorizontalScrollView.setFillViewport(boolean)` and `isFillViewport()`.

## See also

- [`contentView`](contentview.md)
- [`ScrollView.isFillViewport`](../scroll-view/isfillviewport.md)
