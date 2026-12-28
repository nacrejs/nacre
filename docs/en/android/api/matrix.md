---
type: reference
native: android.graphics.Matrix
---

# `Matrix`

**`Matrix`** represents a 3×3 2D coordinate transformation matrix used with [`Canvas`](canvas.md), [`Path.transform()`](path.md), [`Path.addPath()`](path.md), and [`Shader.setLocalMatrix()`](shader.md).

**Inheritance**: none.

## Constructor

```js
new Matrix()
new Matrix(src)
```

- With no arguments, creates an identity matrix.
- With another `Matrix`, copies its values.

## Static properties

Array indices into the 9-element array returned by `getValues()`:

| Constant | Description |
| --- | --- |
| `Matrix.MSCALE_X` | Index for horizontal scale |
| `Matrix.MSKEW_X` | Index for horizontal skew |
| `Matrix.MTRANS_X` | Index for horizontal translation |
| `Matrix.MSKEW_Y` | Index for vertical skew |
| `Matrix.MSCALE_Y` | Index for vertical scale |
| `Matrix.MTRANS_Y` | Index for vertical translation |
| `Matrix.MPERSP_0` | Index for perspective row element 0 |
| `Matrix.MPERSP_1` | Index for perspective row element 1 |
| `Matrix.MPERSP_2` | Index for perspective row element 2 |

## Instance methods

| Method | Description |
| --- | --- |
| `reset()` | Resets to the identity matrix |
| `set(src)` | Copies values from another `Matrix` |
| `invert(inverse)` | Writes the inverse matrix into `inverse`; returns `false` if singular |
| `isIdentity()` | Returns whether this is the identity matrix |
| `isAffine()` | Returns whether this matrix is affine |
| `getValues()` | Returns a 9-element array of matrix values |
| `setValues(values)` | Sets the 9-element array of matrix values (throws `TypeError` if length is not 9) |
| `preTranslate(dx, dy)` / `postTranslate(dx, dy)` | Pre- or post-concats a translation |
| `preScale(sx, sy, px?, py?)` / `postScale(sx, sy, px?, py?)` | Pre- or post-concats a scale (with optional pivot `(px, py)`) |
| `preRotate(degrees, px?, py?)` / `postRotate(degrees, px?, py?)` | Pre- or post-concats a rotation in degrees (with optional pivot `(px, py)`) |
| `preSkew(kx, ky, px?, py?)` / `postSkew(kx, ky, px?, py?)` | Pre- or post-concats a skew (with optional pivot `(px, py)`) |
| `preConcat(other)` / `postConcat(other)` | Pre- or post-concats another `Matrix` |
| `mapRadius(radius)` | Returns the mean radius of a circle after transformation |
| `mapRect(rect)` / `mapRect(dst, src)` | Transforms a [`RectF`](rect-f.md) and writes its bounding box into `rect` or `dst` |

## Examples

```js
const mat = new Matrix();
mat.postTranslate(12, 34);
const vals = mat.getValues();
console.log(vals[Matrix.MTRANS_X], vals[Matrix.MTRANS_Y]);
```

## Corresponding Android API

`android.graphics.Matrix`.

## See also

- [`Canvas`](canvas.md)
- [`Path`](path.md)
- [`Shader`](shader.md)
- [`RectF`](rect-f.md)
