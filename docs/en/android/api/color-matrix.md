---
type: reference
native: android.graphics.ColorMatrix
---

# `ColorMatrix`

**`ColorMatrix`** represents a 4×5 matrix (flattened in row-major order to 20 numbers) for transforming RGBA color and alpha components with [`ColorMatrixColorFilter`](color-matrix-color-filter.md).

**Inheritance**: none.

## Constructor

```js
new ColorMatrix()
new ColorMatrix(src)
new ColorMatrix(array)
```

- With no arguments, creates an identity matrix.
- With another `ColorMatrix`, copies its values.
- With a 20-element number array, initializes from those values (throws `TypeError` if length is not 20).

## Instance methods

| Method | Description |
| --- | --- |
| `reset()` | Resets to the identity matrix |
| `set(src)` | Copies values from another `ColorMatrix` |
| `getArray()` | Returns the 20-element array |
| `setValues(array)` | Sets the 20-element array (throws `TypeError` if length is not 20) |
| `setSaturation(sat)` | Sets a saturation matrix (`0` for grayscale, `1` for identity) |
| `setScale(rScale, gScale, bScale, aScale)` | Sets RGBA scale factors |
| `setRotate(axis, degrees)` | Rotates colors about axis `0` (red), `1` (green), or `2` (blue) by `degrees` |
| `preConcat(prematrix)` | Pre-concatenates another `ColorMatrix` |
| `postConcat(postmatrix)` | Post-concatenates another `ColorMatrix` |

## Examples

```js
const cm = new ColorMatrix();
cm.setSaturation(0);
const filter = new ColorMatrixColorFilter(cm);
```

## Corresponding Android API

`android.graphics.ColorMatrix`.

## See also

- [`ColorMatrixColorFilter`](color-matrix-color-filter.md)
- [`ColorFilter`](color-filter.md)
