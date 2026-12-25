---
type: reference
native: "android.view.View#setClipToOutline"
---

# `View`: `clipToOutline` property

The **`clipToOutline`** property says whether what the view draws is clipped to within its outline ([`outlineProvider`](outlineprovider.md)). When the background is a rounded rectangle, turning it on makes images and child views have rounded corners too.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `false`, the content is drawn as usual, including the part beyond the outline.
- `true`: the part beyond the outline isn't drawn. When the outline is `'none'`, nothing is clipped.

### Invalid values

It doesn't report an error. The value is converted as truthy or falsy: `0` gives `false`; the string `'false'` is not an empty string and gives `true`.

## Examples

```js
const card = new LinearLayout();
const bg = new GradientDrawable();
bg.color = '#ffffff';
bg.cornerRadius = 16;
card.background = bg;
card.clipToOutline = true;
const cover = new ImageView();
card.addView(cover);
console.log(card.clipToOutline);
```

**Result**: The console prints `true`. After it is put in an activity, the image of `cover` is also clipped to the rounded corners at the card's four corners.

## Corresponding Android API

`View.setClipToOutline(boolean)` and `getClipToOutline()`.

## See also

- [`outlineProvider`](outlineprovider.md): where the outline comes from
- [`GradientDrawable`: `cornerRadius`](../gradient-drawable/cornerradius.md): rounded corners
