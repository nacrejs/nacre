---
type: reference
native: "android.widget.ImageView#setCropToPadding"
---

# `ImageView`: `cropToPadding` property

The **`cropToPadding`** property is whether the image is drawn only inside the view's padding: the part that goes beyond the padding, into the ring of padding, isn't shown.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `false`.
- `true`: the image is drawn only inside the padding. When [`scaleType`](scaletype.md) is a value that makes the image overflow, such as `'centerCrop'` or `'center'`, the overflowing part isn't drawn into the padding.
- `false`: when the image goes beyond the padding, the overflowing part is drawn into the padding, up to the edge of the view.
- The padding is [`View`](../view.md)'s `paddingTop`, `paddingBottom`, `paddingStart` and `paddingEnd`.

### Invalid values

No error. The value is converted to a boolean as truthy or falsy: `1` gives `true`, and `'false'` also gives `true`.

## Examples

```js
const framed = new ImageView();
framed.layout = { width: 160, height: 120 };
framed.paddingTop = 8;
framed.paddingBottom = 8;
framed.paddingStart = 8;
framed.paddingEnd = 8;
framed.scaleType = 'centerCrop';
framed.cropToPadding = true;
console.log(framed.cropToPadding);
```

**Result**: The console prints `true`. After being put in an activity and given a `drawable`, the image fills the 144 × 104 dp inside the padding, and the 8 dp ring around it isn't drawn on, showing the view's background.

## Corresponding Android API

`ImageView.setCropToPadding(boolean)` and `getCropToPadding()`.

## See also

- [`scaleType`](scaletype.md): how the image is fitted into the view
- [`View`](../view.md): padding
