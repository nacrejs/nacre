---
type: reference
native: "android.view.View#setOutlineProvider"
---

# `View`: `outlineProvider` property

The **`outlineProvider`** property says where the view's **outline** comes from. The outline is the shape of the view as the system sees it: the [`elevation`](elevation.md) shadow is drawn in its shape, and [`clipToOutline`](cliptooutline.md) clips the content to it.

## Value

One of the strings below:

| Value | Outline |
| --- | --- |
| `'background'` | The shape of the background. For example, when [`background`](background.md) is a [`GradientDrawable`](../gradient-drawable.md) with rounded corners, the outline is that rounded rectangle |
| `'bounds'` | The view's rectangular area |
| `'paddedBounds'` | The view's rectangular area minus the padding all around |
| `'none'` | No outline: no shadow is cast |

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `'background'`. For all views.
- With `'background'`, a view with no background can't cast a shadow; when you don't want to add a background but want a shadow, use `'bounds'`.

### Invalid values

It doesn't throw. The console prints a warning listing all the available names, and the value doesn't change:

```
[Nacre] outlineProvider has no value "oval"; expected one of: background / bounds / paddedBounds / none, ignored
```

## Examples

```js
const avatar = new ImageView();
avatar.layout = { width: 48, height: 48 };
const circle = new GradientDrawable();
circle.shape = 'oval';
circle.color = '#dddddd';
avatar.background = circle;
avatar.outlineProvider = 'background';
avatar.clipToOutline = true;
console.log(avatar.outlineProvider);
```

**Result**: The console prints `background`. After it is put in an activity, the image of `avatar` is clipped to a circle.

```js
const panel = new LinearLayout();
panel.elevation = 6;
panel.outlineProvider = 'bounds';
```

**Effect**: `panel` has no background, and still casts a shadow from its own rectangular area.

## Corresponding Android API

`View.setOutlineProvider(ViewOutlineProvider)` and `getOutlineProvider()`. `ViewOutlineProvider.BACKGROUND`, `BOUNDS` and `PADDED_BOUNDS` are written `'background'`, `'bounds'` and `'paddedBounds'`; `setOutlineProvider(null)` is written `'none'`.

## See also

- [`clipToOutline`](cliptooutline.md): clip to the outline
- [`elevation`](elevation.md): cast a shadow by the outline
- [Enums](../enums.md)
