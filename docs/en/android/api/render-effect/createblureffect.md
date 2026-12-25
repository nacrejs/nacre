---
type: reference
native: "android.graphics.RenderEffect#createBlurEffect"
---

# `RenderEffect.createBlurEffect()` static method

The **`RenderEffect.createBlurEffect()`** static method creates a Gaussian-blur [`RenderEffect`](../render-effect.md). Written to a view's [`renderEffect`](../view/rendereffect.md), it blurs the whole view.

It exists only from Android 12. On Android 11 there is no global `RenderEffect`; check `typeof RenderEffect !== 'undefined'` first.

## Syntax

```
RenderEffect.createBlurEffect({ radiusX, radiusY })
RenderEffect.createBlurEffect({ radiusX, radiusY, edgeTreatment })
```

### Parameters

**`options.radiusX`**

The blur radius in the horizontal direction, in dp, 0 or greater, which can be fractional. Required. The larger it is, the blurrier.

**`options.radiusY`**

The blur radius in the vertical direction, in dp, 0 or greater, which can be fractional. Required. When the two directions are the same, write the same number.

**`options.edgeTreatment`**

Optional. What the area outside the edge is treated as when the blur reaches the view's edge:

| Value | Outside the edge |
| --- | --- |
| `'clamp'` | Repeat the row of pixels on the edge |
| `'repeat'` | Tile the whole picture |
| `'mirror'` | Tile the whole picture, mirrored |
| `'decal'` | Transparent: the edge is blurred and gradually becomes transparent |

If omitted, it is `'clamp'`.

### Return value

A new `RenderEffect`. It can't be changed and has no readable members. The radii are in dp, and after it is written to a view they are converted to pixels with that activity's density.

### Exceptions

**`TypeError`**

- No arguments at all: `Failed to execute 'createBlurEffect' on 'RenderEffect': 1 argument required, but only 0 present.`
- The argument is not an object, for example passing by position as in Java, `createBlurEffect(4, 4)`: `Failed to execute 'createBlurEffect' on 'RenderEffect': parameter 1 is not of type 'object'.`
- A radius is missing: `Failed to execute 'createBlurEffect' on 'RenderEffect': required member radiusY is undefined.`
- A radius is not a finite number: `Failed to execute 'createBlurEffect' on 'RenderEffect': expected a finite number, got "x"`.
- `edgeTreatment` is not in the table above: `edgeTreatment has no value "blurry"; expected one of: clamp / repeat / mirror / decal`.

**`RangeError`**

A radius is negative: `Failed to execute 'createBlurEffect' on 'RenderEffect': expected a number not less than 0, got -1`.

## Examples

```js
if (typeof RenderEffect !== 'undefined') {
  const frosted = RenderEffect.createBlurEffect({ radiusX: 8, radiusY: 8 });
  const soft = RenderEffect.createBlurEffect({ radiusX: 2, radiusY: 2, edgeTreatment: 'decal' });
  console.log(frosted instanceof RenderEffect, soft instanceof RenderEffect);
}
```

**Result**: From Android 12 the console prints `true true`.

```js
const header = new LinearLayout();
if (typeof RenderEffect !== 'undefined') {
  header.renderEffect = RenderEffect.createBlurEffect({ radiusX: 16, radiusY: 0 });
}
```

**Effect**: After it is put in an activity, `header` is blurred only horizontally, as if smeared sideways.

## Corresponding Android API

`RenderEffect.createBlurEffect(float radiusX, float radiusY, Shader.TileMode edgeTreatment)` and `createBlurEffect(float, float)`. Here it takes an options object, with the radii in dp; `Shader.TileMode.CLAMP` is written `'clamp'`, and the others likewise.

## See also

- [`View`: `renderEffect`](../view/rendereffect.md): apply the effect to a view
