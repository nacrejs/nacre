---
type: reference
native: "android.widget.ImageView#setScaleType"
---

# `ImageView`: `scaleType` property

The **`scaleType`** property is how the image is scaled, and which side of the view it is placed against, when the image's aspect ratio differs from the view's.

## Value

One of these strings:

| Value | Effect |
| --- | --- |
| `'fitCenter'` | Keeps the aspect ratio and scales until the whole image just fits in the view, centered. The view is left empty in one direction |
| `'fitStart'` | Scales the same as `'fitCenter'`, placed against the left and top of the view |
| `'fitEnd'` | Scales the same as `'fitCenter'`, placed against the right and bottom of the view |
| `'fitXY'` | Scales the width and the height separately to exactly equal the view, without keeping the aspect ratio, so the image is distorted |
| `'centerCrop'` | Keeps the aspect ratio and scales until it fills the whole view, centered. The image goes beyond the view in one direction, and the excess isn't shown |
| `'centerInside'` | Keeps the aspect ratio, centered. When the image is larger than the view it is shrunk to just fit in the view; when it is smaller than the view it isn't enlarged |
| `'center'` | No scaling, centered at the image's own size. The part beyond the view isn't shown |
| `'matrix'` | No scaling, drawn at the top-left corner of the view at the image's own size |

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `'fitCenter'`.
- "The image's own size" is decided by the image's pixel count and the [`density`](../bitmap/density.md) of the [`Bitmap`](../bitmap.md).
- Writing [`adjustViewBounds`](adjustviewbounds.md) doesn't change `scaleType`: what you read back is still the value you wrote.

### Invalid values

Writing a name that isn't in the table: no exception; the console prints a warning that lists all the names that can be used, and `scaleType` keeps its previous value:

```
[Nacre] scaleType has no value "cover"; expected one of: matrix / fitXY / fitStart / fitCenter / fitEnd / center / centerCrop / centerInside, ignored
```

## Examples

```js
const avatar = new ImageView();
avatar.layout = { width: 48, height: 48 };
avatar.scaleType = 'centerCrop';
console.log(avatar.scaleType);
```

**Result**: The console prints `centerCrop`. After being put in an activity and given a `drawable`, whether the avatar was originally landscape or portrait, it fills the 48 × 48 dp view, and the excess is cropped.

```js
const preview = new ImageView();
preview.layout = { width: 'matchParent', height: 240 };
preview.scaleType = 'fitCenter';
```

**Effect**: After being put in an activity and given a `drawable`, the whole image is visible with its aspect ratio unchanged; when the image is flatter than the view there is empty space above and below, and when it is narrower than the view there is empty space on the left and right.

## Corresponding Android API

`ImageView.setScaleType(ImageView.ScaleType)` and `getScaleType()`. `ImageView.ScaleType.CENTER_CROP` is written `'centerCrop'`, and so on. Java's `setAdjustViewBounds(true)` changes `scaleType` to `FIT_CENTER`; JS doesn't.

## See also

- [`adjustViewBounds`](adjustviewbounds.md): makes the view's size follow the image's ratio
- [`cropToPadding`](croptopadding.md): the image is drawn only inside the padding
- [Enums](../enums.md)
- [Showing images](../../guides/images.md)
